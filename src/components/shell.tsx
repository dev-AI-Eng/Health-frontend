"use client";

/**
 * The application shell: sidebar, header, theme and session controls.
 *
 * A sidebar rather than a top nav. The sections here are destinations a
 * receptionist moves between all day, and a vertical list keeps every one
 * visible, leaves the full width for a table of appointments, and has room to
 * grow — M4 adds reporting, M6 adds surgery, and a top bar runs out of space.
 *
 * It collapses to a sheet below `lg`, because a clinic's front desk is
 * sometimes a tablet.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import {
  CalendarDays,
  CalendarX2,
  CircleUser,
  FileDown,
  ListChecks,
  Settings,
  UserCog,
  FileCheck2,
  Inbox,
  LayoutDashboard,
  Loader2,
  Menu,
  Moon,
  BarChart3,
  ClipboardList,
  MessagesSquare,
  PhoneCall,
  Stethoscope,
  Sun,
  Upload,
  Users,
} from "lucide-react";
import { cn } from "cn";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { THEME_COOKIE_NAME } from "@/lib/constants";
import type { Locale } from "@/lib/i18n";
import { LOCALE_COOKIE } from "@/lib/i18n";

const ICONS = {
  overview: LayoutDashboard,
  patients: Users,
  doctors: Stethoscope,
  appointments: CalendarDays,
  pending: Inbox,
  import: Upload,
  audit: FileCheck2,
  conflicts: CalendarX2,
  exports: FileDown,
  users: UserCog,
  settings: Settings,
  setup: ListChecks,
  handsets: PhoneCall,
  conversation: MessagesSquare,
  reports: BarChart3,
  followUp: ClipboardList,
} as const;

/** One sidebar destination, its label already in the chosen language. */
export interface NavItem {
  href: string;
  label: string;
  icon: keyof typeof ICONS;
}

export interface NavGroup {
  /** Absent for the first group, which is everybody's day. */
  heading?: string;
  items: NavItem[];
}

