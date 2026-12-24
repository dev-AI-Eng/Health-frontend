import "server-only";

import { cookies } from "next/headers";

import { THEME_COOKIE_NAME } from "@/lib/constants";

export type Theme = "light" | "dark";

/**
 * Which theme this request renders in.
 *
 * Light by default rather than following the operating system: a clinic's
 * machine is often set to whatever it shipped with, and a receptionist who
 * has not chosen is better served by the brighter of the two.
 */
export async function currentTheme(): Promise<Theme> {
  return (await cookies()).get(THEME_COOKIE_NAME)?.value === "dark" ? "dark" : "light";
}
