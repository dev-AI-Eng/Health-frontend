import { API_BASE } from "@/lib/api";
import { currentClinic } from "@/lib/clinic";

/**
 * Downloads a finished data export.
 *
 * The API separates minting a one-time link (POST .../link) from spending it
 * (GET .../download?token=). For the dashboard's own download button that is one
 * user action, so this route does both server-side: it mints a fresh link and
 * immediately streams the file. A stream that fails part-way is just clicked
 * again — the next click mints another link, exactly as the API intends.
 *
 * The clinic comes from the session, never the query string. The API checks the
 * caller owns the export and audit-logs the download; nothing is logged here,
 * so one record, not two, decides one thing.
 */
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: Request): Promise<Response> {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!UUID.test(id)) {
    return new Response("Descarga no válida.", { status: 400 });
  }

  const clinic = await currentClinic();
  const cookie = request.headers.get("cookie") ?? "";

  // Mint the one-time link.
  const linkUrl = new URL(`/review/exports/${id}/link`, API_BASE);
  linkUrl.searchParams.set("clinic_id", clinic.id);
  let token: string;
  try {
    const minted = await fetch(linkUrl, {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
      headers: { Cookie: cookie, Accept: "application/json" },
    });
    if (!minted.ok) {
      const detail = await minted
        .json()
        .then((body: { detail?: string }) => body.detail)
        .catch(() => undefined);
      return new Response(detail ?? "No se pudo preparar la descarga.", {
        status: minted.status >= 400 ? minted.status : 502,
      });
    }
    token = ((await minted.json()) as { token: string }).token;
  } catch {
    return new Response("El sistema no respondió. Intente de nuevo en unos minutos.", {
      status: 503,
    });
  }

  // Spend it.
  const fileUrl = new URL(`/review/exports/${id}/download`, API_BASE);
  fileUrl.searchParams.set("clinic_id", clinic.id);
  fileUrl.searchParams.set("token", token);
  let file: Response;
  try {
    file = await fetch(fileUrl, {
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
      headers: { Cookie: cookie },
    });
  } catch {
    return new Response("El sistema no respondió. Intente de nuevo en unos minutos.", {
      status: 503,
    });
  }
  if (!file.ok || file.body === null) {
    return new Response("No se pudo descargar el archivo. Intente de nuevo.", {
      status: file.status >= 400 ? file.status : 502,
    });
  }

  return new Response(file.body, {
    headers: {
      "Content-Type": file.headers.get("content-type") ?? "application/octet-stream",
      "Content-Disposition": file.headers.get("content-disposition") ?? "attachment",
      "Cache-Control": "no-store",
    },
  });
}
