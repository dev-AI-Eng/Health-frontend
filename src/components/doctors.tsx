"use client";

/** The clinic's doctors, searched in the browser: a clinic has a list, not a database. */

import Link from "next/link";
import { useState } from "react";
import { Stethoscope } from "lucide-react";
import { cn } from "cn";

import { TextField } from "@/components/fields";
import { Empty } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Doctor } from "@/lib/api";
import { type Locale, translator } from "@/lib/i18n";
import { matches } from "@/lib/match";

export function DoctorList({ doctors, locale }: { doctors: Doctor[]; locale: Locale }) {
  const t = translator(locale);
  const [typed, setTyped] = useState("");
  const shown = doctors.filter((doctor) =>
    matches(typed, [doctor.full_name, doctor.specialty, doctor.phone, doctor.secondary_phone, doctor.email]),
  );

  return (
    <>
      <TextField
        label={t("doctors.search")}
        type="search"
        placeholder={t("doctors.searchPh")}
        autoComplete="off"
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        className="mb-5 max-w-md"
      />
      <Card className="overflow-hidden py-0">
        {shown.length === 0 ? (
          <Empty icon={<Stethoscope className="size-5" />}>{t(doctors.length === 0 ? "doctors.empty" : "doctors.noneMatch")}</Empty>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>{t("doctors.col.doctor")}</TableHead>
                  <TableHead>{t("doctors.col.specialty")}</TableHead>
                  <TableHead>{t("doctors.col.phone")}</TableHead>
                  <TableHead>{t("doctors.col.secondaryPhone")}</TableHead>
                  <TableHead>{t("doctors.col.email")}</TableHead>
                  <TableHead>{t("doctors.col.status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((doctor) => (
                  <TableRow key={doctor.id}>
                    <TableCell className="font-medium">
                      {/* Links to the schedule behind them: the weekly rules,
                          the dated exceptions, and what they can offer. */}
                      <Link
                        href={`/doctors/${doctor.id}`}
                        className="hover:text-primary underline-offset-4 transition-colors hover:underline"
                      >
                        {doctor.full_name}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {doctor.specialty || "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground font-mono text-xs">
                      {doctor.phone ?? "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground font-mono text-xs">
                      {doctor.secondary_phone ?? "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-[14rem] truncate text-sm">
                      {doctor.email ?? "—"}
                    </TableCell>
                    <TableCell>
                      {/* An inactive doctor keeps their history but takes no new
                          appointments, so the distinction matters here. */}
                      <Badge
                        variant="secondary"
                        className={cn(
                          "ring-1 ring-inset",
                          doctor.active ? "status-confirmed" : "status-cancelled",
                        )}
                      >
                        {doctor.active ? t("doctors.active") : t("doctors.inactive")}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </>
  );
}
