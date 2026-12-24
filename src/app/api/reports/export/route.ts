import { download, pick } from "@/lib/download";

/** A report as a file. The browser cannot reach the API itself, so it comes through here. */
export const dynamic = "force-dynamic";

const UPSTREAM: Record<string, { path: string; formats: string[] }> = {
  summary: { path: "/review/reports/summary/export", formats: ["xlsx", "pdf"] },
  appointments: { path: "/review/reports/appointments/export", formats: ["xlsx", "csv"] },
};

export async function GET(request: Request): Promise<Response> {
  const query = new URL(request.url).searchParams;
  const target = UPSTREAM[query.get("kind") ?? ""];
  if (!target?.formats.includes(query.get("format") ?? "")) {
    return new Response("Descarga no válida.", { status: 400 });
  }
  return download(
    target.path,
    pick(query, ["format", "start_date", "end_date", "specialty", "doctor_id", "location_id", "figure"]),
  );
}
