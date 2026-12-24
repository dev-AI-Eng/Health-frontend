/**
 * Starts the dashboard behind TLS, for a server where it and the proxy are two containers.
 *
 * Next's own server speaks plain HTTP, so it listens on this container's loopback, where
 * nobody else is, and what arrives on the network comes in through a TLS listener that
 * passes the bytes on. The proxy in front (deploy/Caddyfile, in the API's repository) sets
 * the headers that say who the visitor is.
 *
 *   TLS_CERT, TLS_KEY   the files; both are required
 *   PORT                where to listen, 3000 by default
 */
import { readFileSync } from "node:fs";
import net from "node:net";
import tls from "node:tls";

const port = Number(process.env.PORT ?? 3000);
const inside = port + 1;
const { TLS_CERT, TLS_KEY } = process.env;
if (!TLS_CERT || !TLS_KEY) {
  console.error("TLS_CERT and TLS_KEY are required.");
  process.exit(1);
}

tls
  .createServer(
    {
      cert: readFileSync(TLS_CERT),
      key: readFileSync(TLS_KEY),
      minVersion: "TLSv1.3",
      allowHalfOpen: true,
    },
    (visitor) => {
      const next = net.connect({ port: inside, host: "127.0.0.1", allowHalfOpen: true });
      // Either side going away ends the other: a closed tab must not leave a stream open.
      visitor.on("error", () => next.destroy()).on("close", () => next.destroy());
      next.on("error", () => visitor.destroy()).on("close", () => visitor.destroy());
      visitor.pipe(next).pipe(visitor);
    },
  )
  // A connection that is not TLS, or that gives up half way. Not an error of this server.
  .on("tlsClientError", () => {})
  .listen(port, "0.0.0.0");

process.env.HOSTNAME = "127.0.0.1";
process.env.PORT = String(inside);
await import("./server.js");
