/**
 * The client's twelve points of 24 December, each as the person at reception would meet it.
 * The rules behind them are tested in the API; here it is that the screens keep them.
 */

import { expect, type Page, test } from "@playwright/test";

import { ask } from "./auth";

type Row = Record<string, string>;

const fullName = (patient: Row) => `${patient.given_names} ${patient.family_names}`;

/** Somebody whose whole name is only theirs, so that the search finds one person. */
async function somebody(page: Page): Promise<Row> {
  const people: Row[] = (await ask(page.request, "/review/patients", { limit: 100 })).items;
  const names = people.map(fullName);
  const one = people.find((person) => names.filter((name) => name === fullName(person)).length === 1);
  if (!one) throw new Error("no patient with a name of their own");
  return one;
}

/** Type the name in the one search box (point 13); a list is narrowed as soon as one matches. */
async function search(page: Page, patient: Row): Promise<void> {
  await page.getByLabel("Buscar paciente").fill(fullName(patient));
}

/** In a form, the patient found is chosen with a click, never while staff are still typing. */
async function choose(page: Page, patient: Row): Promise<void> {
  await search(page, patient);
  await page.getByRole("row").filter({ hasText: fullName(patient) }).getByRole("button", { name: "Elegir" }).first().click();
}

/** A free hour of a doctor, in the clinic's own days and times. */
async function freeHour(page: Page, skip = 0): Promise<{ doctor: string; date: string; time: string }> {
  const doctors: Row[] = (await ask(page.request, "/review/doctors", { limit: 100 })).items;
  let seen = 0;
  for (const doctor of doctors.filter((one) => one.active)) {
    const month = new Date(Date.now() + 40 * 86_400_000).toISOString().slice(0, 7);
    const calendar = await ask(page.request, `/review/doctors/${doctor.id}/calendar`, { month });
    for (const span of calendar.days.flatMap((day: { free: { start: string; end: string }[] }) => day.free)) {
      if (Date.parse(span.end) - Date.parse(span.start) < 3_600_000 || seen++ < skip) continue;
      const at = new Date(Date.parse(span.start) - 5 * 3_600_000).toISOString();
      return { doctor: doctor.id as string, date: at.slice(0, 10), time: at.slice(11, 16) };
    }
  }
  throw new Error("no doctor has a free hour next month");
}

async function fill(page: Page, at: { doctor: string; date: string; time: string }): Promise<void> {
  await page.getByLabel("Médico", { exact: true }).selectOption(at.doctor);
  await page.getByLabel("Sede", { exact: true }).selectOption({ index: 1 });
  await page.getByLabel("Tipo de cita").selectOption({ label: "Cita con especialista" });
  await page.getByLabel("Fecha", { exact: true }).fill(at.date);
  await page.getByLabel(/^Hora/).fill(at.time);
}

const agendar = (page: Page) => page.getByRole("button", { name: "Agendar", exact: true }).click();

test.describe("1 and 2: every list is searched and paged", () => {
  for (const path of ["/appointments", "/escalations", "/follow-up", "/handsets", "/audit"]) {
    test(`${path} is narrowed to one patient, whose name never reaches the address`, async ({ page }) => {
      const patient = await somebody(page);
      await page.goto(path);
      await search(page, patient);

      await expect(page.getByRole("link", { name: "Ver todos los pacientes" })).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`patient(_id)?=${patient.id}`));
      expect(decodeURIComponent(page.url())).not.toContain(patient.family_names.split(" ")[0]);

      await page.getByRole("link", { name: "Ver todos los pacientes" }).click();
      await expect(page.getByLabel("Buscar paciente")).toBeVisible();
    });
  }

  test("the appointments of the patient found are only theirs, and the filter keeps them", async ({ page }) => {
    const [visit]: Row[] = (await ask(page.request, "/review/appointments", { limit: 1 })).items;
    await page.goto(`/appointments?from=2020-01-01&patient=${visit.patient_id}`);
    await page.getByRole("button", { name: "Filtrar" }).click();
    await expect(page).toHaveURL(new RegExp(`patient=${visit.patient_id}`));
    const names = await page.locator(`tbody a[href^="/patients/"]`).evaluateAll((links) => links.map((link) => link.getAttribute("href")));
    expect(names.length).toBeGreaterThan(0);
    expect(new Set(names)).toEqual(new Set([`/patients/${visit.patient_id}`]));
  });

  test("a doctor is found by a word of the name, without accents", async ({ page }) => {
    const doctors: Row[] = (await ask(page.request, "/review/doctors", { limit: 100 })).items;
    const wanted = doctors[0].full_name;
    await page.goto("/doctors");
    await page.getByLabel("Buscar médico").fill(wanted.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase());
    await expect(page.getByRole("link", { name: wanted }).first()).toBeVisible();
    await page.getByLabel("Buscar médico").fill("zzzz");
    await expect(page.getByText(/Ningún médico coincide/)).toBeVisible();
  });
});

test.describe("3 to 9: a new appointment", () => {
  test("everything starts empty, and what is missing is named in red", async ({ page }) => {
    await page.goto("/appointments/new");
    for (const label of ["Médico", "Sede", "Fecha"]) await expect(page.getByLabel(label, { exact: true })).toHaveValue("");
    for (const label of [/Tipo de cita/, /^Hora/, /Duración/]) await expect(page.getByLabel(label)).toHaveValue("");
    await expect(page.getByPlaceholder("Nombre, documento o celular")).toBeVisible();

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
    await choose(page, patient);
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
    await expect(page.getByLabel("Buscar paciente")).toHaveValue("");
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

    // One search for the patient (point 23), then which of their appointments. Somebody no other
    // test writes as: two groups of dates last a day.
    const people: Row[] = (await ask(page.request, "/review/patients", { limit: 100 })).items;
    const names = people.map(fullName);
    const today = new Date().toISOString().slice(0, 10);
    const upcoming: Row[] = (await ask(page.request, "/review/appointments", { date_from: today, limit: 100 })).items;
    const candidates = upcoming.filter(
      (one) =>
        ["scheduled", "confirmed"].includes(one.status) &&
        Date.parse(one.start) > Date.now() &&
        !one.patient_name.includes("Fernando Ocampo") &&
        names.filter((name) => name === one.patient_name).length === 1,
    );
    const answers = page.getByRole("group", { name: "Responder con una opción" });
    let offered = false;
    for (const option of candidates.slice(0, 12)) {
      await page.getByLabel("Buscar paciente").fill(option.patient_name);
      await page.getByRole("row").filter({ hasText: option.patient_name }).getByRole("button", { name: "Elegir" }).first().click();
      const picker = page.getByLabel("Cita", { exact: true });
      await picker.selectOption(option.id);
      // Who it is, before anything is sent (point 24).
      await expect(page.getByText("Autorización", { exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Enviar el mensaje de la clínica" }).click();
      // Without consent, or with a number another patient shares, there is no message to answer.
      const again = answers.getByRole("button", { name: /Deseo reprogramar mi cita/ });
      const sent = await again.waitFor({ timeout: 8_000 }).then(() => true, () => false);
      if (!sent) {
        await page.getByRole("button", { name: "Cambiar de paciente" }).click();
        continue;
      }
      await expect(picker).toHaveValue(option.id);
      await expect(page.getByRole("status").filter({ hasText: "Cita:" })).toContainText(option.patient_name);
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
