import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import "./globals.css";

import { Toaster } from "@/components/ui/sonner";
import { intlLocale } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale";
import { currentTheme } from "@/lib/theme";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SOTA",
  // Only the landing page is for search engines; it says so itself.
  robots: { index: false, follow: false },
  referrer: "same-origin",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [locale, theme] = await Promise.all([currentLocale(), currentTheme()]);

  return (
    <html
      // Follows the chosen language so a screen reader pronounces it correctly
      // and the browser does not offer to translate a page already in English.
      lang={intlLocale(locale)}
      // The theme class is set on the server from a cookie, so the first paint
      // is already right rather than flashing light and correcting itself.
      className={`${geistSans.variable} ${geistMono.variable} ${theme === "dark" ? "dark" : ""}`}
      suppressHydrationWarning
    >
      <body>
        {children}
        {/* Mounted once. Every action's outcome arrives here rather than in a
            browser dialog: `alert` and `confirm` block the page, cannot be
            styled, and on a reception desk they stack up behind each other. */}
        <Toaster position="bottom-right" richColors closeButton />
      </body>
    </html>
  );
}
