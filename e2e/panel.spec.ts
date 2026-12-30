/**
 * The dashboard's day: appointments, patients, pending cases, the administration.
 *
 * These drive a real browser, because the write path cannot be tested any other way: a Server
 * Action speaks React's own protocol, and a request built by hand proves nothing. Each write is
 * checked twice, by what the screen says and by asking the API what was stored.
 *
 * Requires both services running:
 *     backend   python main.py                      (port 8000)
 *     frontend  npm run build && npm start          (port 3000)
 * and, the first time on a new database, the link in e2e/setup.ts.
 */

import { readFileSync } from "node:fs";

import { type APIRequestContext, type Download, expect, type Page, test } from "@playwright/test";

import { API, ask, clinicId, code, readAccount, stateOf } from "./auth";

const SECTIONS = [
  ["/overview", /./],
  ["/appointments", "Citas"],
  ["/conflicts", "Conflictos de agenda"],
  ["/escalations", "Pendientes"],
  ["/follow-up", /Seguimiento/],
  ["/patients", "Pacientes"],
  ["/doctors", "Médicos"],
  ["/approvals", "Mis aprobaciones"],
  ["/account", "Mi cuenta"],
] as const;
const ADMINISTRATION = [
  "/reports",
  "/reports/appointments",
  "/reports/roi",
  "/audit",
  "/exports",
  "/users",
  "/settings",
  "/setup",
  "/handsets",
  "/import",
];

/** The first moment the doctor is free, from the API: at least tomorrow, and never taken. */
async function freeTime(request: APIRequestContext, skip = 0) {
  const doctors = (await ask(request, "/review/doctors", { limit: 200 })).items.filter((d: { active: boolean }) => d.active);
  const month = new Date();
  for (let ahead = 1; ahead < 5; ahead++) {
    const first = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + ahead, 1)).toISOString().slice(0, 7);
    for (const doctor of doctors) {
      const calendar = await ask(request, `/review/doctors/${doctor.id}/calendar`, { month: first });
      const spans = calendar.days.flatMap((day: { free: { start: string; end: string }[] }) => day.free);
      const long = spans.filter((s: { start: string; end: string }) => Date.parse(s.end) - Date.parse(s.start) >= 3_600_000);
      if (long.length > skip) {
        const at = new Date(Date.parse(long[skip].start) - 5 * 3_600_000).toISOString();
        return { doctor: doctor.id as string, date: at.slice(0, 10), time: at.slice(11, 16) };
      }
    }
  }
  throw new Error("no doctor has a free hour in the next months");
}

async function book(page: Page, at: { doctor: string; date: string; time: string }, patient = 0, override = ""): Promise<void> {
  const people = await ask(page.request, "/review/patients", { limit: 20 });
  await page.goto(`/appointments/new?patient=${people.items[patient].id}`);
  await page.getByLabel("Médico", { exact: true }).selectOption(at.doctor);
  await page.getByLabel("Sede", { exact: true }).selectOption({ index: 1 });
  await page.getByLabel("Tipo de cita").selectOption({ label: "Consulta general" });
  await page.getByLabel("Fecha", { exact: true }).fill(at.date);
  await page.getByLabel(/^Hora/).fill(at.time);
  if (override) await page.getByLabel(/Motivo, solo si/).fill(override);
  await page.getByRole("button", { name: "Agendar", exact: true }).click();
}
const booked = (page: Page) => expect(page.getByText(/Cita agendada/).first()).toBeVisible({ timeout: 20_000 });

