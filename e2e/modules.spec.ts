/**
 * The clinical modules as the administration uses them: surgery, wellness check-ins, scanned
 * documents and telemedicine. The rules are tested in the API; here it is that each can be
 * done from the screens, start to finish, and that a refusal says what to do.
 */

import { type Browser, expect, type Page, test } from "@playwright/test";

import { activate, API, ask, clinicId, signIn, type Who } from "./auth";

type Row = Record<string, string>;

const fullName = (patient: Row) => `${patient.given_names} ${patient.family_names}`;
const day = (ahead: number) => new Date(Date.now() + ahead * 86_400_000).toISOString().slice(0, 10);
/** Different on every run, so the suite can be run twice on one database. */
const run = Date.now().toString(36);

/** Patients whose whole name is only theirs, so that the search finds one person. */
async function people(page: Page): Promise<Row[]> {
  const all: Row[] = (await ask(page.request, "/review/patients", { limit: 200 })).items;
  const names = all.map(fullName);
  return all.filter((one) => names.filter((name) => name === fullName(one)).length === 1);
}

async function authorize(page: Page, patient: string, purpose: string): Promise<void> {
  const answer = await page.request.post(`${API}/review/patients/${patient}/consents`, {
    params: { clinic_id: await clinicId(page.request) },
    data: { purpose, channel: "whatsapp", evidence_kind: "written", policy_version: "v1" },
  });
  expect(answer.ok(), await answer.text()).toBe(true);
}

async function choose(page: Page, patient: Row): Promise<void> {
  await page.getByLabel("Buscar paciente").fill(fullName(patient));
  await page.getByRole("row").filter({ hasText: fullName(patient) }).getByRole("button", { name: "Elegir" }).first().click();
}

/** Open a dialog by its button, and send it. */
async function through(page: Page, open: string, send = open): Promise<void> {
  await page.getByRole("button", { name: open, exact: true }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: send, exact: true }).click();
}

/** An account for a doctor: created and linked by the administration, activated by its owner. */
async function doctorAccount(page: Page, browser: Browser, who: Who, doctor: Row): Promise<{ id: string; own: Page }> {
  const email = `${who}.${run}@clinica.example`;
  const made = await page.request.post(`${API}/review/users`, { data: { full_name: `Cuenta ${who} ${run}`, email, role: "staff" } });
  expect(made.ok(), await made.text()).toBe(true);
  const { user, activation_token } = await made.json();
  await page.goto("/users");
  const row = page.getByRole("row").filter({ hasText: email });
  await row.getByRole("button", { name: "Vincular médico" }).click();
  await page.getByRole("dialog").getByLabel("Médico").selectOption(doctor.id);
  await page.getByRole("dialog").getByRole("button", { name: "Guardar" }).click();
  await expect(row).toContainText(`Médico: ${doctor.full_name}`);

  const own = await (await browser.newContext({ storageState: { cookies: [], origins: [] } })).newPage();
  await activate(own, new URL(`/activate#${activation_token}`, page.url()).href, who, email);
  await signIn(own, who);
  return { id: user.id, own };
}

