/**
 * The two accounts the browser tests use, and signing in with them.
 *
 * `e2e/setup.ts` makes both, by using the panel: it finishes the demo administrator's account
 * from the link `python main.py` prints, and that administrator creates the member of staff.
 * What it chose is kept in `e2e/.auth/`, which git ignores.
 */

import { createHmac, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { expect, type APIRequestContext, type Page } from "@playwright/test";

export const API = process.env.E2E_API_URL ?? "http://127.0.0.1:8000";

const FOLDER = path.join(__dirname, ".auth");
/** The last two belong to doctors, and are made and closed by the test that needs them. */
export type Who = "admin" | "staff" | "surgeon" | "anesthesiologist";
export interface Account {
  email: string;
  password: string;
  secret: string;
  /** The last thirty-second step whose code was used: the API accepts each only once. */
  used: number;
}

export const stateOf = (who: Who) => path.join(FOLDER, `${who}-session.json`);
const fileOf = (who: Who) => path.join(FOLDER, `${who}.json`);

export function saveAccount(who: Who, account: Account): void {
  mkdirSync(FOLDER, { recursive: true });
  writeFileSync(fileOf(who), JSON.stringify(account));
}

export function readAccount(who: Who): Account | null {
  return existsSync(fileOf(who)) ? (JSON.parse(readFileSync(fileOf(who), "utf8")) as Account) : null;
}

/** What the authenticator app would show (RFC 6238), once: it waits for the next if needed. */
export async function code(who: Who): Promise<string> {
  const account = readAccount(who);
  if (!account) throw new Error(`no ${who} account: run the setup first`);
  while (Math.floor(Date.now() / 30_000) <= account.used) await new Promise((done) => setTimeout(done, 500));
  const step = Math.floor(Date.now() / 30_000);
  saveAccount(who, { ...account, used: step });

  let bits = "";
  for (const letter of account.secret) bits += "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(letter).toString(2).padStart(5, "0");
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const digest = createHmac("sha1", key).update(counter).digest();
  const at = (digest.at(-1) ?? 0) & 15;
  return String((digest.readUInt32BE(at) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

/** Finish an account from its link, as the person who received it would. */
export async function activate(page: Page, link: string, who: Who, email: string): Promise<void> {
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

export async function signIn(page: Page, who: Who): Promise<void> {
  const account = readAccount(who);
  if (!account) throw new Error(`no ${who} account: run the setup first`);
  await page.goto("/sign-in");
  await page.getByLabel("Correo").fill(account.email);
  await page.getByLabel("Contraseña").fill(account.password);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByLabel("Código de 6 dígitos").fill(await code(who));
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page).toHaveURL(/\/overview/, { timeout: 20_000 });
}

/** The clinic of whoever is signed in. */
export async function clinicId(request: APIRequestContext): Promise<string> {
  return (await (await request.get(`${API}/auth/session`)).json()).clinic.id;
}

/** One of the API's own answers, to check what a screen says against what was stored. */
export async function ask(request: APIRequestContext, path: string, params: Record<string, string | number> = {}) {
  const answer = await request.get(`${API}${path}`, { params: { clinic_id: await clinicId(request), ...params } });
  expect(answer.ok(), `${path} answered ${answer.status()}`).toBe(true);
  return answer.json();
}
