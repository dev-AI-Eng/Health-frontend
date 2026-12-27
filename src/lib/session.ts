import "server-only";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { ApiError, get } from "@/lib/api";
import { PATH_HEADER, SESSION_COOKIE_NAME } from "@/lib/constants";

export type Role = "clinic_admin" | "staff";

/** Who is signed in, and to which clinic. */
export interface Session {
  /** `doctor_id`: the doctor they are, if any, whose surgeries they approve. */
  user: { id: string; full_name: string; email: string; role: Role; doctor_id: string | null };
  clinic: { id: string; name: string };
  expires_at: string;
}

/**
 * The session behind this request, or null. Asked of the API, once per page.
 *
 * Never decided here: the cookie is only a key to a record the API holds, so nothing in this
 * process can tell whose it is or whether it has ended.
 */
export const currentSession = cache(async (): Promise<Session | null> => {
  if (!(await cookies()).has(SESSION_COOKIE_NAME)) return null;
  try {
    return await get<Session>("/auth/session");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
});

/**
 * The session, or the sign-in page, which comes back to where the person was.
 *
 * Every page and every action passes through here, because each needs the clinic. The layout
 * alone would not do: it is not rendered again when somebody moves between pages.
 */
export async function requireSession(): Promise<Session> {
  const session = await currentSession();
  if (session) return session;
  const path = (await headers()).get(PATH_HEADER) ?? "";
  redirect(`/sign-in?next=${encodeURIComponent(path)}`);
}

export const isAdmin = (session: Session): boolean => session.user.role === "clinic_admin";