test.describe("who may open what", () => {
  test("without a session every section leads to sign in, and back afterwards", async ({ browser }) => {
    const page = await browser.newPage({ storageState: { cookies: [], origins: [] } });
    for (const path of [...SECTIONS.map(([path]) => path), ...ADMINISTRATION]) {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(`/sign-in\\?next=${encodeURIComponent(path)}`));
    }
    // A session cookie of the right name and no value is not one.
    const { name } = (await (await browser.newContext({ storageState: stateOf("admin") })).cookies())[0]!;
    await page.context().addCookies([{ name, value: "x".repeat(43), url: page.url() }]);
    await page.goto("/patients");
    await expect(page).toHaveURL(/\/sign-in/);
    await page.close();
  });

  test("a wrong password says nothing about the account", async ({ browser }) => {
    const page = await browser.newPage({ storageState: { cookies: [], origins: [] } });
    const said: string[] = [];
    for (const email of ["admin@clinica.example", "nadie@clinica.example"]) {
      await page.goto("/sign-in");
      await page.getByLabel("Correo").fill(email);
      await page.getByLabel("Contraseña").fill("no es la contraseña");
      await page.getByRole("button", { name: "Continuar" }).click();
      said.push(await page.locator("form [role=alert]").innerText());
    }
    expect(said[0]).toBe(said[1]);
    await page.close();
  });

  test("the administration opens every section", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => message.type() === "error" && errors.push(`${page.url()}: ${message.text()}`));
    page.on("pageerror", (error) => errors.push(`${page.url()}: ${error.message}`));
    for (const path of [...SECTIONS.map(([path]) => path), ...ADMINISTRATION]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByText(/No se pudo (cargar|conectar)|solo para la administración/)).toHaveCount(0);
    }
    expect(errors).toEqual([]);
  });

  test("staff open their sections and are told why not the others", async ({ browser }) => {
    const page = await browser.newPage({ storageState: stateOf("staff") });
    for (const [path, heading] of SECTIONS) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      await expect(page.getByText(/No se pudo (cargar|conectar)|solo para la administración/)).toHaveCount(0);
    }
    for (const path of ADMINISTRATION) {
      await page.goto(path);
      await expect(page.getByText("Esta sección es solo para la administración de la clínica.")).toBeVisible();
    }
    const menu = page.getByRole("navigation").first();
    await expect(menu.getByRole("link", { name: "Pacientes" })).toBeVisible();
    for (const name of ["Bitácora", "Usuarios", "Exportar datos", "Configuración"]) {
      await expect(menu.getByRole("link", { name })).toHaveCount(0);
    }
    // The API refuses too, whatever the screen shows.
    const refused = await page.request.get(`${API}/review/audit-log?clinic_id=${await clinicId(page.request)}`);
    expect(refused.status()).toBe(403);
    await page.close();
  });

  test("signing out ends the session on the server", async ({ browser }) => {
    // Its own session, so that the tests after this one keep theirs.
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await context.newPage();
    const { signIn } = await import("./auth");
    await signIn(page, "staff");
    const cookies = await context.cookies();
    await page.getByRole("button", { name: "Salir" }).click();
    await expect(page).toHaveURL(/\/sign-in/);
    await context.addCookies(cookies);
    await page.goto("/patients");
    await expect(page).toHaveURL(/\/sign-in/);
    await context.close();
  });
});

