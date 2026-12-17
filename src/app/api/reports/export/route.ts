import { API_BASE } from "@/lib/api";
import { currentClinic } from "@/lib/clinic";

/**
 * Passes a report download through to the browser.
 *
 * The browser cannot reach the API itself (loopback `Host`, no CORS), and a
 * file cannot come back through a Server Component, so this route fetches it
 * and streams the bytes on. The API audit-logs the download; nothing is logged
 * here, because a second record would be a second place deciding one thing.
 *
 * The clinic comes from the session, never from the query string, and only the
 * named filters are forwarded: a browser cannot add a parameter the API would
 * otherwise accept.
 */
export const dynamic = "force-dynamic";

const UPSTREAM: Record<string, { path: string; formats: string[] }> = {
  summary: { path: "/review/reports/summary/export", formats: ["xlsx", "pdf"] },
  appointments: { path: "/review/reports/appointments/export", formats: ["xlsx", "csv"] },
};

const FORWARDED = ["start_date", "end_date", "specialty", "doctor_id", "location_id", "figure"];

export async function GET(request: Request): Promise<Response> {
  const query = new URL(request.url).searchParams;
  const target = UPSTREAM[query.get("kind") ?? ""];
  const format = query.get("format") ?? "";
  if (!target || !target.formats.includes(format)) {
    return new Response("Descarga no válida.", { status: 400 });
  }

  const clinic = await currentClinic();
  const upstream = new URL(target.path, API_BASE);
  upstream.searchParams.set("clinic_id", clinic.id);
  upstream.searchParams.set("format", format);
  for (const name of FORWARDED) {
    const value = query.get(name);
    if (value) upstream.searchParams.set(name, value);
  }

  let response: Response;
  try {
    response = await fetch(upstream, {
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
      // The role travels in the cookie, as on every other call.
      headers: { Cookie: request.headers.get("cookie") ?? "" },
    });
  } catch {
    return new Response("El sistema no respondió. Intente de nuevo en unos minutos.", {
      status: 503,
    });
  }
  if (!response.ok || response.body === null) {
    return new Response("No se pudo generar el archivo. Intente de nuevo.", {
      status: response.status >= 400 ? response.status : 502,
    });
  }

  return new Response(response.body, {
    headers: {
      "Content-Type": response.headers.get("content-type") ?? "application/octet-stream",
      "Content-Disposition": response.headers.get("content-disposition") ?? "attachment",
      "Cache-Control": "no-store",
    },
  });
}
