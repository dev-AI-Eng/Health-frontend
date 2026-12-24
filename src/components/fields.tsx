/** A labelled text box. No state of its own. */
import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "cn";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Labelled {
  label: string;
  hint?: ReactNode;
  /** What is wrong with it, in red. */
  error?: string;
  className?: string;
}

/** What a screen reader says after the name of the field. */
const about = (id: string, hint: ReactNode, error?: string) => ({
  "aria-describedby": [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined,
  "aria-invalid": error ? true : undefined,
});

function Wrap({ id, label, hint, error, className, children }: Labelled & { id: string; children: ReactNode }) {
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-destructive text-xs font-medium">
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={`${id}-hint`} className="text-muted-foreground text-xs">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TextField({ label, hint, error, className, ...props }: Labelled & Omit<ComponentProps<"input">, "className">) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} error={error} className={className}>
      <Input id={id} {...about(id, hint, error)} {...props} />
    </Wrap>
  );
}
