import { AUDIT_FILTERS } from "@/lib/constants";
import { download, pick } from "@/lib/download";

/** The audit log as CSV or Excel, with the filters of the screen. */
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  return download(
    "/review/audit-log/export",
    pick(new URL(request.url).searchParams, ["format", ...AUDIT_FILTERS]),
  );
}
