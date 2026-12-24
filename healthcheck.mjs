/** Used by the container: the sign-in page, over the same TLS the proxy uses. */
import { readFileSync } from "node:fs";
import https from "node:https";

https
  .get(
    {
      host: "localhost",
      port: process.env.PORT ?? 3000,
      path: "/sign-in",
      ca: readFileSync(process.env.NODE_EXTRA_CA_CERTS),
      timeout: 3000,
    },
    (answer) => process.exit(answer.statusCode === 200 ? 0 : 1),
  )
  .on("timeout", () => process.exit(1))
  .on("error", () => process.exit(1));
