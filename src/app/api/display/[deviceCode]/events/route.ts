import { NextRequest } from "next/server";
import { eventBroadcaster, BroadcastQueueEvent } from "@/infrastructure/sse/event-broadcaster";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ deviceCode: string }> }
) {
  const { deviceCode } = await params;
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      // 1. Kirim handshake event (hanya verifikasi koneksi, tidak membunyikan audio)
      const handshake = `event: connected\ndata: ${JSON.stringify({
        deviceCode,
        timestamp: new Date().toISOString(),
        message: "SSE Connected to Queue SIMRS Engine",
      })}\n\n`;
      controller.enqueue(encoder.encode(handshake));

      // CATATAN: Jangan me-replay recent events lama di sini karena akan menyebabkan
      // audio pemanggilan berputar looping setiap kali browser atau TV reconnect SSE.
      // Sinkronisasi data visual sudah ditangani oleh GET /api/display/[deviceCode]/state.

      // 2. Listener untuk event live baru (hanya aksi pemanggilan aktual yang memicu suara)
      const unsubscribe = eventBroadcaster.subscribe((event: BroadcastQueueEvent) => {
        try {
          const payload = `event: queue\ndata: ${JSON.stringify(event)}\n\n`;
          controller.enqueue(encoder.encode(payload));
        } catch (err) {
          console.error(`[SSE_ERROR] Failed sending event to ${deviceCode}:`, err);
        }
      });

      // 4. Heartbeat interval untuk mencegah koneksi ditutup proxy/Smart TV
      const heartbeatInterval = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": ping\n\n"));
        } catch {
          clearInterval(heartbeatInterval);
        }
      }, 15000);

      // 5. Cleanup saat client memutuskan koneksi
      req.signal.addEventListener("abort", () => {
        unsubscribe();
        clearInterval(heartbeatInterval);
        try {
          controller.close();
        } catch {
          // Stream already closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no", // Nginx proxy unbuffered
    },
  });
}

