/**
 * Runs before every other test: signs in both accounts, creating them the first time.
 *
 * The first time needs the link that `python main.py` prints on a new database:
 *
 *     E2E_LINK="http://localhost:3000/activate#..." npm run e2e
 */

import { randomBytes } from "node:crypto";

import { expect, test as setup, type Page } from "@playwright/test";

import { code, readAccount, saveAccount, signIn, stateOf, type Who } from "./auth";

setup.setTimeout(180_000);

/** Finish an account from its link, as the person who received it would. */
async function activate(page: Page, link: string, who: Who, email: string): Promise<void> {
  const url = new URL(link);
  await page.goto(`${url.pathname}${url.hash}`);
  await expect(page.getByText(`Ingresará con el correo ${email}`)).toBeVisible();
  // The secret of the link does not stay in the address bar or in the history.
  expect(page.url()).not.toContain("#");
  await expect(page.getByRole("img", { name: /Código QR/ })).toBeVisible();

  const password = randomBytes(15).toString("base64url");
  const secret = await page.locator("form code").innerText();
  saveAccount(who, { email, password, secret, used: 0 });
  await page.getByLabel("Contraseña nueva", { exact: true }).fill(password);
  await page.getByLabel("Repita la contraseña nueva").fill(password);
  await page.getByLabel("Código de 6 dígitos").fill(await code(who));
  await page.getByRole("button", { name: "Activar la cuenta" }).click();
  await expect(page).toHaveURL(/\/sign-in/, { timeout: 20_000 });
}

setup("the administrator has an account and signs in", async ({ page }) => {
  const link = process.env.E2E_LINK;
  if (link) await activate(page, link, "admin", "admin@clinica.example");
  expect(readAccount("admin"), "set E2E_LINK to the link python main.py prints; see e2e/setup.ts").not.toBeNull();
  await signIn(page, "admin");
  await page.context().storageState({ path: stateOf("admin") });
});

setup("the administrator creates an account for a member of staff", async ({ browser }) => {
  if (process.env.E2E_LINK) {
    const admin = await browser.newPage({ storageState: stateOf("admin") });
    await admin.goto("/users");
    await admin.getByRole("button", { name: "Crear cuenta" }).click();
    const form = admin.getByRole("dialog");
    await form.getByLabel("Nombre completo").fill("Recepción Prueba");
    await form.getByLabel("Correo").fill("recepcion@clinica.example");
    await form.getByRole("button", { name: "Crear cuenta" }).click();
    const shown = admin.getByRole("dialog", { name: /Enlace para Recepción Prueba/ });
    const link = await shown.locator("code").innerText();
    await admin.keyboard.press("Escape");
    await expect(admin.getByRole("row", { name: /Recepción Prueba/ })).toContainText("Sin activar");

    const staff = await browser.newPage();
    await activate(staff, link, "staff", "recepcion@clinica.example");
    await admin.close();
    await staff.close();
  }
  const page = await browser.newPage();
  await signIn(page, "staff");
  await page.context().storageState({ path: stateOf("staff") });
});