test("a surgery goes from the request to the confirmation, and not before both doctors approve", async ({ page, browser }) => {
  // Two people activate an account and sign in, and a code is good for one use.
  test.setTimeout(300_000);
  const doctors: Row[] = (await ask(page.request, "/review/doctors", { limit: 100 })).items.filter((d: Row) => d.active);
  const team: Row[] = await ask(page.request, "/surgical/anesthesiologists");
  await page.goto("/surgical");

  const room = `Quirófano ${run}`;
  await page.getByRole("button", { name: "Agregar quirófano" }).click();
  await page.getByLabel("Nombre del quirófano").fill(room);
  await page.getByRole("dialog").getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: room })).toBeVisible();

  const rostered = new Set(team.filter((one) => one.active).map((one) => one.doctor_id));
  const linked = new Set((await ask(page.request, "/review/users")).map((one: Row) => one.doctor_id));
  const [anesthesiologist, surgeon] = doctors.filter((doctor) => !rostered.has(doctor.id) && !linked.has(doctor.id));
  await page.getByRole("button", { name: "Agregar al equipo" }).click();
  await page.getByLabel("Médico", { exact: true }).selectOption(anesthesiologist.id);
  await page.getByRole("dialog").getByRole("button", { name: "Agregar al equipo" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: anesthesiologist.full_name })).toBeVisible();

  const [patient] = await people(page);
  await page.getByRole("link", { name: "Solicitar cirugía" }).click();
  await choose(page, patient);
  await page.getByLabel("Cirujano").selectOption(surgeon.id);
  await page.getByLabel("Especialidad").fill("Ortopedia");
  await page.getByLabel("Insumos y equipos").fill("Bisturí\n\n Gasas ");
  await page.getByRole("button", { name: "Solicitar cirugía" }).click();
  await expect(page).toHaveURL(/\/surgical\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name: fullName(patient) })).toBeVisible();

  const schedule = async (time: string) => {
    await page.getByRole("button", { name: "Programar", exact: true }).click();
    const form = page.getByRole("dialog");
    await form.getByLabel("Quirófano").selectOption({ label: room });
    await form.getByLabel("Fecha").fill(day(20));
    await form.getByLabel("Hora").fill(time);
    await form.getByLabel("Anestesiólogo").selectOption(anesthesiologist.id);
    await form.getByRole("button", { name: "Programar" }).click();
  };
  await schedule("22:00");
  await expect(page.getByText(/solo se puede programar una emergencia/)).toBeVisible();
  await page.keyboard.press("Escape");
  await schedule("09:00");
  await expect(page.getByRole("button", { name: "Confirmar cirugía" })).toBeVisible();

  await through(page, "Confirmar cirugía");
  await expect(page.getByText("Falta la aprobación de: cirujano, anestesiólogo.")).toBeVisible();
  await page.keyboard.press("Escape");
  // The administration cannot give them: each doctor does, from their own account.
  await expect(page.getByRole("button", { name: "Aprobar" })).toHaveCount(0);
  const surgery = page.url();
  for (const [who, doctor] of [["surgeon", surgeon], ["anesthesiologist", anesthesiologist]] as const) {
    const { id, own } = await doctorAccount(page, browser, who, doctor);
    await own.getByRole("navigation").first().getByRole("link", { name: "Mis aprobaciones" }).click();
    const waiting = own.getByRole("listitem").filter({ hasText: room });
    await expect(waiting).toContainText(fullName(patient));
    await waiting.getByRole("button", { name: "Aprobar" }).click();
    await own.getByRole("dialog").getByRole("button", { name: "Aprobar" }).click();
    await expect(waiting).toHaveCount(0);
    await own.context().close();
    await page.request.post(`${API}/review/users/${id}/disable`);
  }
  await page.goto(surgery);
  await expect(page.getByText(/· Pendiente$/)).toHaveCount(0);
  await through(page, "Confirmar cirugía");
  await expect(page.getByText("La lista de insumos no está completa.")).toBeVisible();
  await page.keyboard.press("Escape");
  for (const item of ["Bisturí", "Gasas"]) {
    await page.getByRole("button", { name: item }).click();
    await expect(page.getByRole("button", { name: item })).toHaveAttribute("aria-pressed", "true");
  }
  await through(page, "Confirmar cirugía");
  await expect(page.getByRole("button", { name: "Marcar como realizada" })).toBeVisible();
  await through(page, "Marcar como realizada");
  await expect(page.getByText("Esa cirugía todavía no ha empezado.")).toBeVisible();
  await page.keyboard.press("Escape");

  await through(page, "Cancelar cirugía");
  await expect(page.getByRole("button", { name: "Cancelar cirugía" })).toHaveCount(0);
  await expect(page.getByText("Cancelada", { exact: true })).toBeVisible();
});