function NavLinks({
  groups,
  pending,
  onNavigate,
}: {
  groups: readonly NavGroup[];
  pending: number;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav className="grid gap-1">
      {groups.map((group) => (
        <div key={group.heading ?? ""} className="grid gap-1">
          {group.heading ? (
            <p className="text-muted-foreground mt-4 mb-1 px-3 text-xs font-medium">{group.heading}</p>
          ) : null}
          {group.items.map((item) => {
            const Icon = ICONS[item.icon];
            // By prefix, so /appointments/new keeps Citas highlighted rather than nothing.
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const count = item.icon === "pending" ? pending : 0;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground",
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden />
                <span className="flex-1 truncate">{item.label}</span>
                {count > 0 ? (
                  <Badge
                    variant="secondary"
                    className="status-held h-5 min-w-5 justify-center px-1.5 text-[11px] ring-1 ring-inset"
                  >
                    {count > 99 ? "99+" : count}
                  </Badge>
                ) : null}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function Wordmark() {
  return (
    <Link href="/overview" className="flex items-center gap-2.5">
      <span className="bg-primary text-primary-foreground grid size-8 shrink-0 place-items-center rounded-lg text-sm font-semibold">
        S
      </span>
      <span className="truncate text-[15px] font-semibold tracking-tight">
        SOTA
      </span>
    </Link>
  );
}

/**
 * Light and dark, remembered on this browser.
 *
 * A class on `<html>` and a cookie, rather than `next-themes`: every page here
 * renders on the server, and the cookie means the first paint is already in the
 * right theme instead of flashing light and correcting itself.
 */
export function ThemeToggle({ theme }: { theme: "light" | "dark" }) {
  const [current, setCurrent] = useState(theme);
  const next = current === "dark" ? "light" : "dark";
  const Icon = current === "dark" ? Sun : Moon;

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={next === "dark" ? "Modo oscuro" : "Modo claro"}
      onClick={() => {
        document.cookie = `${THEME_COOKIE_NAME}=${next}; path=/; max-age=31536000; samesite=lax`;
        document.documentElement.classList.toggle("dark", next === "dark");
        setCurrent(next);
      }}
    >
      <Icon className="size-4" />
    </Button>
  );
}

export function LocaleToggle({ locale }: { locale: Locale }) {
  const [pending, start] = useTransition();
  const next: Locale = locale === "es" ? "en" : "es";

  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      aria-label={next === "en" ? "Switch to English" : "Cambiar a español"}
      onClick={() => {
        document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
        // The server renders the language, so the page is re-fetched rather
        // than re-rendered from what the browser already holds.
        start(() => window.location.reload());
      }}
      className="font-mono text-xs"
    >
      {pending ? <Loader2 className="size-3.5 animate-spin" /> : next.toUpperCase()}
    </Button>
  );
}

const IDLE_MS = 30 * 60_000;
const LAST_USED = "dashboard_last_used";

/**
 * Sign out after 30 minutes in which nobody touched the panel.
 *
 * Only the browser can tell: the live refresh asks the API something every 45 seconds, so to
 * the API an open screen always looks in use. The moment is shared between tabs, so working
 * in one keeps the others open.
 */
function useIdleSignOut(signOut: (idle?: boolean) => Promise<void>) {
  useEffect(() => {
    let noted = 0;
    const used = () => {
      if (Date.now() - noted < 5_000) return;
      noted = Date.now();
      localStorage.setItem(LAST_USED, String(noted));
    };
    used();
    const events = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    for (const name of events) window.addEventListener(name, used, { passive: true });
    const timer = setInterval(() => {
      if (Date.now() - Number(localStorage.getItem(LAST_USED) ?? noted) >= IDLE_MS) {
        clearInterval(timer);
        void signOut(true);
      }
    }, 15_000);
    return () => {
      clearInterval(timer);
      for (const name of events) window.removeEventListener(name, used);
    };
  }, [signOut]);
}

/** Whose session this is, and the way out. */
function SessionMenu({ user, signOut, label }: { user: ShellUser; signOut: () => Promise<void>; label: string }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/account" title={`${user.name} · ${user.role}`}>
          <CircleUser className="size-4" aria-hidden />
          <span className="sr-only max-w-40 truncate sm:not-sr-only">{user.name}</span>
        </Link>
      </Button>
      <Button variant="ghost" size="sm" disabled={pending} onClick={() => start(() => signOut())}>
        {pending ? <Loader2 className="size-3.5 animate-spin" /> : label}
      </Button>
    </div>
  );
}

/** Who is signed in, in words. */
export interface ShellUser {
  name: string;
  role: string;
}

export function Shell({
  children,
  locale,
  theme,
  user,
  clinicName,
  pendingCount,
  nav,
  labels,
  signOut,
}: {
  children: React.ReactNode;
  locale: Locale;
  theme: "light" | "dark";
  user: ShellUser;
  clinicName: string;
  pendingCount: number;
  nav: readonly NavGroup[];
  labels: { clinic: string; signOut: string; menu: string };
  /** A Server Action, which React can pass across the boundary. */
  signOut: (idle?: boolean) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  useIdleSignOut(signOut);

  return (
    <div className="flex min-h-svh">
      {/* The sidebar, fixed on a desktop. */}
      <aside className="bg-sidebar border-sidebar-border sticky top-0 hidden h-svh w-64 shrink-0 flex-col overflow-y-auto border-r lg:flex">
        <div className="flex h-16 items-center px-5">
          <Wordmark />
        </div>
        <div className="flex-1 px-3 py-2">
          <NavLinks groups={nav} pending={pendingCount} />
        </div>
        <div className="px-5 py-4">
          <Separator className="mb-4" />
          <p className="text-muted-foreground text-xs">{labels.clinic}</p>
          <p className="truncate text-sm font-medium">{clinicName}</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="bg-background/80 supports-[backdrop-filter]:bg-background/60 sticky top-0 z-30 flex h-16 items-center gap-3 border-b px-4 backdrop-blur sm:px-6">
          {/* Below lg the sidebar becomes a sheet. */}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label={labels.menu}>
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 overflow-y-auto p-0">
              <SheetTitle className="sr-only">SOTA</SheetTitle>
              <div className="flex h-16 items-center px-5">
                <Wordmark />
              </div>
              <div className="px-3">
                <NavLinks groups={nav} pending={pendingCount} onNavigate={() => setOpen(false)} />
              </div>
            </SheetContent>
          </Sheet>

          <div className="min-w-0 flex-1 lg:hidden">
            <Wordmark />
          </div>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <SessionMenu user={user} signOut={signOut} label={labels.signOut} />
            <Separator orientation="vertical" className="hidden h-6 sm:block" />
            <LocaleToggle locale={locale} />
            <ThemeToggle theme={theme} />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