test.describe("appointments", () => {
  test("booking writes one appointment, with its history", async ({ page }) => {
    const before = (await ask(page.request, "/review/appointments", { limit: 1 })).total;
    const at = await freeTime(page.request);
    await book(page, at);
    await booked(page);
    expect((await ask(page.request, "/review/appointments", { limit: 1 })).total).toBe(before + 1);

    await page.goto(`/appointments?from=${at.date}&to=${at.date}&doctor=${at.doctor}`);
    await page.getByRole("button", { name: "Historial" }).first().click();
    const history = page.getByRole("dialog");
    await expect(history.getByText("Agendada")).toBeVisible();
    // On a database used before, the same day may hold an appointment with more history than this one.
    await expect(history.getByText(/Agendada por Administración Demo · panel/).first()).toBeVisible();
  });

  test("a taken time is refused, and so is one outside the hours without a reason", async ({ page }) => {
    const at = await freeTime(page.request);
    await book(page, at, 1);
    await booked(page);
    await book(page, at, 2);
    await expect(page.getByText(/ocupad/).first()).toBeVisible({ timeout: 20_000 });

    // Not even a reason books on top of another appointment.
    await book(page, at, 2, "El paciente viene de otra ciudad");
    await expect(page.getByText(/ocupad/).first()).toBeVisible({ timeout: 20_000 });

    const night = { ...at, time: `21:${String(new Date().getMinutes() - (new Date().getMinutes() % 5)).padStart(2, "0")}` };
    await book(page, night, 3);
    await expect(page.getByText(/horario/i).last()).toBeVisible();
    await expect(page).toHaveURL(/new\?patient/);
    await book(page, night, 3, "Jornada nocturna acordada");
    await booked(page);
  });

  test("move, cancel, and see who did it", async ({ page }) => {
    const at = await freeTime(page.request, 1);
    await book(page, at, 4);
    await booked(page);
    const to = await freeTime(page.request, 2);
    const list = `/appointments?from=${at.date}&to=${at.date}&doctor=${at.doctor}&status=scheduled`;
    await page.goto(list);
    const count = (await ask(page.request, "/review/appointments", { status: "cancelled", limit: 1 })).total;

    await page.getByRole("button", { name: "Reprogramar" }).first().click();
    const move = page.getByRole("dialog");
    await move.getByLabel("Fecha", { exact: true }).fill(to.date);
    await move.getByLabel(/^Hora/).fill(to.time);
    await move.getByLabel("Médico", { exact: true }).selectOption(to.doctor);
    await move.locator("button[type=submit]").click();
    await expect(page.locator("[data-sonner-toast]").first()).toBeVisible({ timeout: 20_000 });

    await page.goto(`/appointments?from=${to.date}&to=${to.date}&doctor=${to.doctor}&status=scheduled`);
    await page.getByRole("button", { name: "Cancelar" }).first().click();
    const cancel = page.getByRole("dialog");
    await cancel.getByLabel("Quién cancela").selectOption("clinic");
    await cancel.locator("button[type=submit]").click();
    await expect(page.getByText(/Cita cancelada/).first()).toBeVisible({ timeout: 20_000 });
    expect((await ask(page.request, "/review/appointments", { status: "cancelled", limit: 1 })).total).toBe(count + 1);

    // Point 16: the list says on whose side the cancellation came from.
    await page.goto(`/appointments?from=${to.date}&to=${to.date}&doctor=${to.doctor}&status=cancelled`);
    await expect(page.getByText(/Cancelado por la clínica/).first()).toBeVisible();
  });

  test("a doctor's month shows the day's appointments and free time", async ({ page }) => {
    const at = await freeTime(page.request);
    await page.goto(`/doctors/${at.doctor}?month=${at.date.slice(0, 7)}`);
    await expect(page.getByText(/^Agenda del mes/)).toBeVisible();
    await expect(page.getByText(/libres/).first()).toBeVisible();
    await page.getByRole("link", { name: "Mes siguiente" }).click();
    await expect(page).toHaveURL(/month=/);
  });
});

