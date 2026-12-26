import { AdminOnly, ApiFailure, Empty, PageHeading } from "@/components/page";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { UserInviteForm } from "@/components/user-invite-form";
import { UserRowActions } from "@/components/user-row-actions";
import {
  changeUserRole,
  inviteUser,
  resetUserAccount,
  toggleUserDisabled,
} from "@/lib/actions";
import { listUsers, type UserRole, type UserStatus } from "@/lib/api";
import { translator, type CopyKey } from "@/lib/i18n";
import { load } from "@/lib/load";
import { currentLocale } from "@/lib/locale";
import { currentRole } from "@/lib/session";
import { stamp } from "@/lib/when";

/** Rendered per request: accounts change as people are invited and activate. */
export const dynamic = "force-dynamic";

// Reception is the first (default) option: the lesser privilege is the safer default.
const ROLES: UserRole[] = ["staff", "clinic_admin"];

const STATUS_CLASS: Record<UserStatus, string> = {
  active: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  invited: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  locked: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200",
  disabled: "bg-muted text-muted-foreground",
};

export default async function UsersPage() {
  const [locale, role] = await Promise.all([currentLocale(), currentRole()]);
  const t = translator(locale);

  if (role !== "admin") {
    return <AdminOnly title={t("users.title")} locale={locale} />;
  }

  const result = await load("users", (clinic) => listUsers(clinic.id));
  if (!result.ok) {
    return <ApiFailure detail={result.spanish} requestId={result.requestId} locale={locale} />;
  }
  const users = result.data;
  const when = stamp(locale);

  const linkLabels = {
    title: t("users.linkTitle"),
    hint: t("users.linkHint"),
    copy: t("users.copy"),
    copied: t("users.copied"),
    expires: t("users.expires"),
    close: t("users.close"),
  };

  return (
    <>
      <PageHeading title={t("users.title")} subtitle={t("users.subtitle")} />

      <UserInviteForm
        action={inviteUser}
        roles={ROLES.map((value) => ({ value, label: t(`users.role.${value}` as CopyKey) }))}
        labels={{
          invite: t("users.invite"),
          name: t("users.name"),
          email: t("users.email"),
          role: t("users.role"),
          send: t("users.send"),
          sending: t("users.sending"),
          link: linkLabels,
        }}
      />

      {users.length === 0 ? (
        <Empty>{t("users.none")}</Empty>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("users.colName")}</TableHead>
              <TableHead>{t("users.colEmail")}</TableHead>
              <TableHead>{t("users.colRole")}</TableHead>
              <TableHead>{t("users.colStatus")}</TableHead>
              <TableHead>{t("users.colLastSignIn")}</TableHead>
              <TableHead className="text-right">{t("users.colActions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="font-medium">{user.full_name}</TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>{t(`users.role.${user.role}` as CopyKey)}</TableCell>
                <TableCell>
                  <span
                    className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_CLASS[user.status]}`}
                  >
                    {t(`users.status.${user.status}` as CopyKey)}
                  </span>
                </TableCell>
                <TableCell>
                  {user.last_sign_in_at
                    ? when.format(new Date(user.last_sign_in_at))
                    : t("users.never")}
                </TableCell>
                <TableCell className="text-right">
                  <UserRowActions
                    user={user}
                    resetAction={resetUserAccount}
                    disableAction={toggleUserDisabled}
                    roleAction={changeUserRole}
                    labels={{
                      reset: t("users.reset"),
                      disable: t("users.disable"),
                      enable: t("users.enable"),
                      makeAdmin: t("users.makeAdmin"),
                      makeStaff: t("users.makeStaff"),
                      link: linkLabels,
                    }}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </>
  );
}
