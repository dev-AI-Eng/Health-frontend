import { defineConfig } from "@playwright/test";

import { stateOf } from "./e2e/auth";

/**
 * End-to-end configuration.
 *
 * No `webServer`: both the dashboard and the Python API have to be running
 * already, and starting the API from here would hide which of the two broke.
 * One worker, because the tests write to a shared clinic and a parallel run
 * would have them cancelling each other's appointments.
 */
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  reporter: [["list"]],
  timeout: 60_000,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://127.0.0.1:3000",
    // The rehearsal of the deployment signs its own certificate.
    ignoreHTTPSErrors: process.env.E2E_BASE_URL?.includes("localhost:"),
    locale: "es-CO",
    // A failing write is the interesting case, so keep the evidence.
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "setup", testMatch: "setup.ts" },
    // An administrator, unless a test says otherwise.
    { name: "panel", dependencies: ["setup"], use: { storageState: stateOf("admin") } },
  ],
});
