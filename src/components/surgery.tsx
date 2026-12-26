/** The pieces the list of surgeries and the page of one surgery share. */

import { SelectField, TextField } from "@/components/fields";
import { FormDialog } from "@/components/forms";
import { Badge } from "@/components/ui/badge";
import { scheduleSurgery } from "@/lib/actions-modules";
import type { Anesthesiologist, OperatingRoom, Surgery, SurgeryPriority, SurgeryStatus } from "@/lib/api-panel";
import { word } from "@/lib/change";
import { type Locale, translator } from "@/lib/i18n";
import { dayPart } from "@/lib/when";

const STATUS_TONE: Record<SurgeryStatus, string> = {
  requested: "status-held",
  scheduled: "status-scheduled",
  confirmed: "status-confirmed",
  completed: "status-completed",
  cancelled: "status-cancelled",
};

const PRIORITY_TONE: Record<SurgeryPriority, string> = {
  emergency: "status-cancelled",
  urgent: "status-held",
  routine: "status-scheduled",
};

export function SurgeryBadge({ surgery, show, locale }: { surgery: Surgery; show: "status" | "priority"; locale: Locale }) {
  const tone = show === "status" ? STATUS_TONE[surgery.status] : PRIORITY_TONE[surgery.priority];
  return (
    <Badge variant="secondary" className={`ring-1 ring-inset ${tone}`}>
      {word(translator(locale), `surgical.${show}`, surgery[show])}
    </Badge>
  );
}

/** Room, time and anaesthesiologist, for a surgery that is still on the waitlist. */
export function ScheduleDialog({
  surgery,
  rooms,
  team,
  locale,
}: {
  surgery: Surgery;
  rooms: OperatingRoom[];
  team: Anesthesiologist[];
  locale: Locale;
}) {
  const t = translator(locale);
  return (
    <FormDialog
      action={scheduleSurgery}
      fields={{ surgery_id: surgery.id }}
      label={t("surgical.schedule")}
      title={t("surgical.scheduleTitle")}
      description={`${surgery.patient_name} · ${surgery.specialty} · ${surgery.surgeon_name}. ${t("surgical.scheduleHint")}`}
      submit={t("surgical.schedule")}
      cancel={t("common.keep")}
      variant="default"
    >
      <SelectField
        label={t("surgical.colRoom")}
        name="room_id"
        options={rooms.filter((room) => room.active).map((room) => ({ value: room.id, label: room.name }))}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        {/* An emergency may be written down after it began. */}
        <TextField label={t("book.date")} name="date" type="date" required min={surgery.priority === "emergency" ? undefined : dayPart(new Date())} />
        <TextField label={t("book.time")} name="time" type="time" required step={300} />
      </div>
      <TextField label={t("surgical.minutes")} name="minutes" type="number" required min={15} max={1440} step={5} defaultValue={60} />
      <SelectField
        label={t("surgical.anesthesiologist")}
        name="anesthesiologist_id"
        options={[
          { value: "", label: t("surgical.auto") },
          ...team.filter((doctor) => doctor.active).map((doctor) => ({ value: doctor.doctor_id, label: doctor.name })),
        ]}
      />
    </FormDialog>
  );
}
