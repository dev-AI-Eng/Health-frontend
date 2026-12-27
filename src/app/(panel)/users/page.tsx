import { InvitationDialog } from "@/components/admin";
import { SelectField, TextField } from "@/components/fields";
import { FormDialog } from "@/components/forms";
import { AdminOnly, ApiFailure, PageHeading } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { changeAccount, changeDoctor, invite, resetAccess } from "@/lib/actions-admin";
import { listDoctors } from "@/lib/api";
import { listUsers, type PanelUser } from "@/lib/api-panel";
import { translator } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { isAdmin } from "@/lib/session";
import { stamp } from "@/lib/when";

/** Rendered per request: who may sign in, as of now. */
export const dynamic = "force-dynamic";

const TONE: Record<PanelUser["status"], string> = {
  active: "status-confirmed",
  invited: "status-held",
  locked: "status-no-show",
  disabled: "status-cancelled",
};

export default async function UsersPage() {
  const locale = await currentLocale();
  const t = translator(locale);
  const result = await load("users", async (clinic, session) => {
    if (!isAdmin(session)) return null;
    const [users, doctors] = await Promise.all([listUsers(clinic.id), listDoctors(clinic.id, { limit: 200 })]);
    return { users, doctors: doctors.items };
  });
  if (!result.ok) return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  if (!result.data) return <AdminOnly title={t("users.title")} locale={locale} />;
  const { users, doctors } = result.data;
  const roles = (["staff", "clinic_admin"] as const).map((role) => ({ value: role, label: t(`role.${role}`) }));

  return (
    <>
      <PageHeading
        title={t("users.title")}
        subtitle={t("users.subtitle")}
        action={
          <InvitationDialog
            action={invite}
            label={t("users.invite")}
            title={t("users.inviteTitle")}
            description={t("users.inviteHint")}
            submit={t("users.invite")}
            variant="default"
            locale={locale}
          >
            <TextField label={t("users.name")} name="full_name" required maxLength={120} autoComplete="off" />
            <TextField label={t("auth.email")} name="email" type="email" required maxLength={254} autoComplete="off" />
            <SelectField label={t("users.role")} hint={t("users.roleHint")} name="role" options={roles} />
          </InvitationDialog>
        }
      />
      <Card className="overflow-hidden py-0">
        <Table stack>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>{t("users.name")}</TableHead>
              <TableHead>{t("users.role")}</TableHead>
              <TableHead>{t("appointments.col.status")}</TableHead>
              <TableHead>{t("users.lastSignIn")}</TableHead>
              <TableHead className="text-right">{t("appointments.col.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => {
              const doctor = doctors.find((one) => one.id === user.doctor_id);
              const own = user.id === result.session.user.id;
              const fields = { user_id: user.id };
              const about = `${user.full_name} · ${user.email}`;
              return (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="font-medium">
                      {user.full_name}
                      {own ? <span className="text-muted-foreground font-normal"> ({t("users.you")})</span> : null}
                    </div>
                    <div className="text-muted-foreground text-xs">{user.email}</div>
                  </TableCell>
                  <TableCell label={t("users.role")}>
                    {t(`role.${user.role}`)}
                    {doctor ? <div className="text-muted-foreground text-xs">{`${t("users.doctor")}: ${doctor.full_name}`}</div> : null}
                  </TableCell>
                  <TableCell label={t("appointments.col.status")}>
                    <Badge variant="secondary" className={`ring-1 ring-inset ${TONE[user.status]}`}>
                      {t(`users.status.${user.status}`)}
                    </Badge>
                  </TableCell>
                  <TableCell label={t("users.lastSignIn")} className="text-muted-foreground">
                    {user.last_sign_in_at ? stamp(locale).format(new Date(user.last_sign_in_at)) : t("users.never")}
                  </TableCell>
                  <TableCell>
                    {/* Nobody closes their own account or changes their own role, so a clinic is
                        never left without an administrator by accident. */}
                    {own ? null : (
                      <div className="flex flex-wrap gap-1.5 md:justify-end">
                        {user.status === "disabled" ? (
                          <FormDialog
                            action={changeAccount}
                            fields={{ ...fields, change: "enable" }}
                            label={t("users.enable")}
                            title={t("users.enableTitle")}
                            description={about}
                            submit={t("users.yes")}
                            cancel={t("common.keep")}
                          />
                        ) : (
                          <>
                            <InvitationDialog
                              action={resetAccess}
                              fields={fields}
                              label={t("users.reset")}
                              title={t("users.resetTitle")}
                              description={`${about}. ${t("users.resetHint")}`}
                              submit={t("users.yes")}
                              locale={locale}
                            />
                            <FormDialog
                              action={changeAccount}
                              fields={{ ...fields, change: "role" }}
                              label={t("users.changeRole")}
                              title={t("users.changeRole")}
                              description={about}
                              submit={t("settings.save")}
                              cancel={t("common.keep")}
                            >
                              <SelectField label={t("users.role")} hint={t("users.roleHint")} name="role" defaultValue={user.role} options={roles} />
                            </FormDialog>
                            <FormDialog
                              action={changeDoctor}
                              fields={fields}
                              label={t("users.changeDoctor")}
                              title={t("users.changeDoctor")}
                              description={about}
                              submit={t("settings.save")}
                              cancel={t("common.keep")}
                            >
                              <SelectField
                                label={t("users.doctor")}
                                hint={t("users.doctorHint")}
                                name="doctor_id"
                                defaultValue={user.doctor_id ?? ""}
                                options={[
                                  { value: "", label: t("users.doctorNone") },
                                  ...doctors.filter((one) => one.active).map((one) => ({ value: one.id, label: one.full_name })),
                                ]}
                              />
                            </FormDialog>
                            <FormDialog
                              action={changeAccount}
                              fields={{ ...fields, change: "disable" }}
                              label={t("users.disable")}
                              title={t("users.disableTitle")}
                              description={`${about}. ${t("users.disableHint")}`}
                              submit={t("users.yes")}
                              cancel={t("common.keep")}
                              destructive
                            />
                          </>
                        )}
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
