import { type NextRequest, NextResponse } from "next/server";

import { PATH_HEADER, SESSION_COOKIE_NAME } from "@/lib/constants";

/** The pages anybody may open. Everything else needs a session. */
const PUBLIC = new Set(["/", "/contacto", "/sign-in", "/activate"]);

/** A patient opens the link of their consultation, and has no account here. */
const JOIN = "/telemedicine/join/";

/**
 * Runs before every page.
 *
 * Sends a browser with no session cookie to sign in, and brings it back afterwards. It is a
 * courtesy and not the control: the API verifies the session on every call it answers.
 *
 * Also sets the content security policy, with a new nonce for every page: only the scripts
 * this server wrote into the page run, so text from a patient or a file never can.
 */
export function proxy(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;
  const page = !pathname.startsWith("/api/");

  if (page && !PUBLIC.has(pathname) && !pathname.startsWith(JOIN) && !request.cookies.has(SESSION_COOKIE_NAME)) {
    const signIn = new URL("/sign-in", request.url);
    signIn.searchParams.set("next", pathname + search);
    return NextResponse.redirect(signIn);
  }

  const dev = process.env.NODE_ENV === "development";
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    // The dialogs and the toasts place themselves with inline styles.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);
  headers.set(PATH_HEADER, pathname + search);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.svg).*)"],
};