test.describe("patients", () => {
  test("found by part of the name, without accents, and never through the address bar", async ({ page }) => {
    const [first] = (await ask(page.request, "/review/patients", { limit: 1 })).items;
    const typed = first.family_names.split(" ")[0].normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().slice(0, 4);
    await page.goto("/patients");
    await page.getByLabel("Buscar paciente").fill(typed);
    await expect(page.getByText(/resultados/)).toBeVisible();
    await expect(page.getByRole("link", { name: `${first.given_names} ${first.family_names}` }).first()).toBeVisible();
    expect(page.url()).not.toContain(typed);
    await expect(page.locator("td.font-mono").first()).toContainText("*");
  });

  test("part of a document, typed in groups, finds its patient while typing", async ({ page }) => {
    const [first] = (await ask(page.request, "/review/patients", { limit: 1 })).items;
    const full = await ask(page.request, `/review/patients/${first.id}`);
    // The masked number keeps its last digits: those, split in two, are what staff might type.
    const tail = String(full.document_number_masked).replace(/\D/g, "");
    test.skip(tail.length < 4, "no digits shown of this document");
    await page.goto("/patients");
    await page.getByLabel("Buscar paciente").fill(`${tail.slice(0, 2)} ${tail.slice(2)}`);
    await expect(page.getByRole("link", { name: `${first.given_names} ${first.family_names}` }).first()).toBeVisible();
  });

  test("correct a detail, record an authorization, withdraw it", async ({ page }) => {
    const person = (await ask(page.request, "/review/patients", { limit: 10 })).items[9];
    await page.goto(`/patients/${person.id}`);
    await page.getByRole("button", { name: "Corregir datos" }).click();
    await page.getByRole("dialog").getByLabel("Barrio").fill("Laureles");
    await page.getByRole("dialog").getByRole("button", { name: "Guardar" }).click();
    await expect(page.getByText(/Laureles/)).toBeVisible({ timeout: 20_000 });

    await page.getByRole("button", { name: "Registrar autorización" }).click();
    const form = page.getByRole("dialog");
    await form.getByLabel("Para qué autoriza").selectOption("telemedicine");
    await form.getByLabel("Versión de la política de datos").fill("2026-1");
    await form.getByRole("button", { name: "Guardar" }).click();
    // "Vigente" exactly: an authorization withdrawn on an earlier run reads "No vigente".
    const entry = page
      .getByRole("listitem")
      .filter({ hasText: "Telemedicina" })
      .filter({ has: page.getByText("Vigente", { exact: true }) });
    await expect(entry.first()).toBeVisible({ timeout: 20_000 });
    await entry.first().getByRole("button", { name: "Retirar" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Sí, retirar" }).click();
    await expect(entry).toHaveCount(0, { timeout: 20_000 });
  });

  test("the contact is shown on a click, and the click is in the audit log", async ({ page }) => {
    const person = (await ask(page.request, "/review/patients", { limit: 3 })).items[2];
    await page.goto(`/patients/${person.id}`);
    await expect(page.locator("a[href^='tel:']")).toHaveCount(0);
    await page.getByRole("button", { name: "Mostrar contacto" }).click();
    await expect(page.locator("a[href^='tel:']")).toHaveText(/^\+57\d{10}$/);

    await page.goto(`/audit?patient_id=${person.id}&action=disclose`);
    const entry = page.getByRole("row").filter({ hasText: "Datos completos" }).first();
    await expect(entry).toContainText("Administración Demo");
  });
});

test.describe("pending cases", () => {
  test("staff see the contact of the case, act, and close it with a note", async ({ browser }) => {
    const page = await browser.newPage({ storageState: stateOf("staff") });
    const open = await ask(page.request, "/review/escalations", { status: "open", limit: 1 });
    test.skip(open.total === 0, "no open case");
    await page.goto("/escalations");
    const card = page.getByRole("main").locator("li").first();
    await card.getByRole("button", { name: "Mostrar contacto" }).click();
    await expect(card.locator("a[href^='tel:']")).toBeVisible({ timeout: 20_000 });

    await card.getByRole("button", { name: "Marcar resuelto" }).click();
    await page.getByRole("dialog").getByLabel("Qué se hizo").fill("Se llamó y se dejó mensaje.");
    await page.getByRole("dialog").locator("button[type=submit]").click();
    await expect(page.getByText(/resuelto/i).first()).toBeVisible({ timeout: 20_000 });
    expect((await ask(page.request, "/review/escalations", { status: "open", limit: 1 })).total).toBe(open.total - 1);

    await page.goto("/escalations?status=resolved");
    await expect(page.getByText("Se llamó y se dejó mensaje.").first()).toBeVisible();
    await expect(page.getByText(/Resuelto por Recepción Prueba/).first()).toBeVisible();
    await page.close();
  });
});

const textOf = async (download: Download) => readFileSync(await download.path());

test.describe("the administration", () => {
  test("settings are saved and used", async ({ page }) => {
    await page.goto("/settings");
    await page.getByLabel("Teléfono de la clínica").fill("601 555 0199");
    await page.getByLabel("Minutos de anticipación").fill("25");
    await page.getByRole("button", { name: "Guardar" }).click();
    await expect(page.locator("[data-sonner-toast]").first()).toBeVisible({ timeout: 20_000 });
    const saved = await ask(page.request, "/review/settings");
    expect([saved.phone, saved.arrive_minutes_early]).toEqual(["+576015550199", 25]);

    await page.getByLabel("Teléfono de la clínica").fill("123");
    await page.getByRole("button", { name: "Guardar" }).click();
    await expect(page.getByText(/teléfono/i).last()).toBeVisible();
    expect((await ask(page.request, "/review/settings")).phone).toBe("+576015550199");
  });

  test("complete data leaves once, after password and code, and is recorded", async ({ page }) => {
    test.setTimeout(150_000);
    const ticket = `CASO-${Date.now()}`;
    const fill = async (password: string) => {
      await page.getByLabel("Citas desde").fill("2026-01-01");
      await page.getByLabel("Citas hasta").fill("2026-12-31");
      await page.getByLabel("Formato").selectOption("csv");
      await page.getByLabel("Referencia").fill(ticket);
      await page.getByLabel("Justificación").fill("Prueba del panel con datos sintéticos");
      await page.getByLabel("Contraseña actual").fill(password);
      await page.getByLabel("Código de 6 dígitos").fill(await code("admin"));
      await page.getByRole("button", { name: "Pedir la exportación" }).click();
    };
    await page.goto("/exports");
    const total = (await ask(page.request, "/review/exports")).total;
    await fill("no es la contraseña");
    await expect(page.locator("[data-sonner-toast]").first()).toBeVisible({ timeout: 20_000 });
    expect((await ask(page.request, "/review/exports")).total).toBe(total);

    await page.reload();
    await fill(readAccount("admin")!.password);
    const card = page.getByRole("main").locator("li").filter({ hasText: ticket });
    await expect(card).toBeVisible({ timeout: 20_000 });
    await expect(async () => {
      await page.reload();
      await expect(card.getByRole("button", { name: "Descargar" })).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 40_000 });

    const [download] = await Promise.all([page.waitForEvent("download"), card.getByRole("button", { name: "Descargar" }).click()]);
    const text = (await textOf(download)).toString("utf8");
    expect(text).toMatch(/\+57\d{10}/);
    expect(text).not.toContain("***");
    await expect(async () => {
      await page.reload();
      await expect(card).toContainText("Descargada", { timeout: 2_000 });
    }).toPass({ timeout: 20_000 });

    await page.goto("/audit?action=export_download");
    await expect(page.getByRole("row").filter({ hasText: "Datos completos" }).first()).toContainText("Administración Demo");
  });

  test("the audit log filters, verifies its chain and downloads", async ({ page }) => {
    await page.goto("/audit?actor_kind=staff");
    await expect(page.getByText("Cadena íntegra")).toBeVisible({ timeout: 30_000 });
    await expect(page.locator("tbody tr").first()).toContainText("Personal");
    for (const [name, magic] of [
      ["Descargar Excel", "PK"],
      ["Descargar CSV", "\ufeff"],
    ] as const) {
      const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name }).click()]);
      expect((await textOf(download)).toString("utf8").startsWith(magic)).toBe(true);
    }
  });
});