test("a check-in needs the patient's authorization, and can be cancelled", async ({ page }) => {
  const taken = new Set((await ask(page.request, "/wellness/checkins")).map((one: Row) => one.patient_name));
  const consents: Row[] = (await ask(page.request, "/review/consents", { limit: 200 })).items;
  const agreed = new Set(consents.filter((one) => one.purpose === "wellness_checkins").map((one) => one.patient_id));
  const patient = (await people(page)).find((one) => !taken.has(fullName(one)) && !agreed.has(one.id));
  if (!patient) throw new Error("every patient has a check-in already");
  await page.goto("/wellness");
  await choose(page, patient);
  await page.getByLabel("Fecha").fill(day(10));
  await page.getByLabel("Hora").fill("10:00");
  await page.getByRole("button", { name: "Programar" }).click();
  await expect(page.getByText(/no tiene una autorización vigente para chequeos/)).toBeVisible();

  await authorize(page, patient.id, "wellness_checkins");
  await page.getByRole("button", { name: "Programar" }).click();
  const row = page.getByRole("row").filter({ hasText: fullName(patient) });
  await expect(row).toContainText("Programado");
  await row.getByRole("button", { name: "Cancelar" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Cancelar este chequeo" }).click();
  await expect(row).toContainText("Cancelado");
});

test("a scan is uploaded, seen, described, linked by a person and erased", async ({ page }) => {
  const patient = (await people(page))[1];
  await page.goto("/documents");
  const name = `historia ñ ${run}.png`;
  const upload = async (buffer: Buffer) => {
    await page.getByLabel("Archivo").setInputFiles({ name, mimeType: "image/png", buffer });
    await page.getByLabel(/El paciente autorizó/).check();
    await page.getByRole("button", { name: "Subir" }).click();
  };
  await upload(Buffer.from("<html>not a picture</html>"));
  await expect(page.getByText(/debe ser una imagen/)).toBeVisible();
  await upload(await page.screenshot());
  await expect(page).toHaveURL(/\/documents\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name })).toBeVisible();
  // The picture is the one stored: decrypted, and passed on for whoever is signed in.
  await expect
    .poll(() => page.getByRole("img", { name }).evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(100);

  await page.getByLabel("Fecha del documento").fill("2019-03-04");
  await page.getByLabel("Tipo de documento").fill("Historia clínica");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Datos del documento guardados.")).toBeVisible();

  await choose(page, patient);
  await page.getByRole("button", { name: "Confirmar que es de este paciente" }).click();
  await expect(page.getByText(/datos sensibles. Regístrela en su ficha|Documento vinculado/)).toBeVisible();
  await authorize(page, patient.id, "sensitive_data");
  if (await page.getByRole("button", { name: "Confirmar que es de este paciente" }).isVisible()) {
    await page.getByRole("button", { name: "Confirmar que es de este paciente" }).click();
  }
  await expect(page.getByRole("link", { name: fullName(patient) })).toBeVisible();

  await through(page, "Eliminar", "Eliminar documento");
  await expect(page).toHaveURL(/\/documents$/);
  await expect(page.getByText(name)).toHaveCount(0);
});

test("a confirmed appointment gets its links, which open only at their hour", async ({ page, browser }) => {
  const having = new Set((await ask(page.request, "/telemedicine/sessions")).map((one: Row) => one.appointment_id));
  const visits: Row[] = (await ask(page.request, "/review/appointments", { status: "scheduled", date_from: day(1), limit: 30 })).items;
  const visit = visits.find((one) => !having.has(one.id));
  if (!visit) throw new Error("no appointment without a session");
  const confirmed = await page.request.post(`${API}/review/appointments/${visit.id}/confirm`, {
    params: { clinic_id: await clinicId(page.request) },
  });
  expect(confirmed.ok(), await confirmed.text()).toBe(true);
  await authorize(page, visit.patient_id, "telemedicine");
  await page.goto("/telemedicine");
  await page
    .getByRole("listitem")
    .filter({ hasText: visit.patient_name })
    .filter({ hasText: visit.doctor_name })
    .getByRole("button", { name: "Crear sesión" })
    .first()
    .click();
  await page.getByRole("dialog").getByRole("button", { name: "Crear sesión" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText(/no hay un proveedor de video conectado/)).toBeVisible();

  const sessions: Row[] = await ask(page.request, "/telemedicine/sessions");
  const made = sessions.find((one) => !having.has(one.appointment_id));
  if (!made) throw new Error("no session was made");
  const row = page.getByRole("row").filter({ hasText: visit.patient_name }).first();
  await expect(row.getByRole("button", { name: "Copiar enlace del paciente" })).toBeVisible();

  // The patient: no account, no session, their own browser.
  const theirs = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const phone = await theirs.newPage();
  await phone.goto(new URL(made.patient_link).pathname);
  await expect(phone.getByRole("heading", { name: "Su consulta por video" })).toBeVisible();
  // Opening the link, as a preview does, records nothing.
  const after: Row = await ask(page.request, `/telemedicine/sessions/${made.id}`);
  expect(after.patient_joined_at).toBeNull();
  await phone.getByRole("button", { name: "Entrar a la consulta" }).click();
  await expect(phone.getByText("El enlace no está activo en este momento.")).toBeVisible();
  await theirs.close();

  await row.getByRole("button", { name: "Cerrar la sesión" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Cerrar la sesión" }).click();
  await expect(row).toContainText("Completada");
});

test("in English, the answer to an action and to a refusal are in English", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "dashboard_locale", value: "en", url: baseURL ?? "" }]);
  await page.goto("/surgical");
  for (const answer of ["Room saved.", "There is already a room with that name."]) {
    await page.getByRole("button", { name: "Add room" }).click();
    await page.getByLabel("Room name").fill(`Room ${run}`);
    await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
    await expect(page.getByText(answer)).toBeVisible();
  }
});

test.describe("a member of staff", () => {
  test.use({ storageState: "e2e/.auth/staff-session.json" });
  for (const path of ["/surgical", "/surgical/new", "/wellness", "/telemedicine", "/documents"]) {
    test(`is told that ${path} belongs to the administration`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByText(/solo para la administración|solo la administración/i)).toBeVisible();
    });
  }
});
