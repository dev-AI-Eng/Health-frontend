"use server";

/**
 * Signing in and out, and one's own account.
 *
 * The browser posts to this server and never to the API, so a password is only ever in the
 * body of a request to the site the person is looking at.
 */

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { type ActionResult, attempt, optional, worded } from "@/lib/action-result";
import { ApiError, post, request, send } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "@/lib/constants";
import { spanishOf } from "@/lib/errors";
import { translator } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale";
import { nextPath } from "@/lib/next-path";

/**
 * Hand the API's session cookie to the browser, with the attributes the API gave it: the API
 * decides how long it lasts and whether it needs https.
 */
async function keepCookie(response: Response): Promise<void> {
  for (const line of response.headers.getSetCookie()) {
    const [pair = "", ...rest] = line.split(";").map((part) => part.trim());
    const [name, value] = [pair.slice(0, pair.indexOf("=")), pair.slice(pair.indexOf("=") + 1)];
    if (name !== SESSION_COOKIE_NAME) continue;
    const attributes = new Map(
      rest.map((part) => {
        const [key = "", given = ""] = part.split("=");
        return [key.toLowerCase(), given];
      }),
    );
    (await cookies()).set({
      name,
      value,
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: attributes.has("secure"),
      maxAge: Number(attributes.get("max-age") ?? 0),
    });
  }
}

function refused(error: unknown): Promise<{ ok: false; message: string }> {
  // The status and not the body: this log must never hold what somebody typed.
  console.error(`[auth] ${error instanceof ApiError ? error.message : String(error)}`);
  return worded({ ok: false, message: spanishOf(error) });
}

export async function signIn(form: FormData): Promise<ActionResult> {
  try {
    await keepCookie(
      await send("/auth/sign-in", {
        method: "POST",
        body: { email: optional(form, "email") ?? "", password: String(form.get("password") ?? "") },
      }),
    );
    return { ok: true, message: "" };
  } catch (error) {
    return refused(error);
  }
}

export async function confirmCode(form: FormData): Promise<ActionResult> {
  try {
    await keepCookie(
      await send("/auth/second-factor", { method: "POST", body: { code: optional(form, "code") ?? "" } }),
    );
  } catch (error) {
    return refused(error);
  }
  redirect(nextPath(form.get("next")));
}

export async function signOut(idle = false): Promise<void> {
  try {
    await request("/auth/session", { method: "DELETE" });
  } catch (error) {
    // An API that does not answer must not leave somebody signed in on this computer. The
    // session it still holds ends by itself after 60 minutes without use.
    refused(error);
  }
  (await cookies()).delete(SESSION_COOKIE_NAME);
  redirect(idle ? "/sign-in?idle=1" : "/sign-in");
}

/** Whose account an activation link opens, and the second factor to enrol. */
export interface Enrolment {
  full_name: string;
  email: string;
  clinic_name: string;
  totp_secret: string;
  totp_qr: string;
}

export async function openActivation(
  token: string,
): Promise<{ ok: true; enrolment: Enrolment } | { ok: false; message: string }> {
  try {
    return { ok: true, enrolment: await post<Enrolment>("/auth/activation", { body: { token } }) };
  } catch (error) {
    return refused(error);
  }
}

/** Both boxes the same, or the sentence that says they are not. */
async function newPassword(form: FormData): Promise<string | { ok: false; message: string }> {
  const password = String(form.get("password") ?? "");
  if (password === String(form.get("repeat") ?? "")) return password;
  return { ok: false, message: translator(await currentLocale())("password.mismatch") };
}

export async function completeActivation(form: FormData): Promise<ActionResult> {
  const password = await newPassword(form);
  if (typeof password !== "string") return password;
  try {
    await post("/auth/activation/complete", {
      body: { token: String(form.get("token") ?? ""), password, code: optional(form, "code") ?? "" },
    });
    return { ok: true, message: translator(await currentLocale())("activate.done") };
  } catch (error) {
    return refused(error);
  }
}

export async function changePassword(form: FormData): Promise<ActionResult> {
  const password = await newPassword(form);
  if (typeof password !== "string") return password;
  return attempt("No se pudo cambiar la contraseña.", async () => {
    await post("/auth/password", {
      body: {
        current_password: String(form.get("current") ?? ""),
        code: optional(form, "code") ?? "",
        new_password: password,
      },
    });
    return { ok: true, message: translator(await currentLocale())("account.changed") };
  });
}
