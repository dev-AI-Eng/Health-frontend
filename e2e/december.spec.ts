/**
 * The client's points 2 and 4 to 12 of 24 December, each as the person at reception would meet
 * it. The rules behind them are tested in the API; here it is that the screens keep them.
 */

import { expect, test, type Page } from "@playwright/test";

import { ask, fullName, search, somebody } from "./people";

/** A free hour of a doctor, in the clinic's own days and times. */
async function freeHour(page: Page): Promise<{ doctor: string; date: string; time: string }> {
  const doctors = await ask(page, "/review/doctors");
  const types = await ask(page, "/review/appointment-types");
  const day = (ahead: number) => new Date(Date.now() + ahead * 86_400_000).toISOString().slice(0, 10);
  for (const doctor of doctors.filter((one) => one.active)) {
    const free = await ask(page, "/review/availability/slots", {
      doctor_id: doctor.id,
      appointment_type_id: types.find((type) => type.name === "Procedimiento menor")?.id ?? "",
      start_date: day(40),
      end_date: day(60),
    });
    if (free.length === 0) continue;
    const at = new Date(Date.parse(free[0].start) - 5 * 3_600_000).toISOString();
    return { doctor: doctor.id, date: at.slice(0, 10), time: at.slice(11, 16) };
  }
  throw new Error("no doctor has a free hour");
}

async function fill(page: Page, at: { doctor: string; date: string; time: string }): Promise<void> {
  await page.getByLabel("Médico", { exact: true }).selectOption(at.doctor);
  await page.getByLabel("Sede", { exact: true }).selectOption({ index: 1 });
  await page.getByLabel("Tipo de cita").selectOption({ label: "Cita con especialista" });
  await page.getByLabel("Fecha", { exact: true }).fill(at.date);
  await page.getByLabel(/^Hora/).fill(at.time);
}

const agendar = (page: Page) => page.getByRole("button", { name: "Agendar", exact: true }).click();

test.describe("2: pages, the nearest first, and dates", () => {
  test("the diary starts today, the nearest first, and has pages that keep the filters", async ({ page }) => {
    await page.goto("/appointments");
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());
    await expect(page.getByLabel("Desde")).toHaveValue(today);
    const first = page.locator("tbody tr").first();
    const before = await first.textContent();
    await page.getByRole("link", { name: "Siguientes" }).click();
    await expect(page).toHaveURL(new RegExp(`from=${today}.*page=2`));
    await expect(first).not.toHaveText(before ?? "");
    await page.getByRole("link", { name: "Anteriores" }).click();
    await expect(first).toHaveText(before ?? "");
  });

  test("the diary is filtered by date, and an empty day says so", async ({ page }) => {
    await page.goto("/appointments");
    await page.getByLabel("Desde").fill("2020-01-01");
    await page.getByLabel("Hasta").fill("2020-01-02");
    await page.getByRole("button", { name: "Filtrar" }).click();
    await expect(page.getByText("No hay citas con esos filtros.")).toBeVisible();
    await page.getByRole("link", { name: "Quitar filtros" }).click();
    await expect(page.locator("tbody tr").first()).toBeVisible();
  });

  for (const path of ["/patients", "/doctors"]) {
    test(`${path} has a second page`, async ({ page }) => {
      await page.goto(path);
      const first = page.locator("tbody tr").first();
      const before = await first.textContent();
      const next = page.getByRole("link", { name: "Siguientes" }).or(page.getByRole("button", { name: "Siguientes" }));
      test.skip((await next.count()) === 0, "this clinic fits on one page");
      await next.click();
      await expect(first).not.toHaveText(before ?? "");
    });
  }
});

