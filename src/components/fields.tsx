/** Labelled native controls, for every form of the panel. No state of their own. */
import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "cn";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const BOX =
  "border-input dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 w-full min-w-0 rounded-md border bg-transparent px-3 text-base shadow-xs outline-none focus-visible:ring-[3px] disabled:opacity-50 md:text-sm";

interface Labelled {
  label: string;
  hint?: ReactNode;
  className?: string;
}

function Wrap({ id, label, hint, className, children }: Labelled & { id: string; children: ReactNode }) {
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="text-muted-foreground text-xs">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TextField({ label, hint, className, ...props }: Labelled & Omit<ComponentProps<"input">, "className">) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} className={className}>
      <Input id={id} aria-describedby={hint ? `${id}-hint` : undefined} {...props} />
    </Wrap>
  );
}

export function AreaField({ label, hint, className, ...props }: Labelled & Omit<ComponentProps<"textarea">, "className">) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} className={className}>
      <textarea id={id} rows={3} aria-describedby={hint ? `${id}-hint` : undefined} {...props} className={cn(BOX, "py-2")} />
    </Wrap>
  );
}

export function SelectField({
  label,
  hint,
  className,
  options,
  ...props
}: Labelled & { options: readonly { value: string; label: string }[] } & Omit<ComponentProps<"select">, "className">) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} className={className}>
      <select
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        {...props}
        className={cn(BOX, "[&>option]:bg-popover [&>option]:text-popover-foreground h-9")}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Wrap>
  );
}

export function CheckField({ label, hint, className, ...props }: Labelled & Omit<ComponentProps<"input">, "className" | "type">) {
  const id = useId();
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <input
        id={id}
        type="checkbox"
        aria-describedby={hint ? `${id}-hint` : undefined}
        {...props}
        className="accent-primary mt-0.5 size-4 shrink-0"
      />
      <div className="grid gap-1">
        <Label htmlFor={id}>{label}</Label>
        {hint ? (
          <p id={`${id}-hint`} className="text-muted-foreground text-xs">
            {hint}
          </p>
        ) : null}
      </div>
    </div>
  );
}