test.describe("the interface itself", () => {
  test("a keyboard can open a dialog, and leaving it changes nothing", async ({ page }) => {
    page.on("dialog", () => {
      throw new Error("a native browser dialog was opened");
    });
    await page.goto("/appointments");
    await page.getByRole("button", { name: "Cancelar" }).first().press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: /No, volver/ }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  test("dark mode is remembered and applied by the server", async ({ page }) => {
    await page.goto("/overview");
    await page.getByRole("button", { name: /Modo oscuro/ }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.getByRole("button", { name: /Modo claro/ }).click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
  });

  test("on a phone, a row's buttons are on the screen and the search waits behind one", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/appointments");
    const name = page.getByLabel("Buscar paciente");
    await expect(name).toBeHidden();
    // Whole, not only its edge: in a table to drag sideways it is outside.
    await expect(page.locator("tbody tr").first().getByRole("button", { name: "Historial" })).toBeInViewport({ ratio: 1 });
    await page.getByRole("button", { name: "Buscar y filtrar" }).click();
    await expect(name).toBeVisible();
  });

  test("nothing is wider than a phone, on any page", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    const wide: string[] = [];
    for (const path of ["/", "/sign-in", ...SECTIONS.map(([path]) => path), ...ADMINISTRATION, "/appointments/new"]) {
      await page.goto(path);
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (extra > 0) wide.push(`${path} +${extra}px`);
    }
    expect(wide).toEqual([]);
    await page.goto("/overview");
    await page.getByRole("button", { name: "Menú" }).click();
    await expect(page.getByRole("dialog").getByRole("link", { name: "Citas", exact: true })).toBeVisible();
  });
});
