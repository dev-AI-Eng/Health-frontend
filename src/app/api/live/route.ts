import { ApiError, send } from "@/lib/api";
import { currentSession } from "@/lib/session";

/**
 * Pipes the clinic's change stream to the browser, which cannot reach the API itself.
 *
 * The clinic comes from the session, never from the address. Nothing is buffered: a notice
 * reaches the browser as soon as the API sends it.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  try {
    const session = await currentSession();
    if (!session) return new Response(null, { status: 401 });
    const upstream = await send("/review/live", {
      clinicId: session.clinic.id,
      // Tied to the browser's connection: when the tab closes, the API drops the listener.
      signal: request.signal,
    });
    return new Response(upstream.body, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        // For the reverse proxy in front of this server: buffering would hold every notice.
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    // The browser backs off and tries again, and refreshes on a timer in the meantime.
    return new Response(null, { status: 503 });
  }
}
