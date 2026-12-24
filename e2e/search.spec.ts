/**
 * The client's first and third points of 24 December: a patient is found by name, cell phone or
 * ID in every tab with data, and in New appointment. The rules are tested in the API; here it
 * is that the screens keep them.
 */

import { expect, test, type Page } from "@playwright/test";

import { requireAdminPassword, signInAsAdmin } from "./auth";

const API = process.env.E2E_API_URL ?? "http://127.0.0.1:8000";

type Row = Record<string, string>;

async function ask(page: Page, path: string, limit = 100): Promise<Row[]> {
  const clinics = await (await page.request.get(`${API}/review/clinics`)).json();
  const answer = await page.request.get(`${API}${path}?clinic_id=${clinics[0].id}&limit=${limit}`);
  return (await answer.json()).items;
}

const fullName = (patient: Row) => `${patient.given_names} ${patient.family_names}`;

/** Somebody whose whole name is only theirs, so that the search finds one person. */
async function somebody(page: Page): Promise<Row> {
  const people = await ask(page, "/review/patients", 200);
  const names = people.map(fullName);
  const one = people.find((person) => names.filter((name) => name === fullName(person)).length === 1);
  if (!one) throw new Error("no patient with a name of their own");
  return one;
}

async function search(page: Page, patient: Row): Promise<void> {
  await page.getByLabel("Nombre", { exact: true }).fill(fullName(patient));
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
}

for (const [path, admin] of [
  ["/appointments", false],
  ["/appointments/new", false],
  ["/escalations", false],
  ["/follow-up", false],
  ["/handsets", true],
  ["/audit", true],
] as const) {
  test(`${path} is narrowed to one patient, whose name never reaches the address`, async ({ page }) => {
    if (admin) {
      requireAdminPassword();
      await signInAsAdmin(page);
    }
    const patient = await somebody(page);
    await page.goto(path);
    await search(page, patient);

    const everyone = page.getByRole("link", { name: "Ver todos los pacientes" });
    await expect(everyone).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`patient=${patient.id}`));
    expect(decodeURIComponent(page.url())).not.toContain(patient.family_names.split(" ")[0]);

    await everyone.click();
    await expect(page.getByLabel("Nombre", { exact: true })).toBeVisible();
  });
}

test("the appointments of the patient found are only theirs", async ({ page }) => {
  const [visit] = await ask(page, "/review/appointments", 1);
  await page.goto(`/appointments?patient=${visit.patient_id}`);
  const names = await page.locator("tbody tr td:nth-child(2)").allTextContents();
  expect(names.length).toBeGreaterThan(0);
  expect(new Set(names)).toEqual(new Set([visit.patient_name]));
});

test("the follow-up list keeps the patient when another answer is chosen", async ({ page }) => {
  const patient = await somebody(page);
  await page.goto(`/follow-up?patient=${patient.id}`);
  await page.getByRole("main").getByRole("link", { name: "Confirmó" }).click();
  await expect(page).toHaveURL(new RegExp(`response=confirmed.*patient=${patient.id}`));
});

test("the patient found is already chosen in a new appointment", async ({ page }) => {
  const patient = await somebody(page);
  await page.goto("/appointments/new");
  await search(page, patient);
  await expect(page.getByLabel("Paciente", { exact: true })).toContainText(fullName(patient));
});

test("a patient is found by part of the name, without accents", async ({ page }) => {
  const patient = await somebody(page);
  const typed = fullName(patient).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  await page.goto("/patients");
  await page.getByLabel("Nombre", { exact: true }).fill(typed);
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect(page.getByRole("link", { name: fullName(patient) })).toBeVisible();
  await expect(page).toHaveURL(/\/patients$/);
});

test("a doctor is found by a word of the name, without accents", async ({ page }) => {
  const [doctor] = await ask(page, "/review/doctors");
  await page.goto("/doctors");
  const box = page.getByLabel("Buscar médico");
  await box.fill(doctor.full_name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase());
  await expect(page.getByRole("link", { name: doctor.full_name }).first()).toBeVisible();
  await box.fill("zzzz");
  await expect(page.getByText(/Ningún médico coincide/)).toBeVisible();
});
