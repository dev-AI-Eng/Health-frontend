"use client";

/** The search and the filters of a list. On a phone they wait behind one button. */

import { type ReactNode, useId, useState } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { cn } from "cn";

import { Button } from "@/components/ui/button";

export function FilterPanel({
  label,
  active = 0,
  children,
}: {
  label: string;
  /** How many filters are on, so that a closed panel does not hide why the list is short. */
  active?: number;
  children: ReactNode;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-5">
      <Button
        type="button"
        variant="outline"
        className="h-11 w-full justify-start md:hidden"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <SlidersHorizontal aria-hidden />
        {label}
        {active > 0 ? (
          <span className="bg-primary text-primary-foreground grid size-5 place-items-center rounded-full text-xs">{active}</span>
        ) : null}
        <ChevronDown className={cn("ml-auto transition-transform", open && "rotate-180")} aria-hidden />
      </Button>
      <div
        id={id}
        className={cn("bg-card mt-2 rounded-xl border p-4 shadow-sm md:mt-0 md:block [&>*:last-child]:mb-0", !open && "hidden")}
      >
        {children}
      </div>
    </div>
  );
}
