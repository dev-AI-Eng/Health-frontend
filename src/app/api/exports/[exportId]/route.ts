import { download } from "@/lib/download";

/**
 * Hand over an export of complete data, once.
 *
 * A POST, so that the key travels in the body: an address stays in the browser's history and
 * in the logs of whatever stands in between, and a page opened ahead of time by the browser
 * would use the only download up.
 */
export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ exportId: string }> },
): Promise<Response> {
  const { exportId } = await params;
  const token = (await request.formData()).get("token");
  if (!/^[0-9a-f-]{36}$/.test(exportId) || typeof token !== "string") {
    return new Response("Descarga no válida.", { status: 400 });
  }
  return download(`/review/exports/${exportId}/download`, { token });
}
