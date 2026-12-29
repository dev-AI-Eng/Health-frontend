import { download } from "@/lib/download";

/** An import's rows with errors, as an Excel file the clinic corrects. The API records it. */
export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ sessionId: string }> }): Promise<Response> {
  const { sessionId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(sessionId)) return new Response("Importación no válida.", { status: 400 });
  return download(`/onboarding/uploads/${sessionId}/errors.xlsx`, {});
}