test.describe("3 to 9: a new appointment", () => {
  test("everything starts empty, and what is missing is named in red", async ({ page }) => {
    await page.goto("/appointments/new");
    for (const label of ["Médico", "Sede", "Fecha"]) await expect(page.getByLabel(label, { exact: true })).toHaveValue("");
    for (const label of [/Tipo de cita/, /^Hora/, /Duración/]) await expect(page.getByLabel(label)).toHaveValue("");
    await expect(page.getByPlaceholder("Escriba el documento")).toBeVisible();

    await page.getByLabel(/^Hora/).fill("10:00");
    await agendar(page);
    for (const label of ["Paciente", "Médico", "Sede", "Tipo de cita", "Fecha"]) {
      await expect(page.getByText(`Complete el campo: ${label}`, { exact: true })).toBeVisible();
    }
    await expect(page.getByText("Complete el campo: Hora", { exact: true })).toHaveCount(0);
    await expect(page.getByLabel(/^Hora/)).toHaveValue("10:00");
  });

  test("the length follows the type and goes from 10 to 60 in steps of 5", async ({ page }) => {
    await page.goto("/appointments/new");
    const length = page.getByLabel(/Duración/);
    await page.getByLabel("Tipo de cita").selectOption({ label: "Cita con especialista" });
    await expect(length).toHaveValue("30");
    const offered = await length.locator("option").evaluateAll((all) => all.map((one) => (one as HTMLOptionElement).value));
    expect(offered).toEqual(["", ...Array.from({ length: 11 }, (_, index) => String(10 + index * 5))]);
  });

  test("a past date is refused and the rest stays; then it books, shows it and books another", async ({ page }) => {
    const patient = await somebody(page);
    const at = await freeHour(page);
    await page.goto("/appointments/new");
    await search(page, patient);
    await expect(page.getByRole("button", { name: "Cambiar de paciente" })).toBeVisible();

    await fill(page, { ...at, date: "2026-01-05" });
    await page.getByLabel(/Duración/).selectOption("45");
    await agendar(page);
    await expect(page.locator("p[role=alert]")).toContainText(/ya pasó/);
    await expect(page.getByLabel("Médico", { exact: true })).toHaveValue(at.doctor);
    await expect(page.getByLabel(/^Hora/)).toHaveValue(at.time);

    await page.getByLabel("Fecha", { exact: true }).fill(at.date);
    await agendar(page);
    const done = page.getByRole("status").filter({ hasText: "Cita agendada" });
    await expect(done).toContainText(fullName(patient), { timeout: 20_000 });
    await expect(done).toContainText("45 min");
    // What was typed is still there.
    await expect(page.getByLabel("Fecha", { exact: true })).toHaveValue(at.date);

    const href = await done.getByRole("link", { name: "Ver en Citas" }).getAttribute("href");
    await done.getByRole("button", { name: "Agendar otro paciente" }).click();
    await expect(page.getByLabel("Nombre", { exact: true })).toHaveValue("");
    await expect(page.getByLabel(/^Hora/)).toHaveValue("");
    await expect(page.getByLabel("Médico", { exact: true })).toHaveValue(at.doctor);

    await page.getByRole("button", { name: "Limpiar", exact: true }).last().click();
    await expect(page.getByLabel("Médico", { exact: true })).toHaveValue("");
    await expect(page.getByLabel("Fecha", { exact: true })).toHaveValue("");

    await page.goto(href ?? "");
    await expect(page.locator("tbody tr").filter({ hasText: fullName(patient) }).first()).toBeVisible();
  });
});

test.describe("10 to 12: the simulator", () => {
  test("the appointment is picked, the options are pressed, and two groups end with the closing message", async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto("/conversation");
    await expect(page.getByLabel(/Número del paciente/)).toHaveValue("");
    await expect(page.getByLabel(/Mensaje del paciente/)).toHaveValue("");

    // Somebody no other test writes as: two groups of dates last a day.
    const picker = page.getByLabel("Paciente y cita");
    const all = await picker.locator("option").evaluateAll((options) =>
      options.map((one) => ({ value: (one as HTMLOptionElement).value, label: one.textContent ?? "" })),
    );
    const answers = page.getByRole("group", { name: "Responder con una opción" });
    let offered = false;
    for (const option of all.slice(1).filter((one) => !one.label.includes("Fernando Ocampo")).slice(0, 12)) {
      await picker.selectOption(option.value);
      await page.getByRole("button", { name: "Enviar el mensaje de la clínica" }).click();
      // Without consent, or with a number another patient shares, there is no message to answer.
      const again = answers.getByRole("button", { name: /Deseo reprogramar mi cita/ });
      const sent = await again.waitFor({ timeout: 8_000 }).then(() => true, () => false);
      if (!sent) continue;
      await expect(picker).toHaveValue(option.value);
      await expect(page.getByRole("status").filter({ hasText: "Cita:" })).toContainText(option.label.split(" · ")[0]);
      await again.click();
      const more = answers.getByRole("button", { name: /^6 · Otras fechas disponibles/ });
      await expect(more.or(page.getByText(/Escalado a una persona/)).first()).toBeVisible({ timeout: 20_000 });
      if (await more.isVisible()) {
        await more.click();
        offered = true;
        break;
      }
    }
    expect(offered, "no patient was offered two groups of dates").toBe(true);

    // The client's decision of 29 December: the second group ends at 6 = cancel, and only a
    // patient who writes that they want more dates gets the closing message.
    await expect(answers.getByRole("button", { name: /^6 · Cancelar la cita/ })).toBeVisible({ timeout: 20_000 });
    await expect(answers.getByRole("button", { name: /Otras fechas/ })).toHaveCount(0);
    await page.getByLabel(/Mensaje del paciente/).fill("Quiero más fechas");
    await page.getByRole("button", { name: "Enviar", exact: true }).click();
    await expect(page.getByText(/por el momento no tenemos más fechas disponibles/).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/Escalado a una persona/)).toBeVisible();
    // The appointment stays.
    await expect(page.getByRole("status").filter({ hasText: "Cita:" })).toContainText(/agendada|confirmada/i);
  });
});
