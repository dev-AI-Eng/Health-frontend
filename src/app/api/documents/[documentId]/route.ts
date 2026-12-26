import { download } from "@/lib/download";

/** The original page of a scanned document. The API records every time it is opened. */
export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ documentId: string }> }): Promise<Response> {
  const { documentId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(documentId)) return new Response("Documento no válido.", { status: 400 });
  return download(`/documents/${documentId}/content`, {});
}
