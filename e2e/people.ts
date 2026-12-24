/** Finding people for the browser tests: read from the API, never guessed. */

import { type Page } from "@playwright/test";

const API = process.env.E2E_API_URL ?? "http://127.0.0.1:8000";

export type Row = Record<string, string>;

export async function ask(page: Page, path: string, params: Record<string, string> = {}): Promise<Row[]> {
  const clinics = await (await page.request.get(`${API}/review/clinics`)).json();
  const query = new URLSearchParams({ clinic_id: clinics[0].id, ...params });
  const body = await (await page.request.get(`${API}${path}?${query}`)).json();
  return Array.isArray(body) ? body : body.items;
}

export const fullName = (patient: Row) => `${patient.given_names} ${patient.family_names}`;

/** Somebody whose whole name is only theirs, so that the search finds one person. */
export async function somebody(page: Page): Promise<Row> {
  const people = await ask(page, "/review/patients", { limit: "200" });
  const names = people.map(fullName);
  const one = people.find((person) => names.filter((name) => name === fullName(person)).length === 1);
  if (!one) throw new Error("no patient with a name of their own");
  return one;
}

export async function search(page: Page, patient: Row): Promise<void> {
  await page.getByLabel("Nombre", { exact: true }).fill(fullName(patient));
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
}
