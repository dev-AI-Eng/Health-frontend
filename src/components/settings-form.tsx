"use client";

/**
 * The clinic settings form.
 *
 * Uncontrolled: the inputs carry `name` and `defaultValue`, so the browser's own
 * FormData is what the action reads. The server owns the two rules this form
 * cannot enforce (a second approver needs two administrators, and it is never
 * turned off here), so those come back as a toast rather than being re-checked
 * in the browser where they could drift from the backend.
 */

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/actions";
import type { ClinicSettings } from "@/lib/api";

export interface SettingsLabels {
  phone: string;
  phoneHint: string;
  arrive: string;
  arriveHint: string;
  sms: string;
  smsHint: string;
  secondApprover: string;
  secondApproverHint: string;
  secondApproverLocked: string;
  needsTwoAdmins: string;
  locations: string;
  address: string;
  noLocations: string;
  save: string;
  saving: string;
}

function Toggle({
  name,
  label,
  hint,
  defaultChecked,
  disabled,
  note,
}: {
  name: string;
  label: string;
  hint: string;
  defaultChecked: boolean;
  disabled?: boolean;
  note?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        disabled={disabled}
        className="accent-primary mt-0.5 size-4 shrink-0 disabled:cursor-not-allowed disabled:opacity-60"
      />
      <span className="min-w-0 text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground block">{hint}</span>
        {note ? <span className="text-muted-foreground mt-1 block italic">{note}</span> : null}
      </span>
    </label>
  );
}

export function SettingsForm({
  settings,
  action,
  labels,
}: {
  settings: ClinicSettings;
  action: (form: FormData) => Promise<ActionResult>;
  labels: SettingsLabels;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();

  // The second approver can be turned on with two administrators and turned off
  // only by the operator, so once on it is shown locked, and off-with-one-admin
  // is shown blocked. A locked-on checkbox is disabled, so it would not submit:
  // a hidden field carries its value instead.
  const secondApproverLocked = settings.export_second_approver;
  const cannotEnableSecond = !settings.export_second_approver && settings.active_admins < 2;

  return (
    <form
      action={(form) =>
        start(async () => {
          const result = await action(form);
          if (result.ok) {
            toast.success(result.message);
            router.refresh();
          } else {
            toast.error(result.message);
          }
        })
      }
      className="grid max-w-2xl gap-6"
    >
      <Card>
        <CardContent className="grid gap-5">
          <div className="grid gap-2">
            <Label htmlFor="phone">{labels.phone}</Label>
            <Input
              id="phone"
              name="phone"
              type="tel"
              defaultValue={settings.phone ?? ""}
              placeholder="+57 601 555 0101"
              disabled={pending}
            />
            <p className="text-muted-foreground text-xs">{labels.phoneHint}</p>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="arrive_minutes_early">{labels.arrive}</Label>
            <Input
              id="arrive_minutes_early"
              name="arrive_minutes_early"
              type="number"
              min={0}
              max={180}
              defaultValue={settings.arrive_minutes_early}
              disabled={pending}
              className="max-w-[8rem]"
            />
            <p className="text-muted-foreground text-xs">{labels.arriveHint}</p>
          </div>

          <Toggle
            name="sms_enabled"
            label={labels.sms}
            hint={labels.smsHint}
            defaultChecked={settings.sms_enabled}
            disabled={pending}
          />

          {secondApproverLocked ? (
            <input type="hidden" name="export_second_approver" value="on" />
          ) : null}
          <Toggle
            name="export_second_approver"
            label={labels.secondApprover}
            hint={labels.secondApproverHint}
            defaultChecked={settings.export_second_approver}
            disabled={pending || secondApproverLocked || cannotEnableSecond}
            note={
              secondApproverLocked
                ? labels.secondApproverLocked
                : cannotEnableSecond
                  ? labels.needsTwoAdmins
                  : undefined
            }
          />
        </CardContent>
      </Card>

      {settings.locations.length > 0 ? (
        <Card>
          <CardContent className="grid gap-4">
            <h2 className="text-sm font-semibold tracking-tight">{labels.locations}</h2>
            {settings.locations.map((place) => (
              <div key={place.id} className="grid gap-2">
                <Label htmlFor={`address.${place.id}`}>{place.name}</Label>
                <Input
                  id={`address.${place.id}`}
                  name={`address.${place.id}`}
                  defaultValue={place.address}
                  placeholder={labels.address}
                  disabled={pending}
                />
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              {labels.saving}
            </>
          ) : (
            labels.save
          )}
        </Button>
      </div>
    </form>
  );
}
