/**
 * The client's points of 29 December that Milestone 1 builds, driven in a real browser:
 * the doctor's page (20 to 22), "Enviar mensaje" (24 and 25), and the import's errors (12a).
 * The search (13 to 15) and who cancelled (16) are in panel.spec.ts.
 */

import { expect, test } from "@playwright/test";

import { ask } from "./auth";

/** A date in Bogotá, `days` from today, as the date inputs write it. */
function bogotaDate(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toLocaleDateString("en-CA", { timeZone: "America/Bogota" });
}

test.describe("20 to 22: a doctor's page", () => {
  test("an administrator adds an exception, and is told what it does to that day", async ({ page }) => {
    const [doctor] = (await ask(page.request, "/review/doctors", { limit: 1 })).items;
    // Far ahead, and different on each run, so neither another test's times nor a rerun meet it.
    const day = bogotaDate(150 + (Math.floor(Date.now() / 1000) % 200));
    await page.goto(`/doctors/${doctor.id}`);

    await page.getByRole("button", { name: "Agregar excepción" }).click();
    const form = page.getByRole("dialog");
    await form.getByLabel("Fecha").fill(day);
    await form.getByRole("button", { name: "Agregar excepción" }).click();

    // With appointments that day it says how many; with none, that the free times already count it.
    await expect(
      page.getByText(/Excepción agregada\. (Citas que ya tiene ese día: \d+|Los horarios disponibles ya la tienen en cuenta)/).first(),
    ).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByRole("listitem").filter({ hasText: day })).toContainText("No disponible");
  });

  test("an exception with an end before its start is refused, in Spanish", async ({ page }) => {
    const [doctor] = (await ask(page.request, "/review/doctors", { limit: 1 })).items;
    await page.goto(`/doctors/${doctor.id}`);
    await page.getByRole("button", { name: "Agregar excepción" }).click();
    const form = page.getByRole("dialog");
    await form.getByLabel("Fecha").fill(bogotaDate(90));
    await form.getByLabel("Desde la hora").fill("11:00");
    await form.getByLabel("Hasta la hora").fill("10:00");
    await form.getByRole("button", { name: "Agregar excepción" }).click();
    await expect(page.getByText(/que el fin sea después del inicio/).first()).toBeVisible({ timeout: 20_000 });
  });

  test("free times are grouped by day, and Agendar opens the booking already filled in", async ({ page }) => {
    const doctors = (await ask(page.request, "/review/doctors", { limit: 100 })).items;
    const doctor = doctors[doctors.length - 1];
    await page.goto(`/doctors/${doctor.id}`);
    await page.getByRole("button", { name: "Buscar horarios" }).click();

    const book = page.getByRole("link", { name: "Agendar", exact: true }).first();
    await expect(book).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/\d+ disponibles/).first()).toBeVisible();

    const wanted = new URL((await book.getAttribute("href")) ?? "", "http://localhost").searchParams;
    expect(wanted.get("doctor")).toBe(doctor.id);
    await book.click();
    await expect(page).toHaveURL(/\/appointments\/new\?/);
    await expect(page.getByLabel("Médico", { exact: true })).toHaveValue(doctor.id);
    await expect(page.getByLabel("Fecha", { exact: true })).toHaveValue(wanted.get("date") ?? "");
    await expect(page.getByLabel(/^Hora/)).toHaveValue(wanted.get("time") ?? "");
  });
});

test.describe("24 and 25: Enviar mensaje", () => {
  test("staff see which message would go and every reason it cannot, and cannot confirm a refused one", async ({
    page,
  }) => {
    const ahead = (
      await ask(page.request, "/review/appointments", { status: "scheduled", from: bogotaDate(1), limit: 1 })
    ).items;
    test.skip(ahead.length === 0, "no scheduled appointment ahead in this clinic");
    await page.goto(`/patients/${ahead[0].patient_id}`);

    await page.getByRole("button", { name: "Enviar mensaje" }).first().click();
    const dialog = page.getByRole("dialog", { name: "Enviar mensaje por WhatsApp" });
    await expect(dialog.getByText(/Para la cita:/)).toBeVisible();
    await expect(dialog.getByText("Revisando si se puede enviar…")).toHaveCount(0, { timeout: 20_000 });

    // The test API runs with no WhatsApp connected: the check says so, and nothing can be sent.
    const refused = dialog.getByRole("alert");
    await expect(refused).toContainText("No se puede enviar:");
    await expect(refused).toContainText("La clínica no tiene WhatsApp conectado");
    await expect(dialog.getByRole("button", { name: "Confirmar y enviar" })).toBeDisabled();
    await dialog.getByRole("button", { name: "No, volver" }).click();
    await expect(dialog).toHaveCount(0);
  });
});

test.describe("12a: an import's errors", () => {
  test("rows with errors are listed on the same page, with Corregir and an Excel download", async ({ page }) => {
    const id = String(Date.now()).slice(-9);
    await page.goto("/import");
    await page.locator('input[type="file"]').setInputFiles({
      name: "errores.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        [
          "TIPO DOC;IDENTIFICACION;NOMBRES;APELLIDOS;CELULAR",
          `CC;3${id};Fila;Correcta;300${id.slice(-7)}`,
          `CC;4${id};Fila;Errada;123`,
        ].join("\n") + "\n",
      ),
    });
    await expect(page).toHaveURL(/\/import\/[0-9a-f-]+/, { timeout: 60_000 });
    await page.getByRole("button", { name: "Revisar todas las filas" }).click();

    await expect(page.getByText("Filas con errores").first()).toBeVisible({ timeout: 60_000 });
    await expect(page.getByText(/«123» no es/).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Corregir" }).first()).toBeVisible();

    const download = page.getByRole("link", { name: "Descargar errores en Excel" });
    const file = await page.request.get((await download.getAttribute("href")) ?? "");
    expect(file.status()).toBe(200);
    expect(file.headers()["content-type"]).toContain("spreadsheetml");
  });
});
