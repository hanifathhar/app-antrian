import { NextRequest } from "next/server";
import { simrsQueueRepo } from "@/infrastructure/repositories/simrs-queue-repository";
import { queueEventRepo } from "@/infrastructure/repositories/queue-event-repository";
import { successResponse, errorResponse } from "@/lib/api-response";
import { adminService } from "@/core/services/admin-service";
import { env } from "@/lib/env";
import { formatQueueCode, formatCounterLabel } from "@/lib/format-queue";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ deviceCode: string }> }
) {
  const requestId = req.headers.get("x-request-id") || crypto.randomUUID();

  try {
    const { deviceCode } = await params;
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || "ALL";

    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const today = `${year}-${month}-${day}`;

    // 1. Ambil antrian aktif (jika ada yang sedang dipanggil)
    // Ambil antrian aktif terbaru dari loket atau tipe mana pun (termasuk Loket dan CS)
    const activeRaw = await simrsQueueRepo.getActiveQueue(today, "ALL", type);

    let callCount = 1;
    let lastCalledAt = now.toISOString();
    if (activeRaw) {
      try {
        const metrics = await queueEventRepo.getCallMetrics(activeRaw.kd);
        callCount = metrics.callCount;
        if (metrics.lastCalledAt) {
          lastCalledAt = metrics.lastCalledAt;
        }
      } catch {
        // Fallback default
      }
    }

    // 2. Ambil daftar antrian berikutnya yang sedang menunggu (ambil 5 antrian teratas)
    const waitingList = await simrsQueueRepo.getWaitingQueues(today, type);
    const upcoming = waitingList.slice(0, 5).map((q) => {
      const displayNo = formatQueueCode(q.noantrian, q.type);

      return {
        noantrian: displayNo,
        loket: "Loket",
        type: q.type,
      };
    });

    // 3. Ambil pengaturan dinamis aplikasi dari database
    const appSettings = await adminService.getSettings();

    // Format activeQueue dengan label loket dan nomor antrian yang rapi
    let activeQueueFormatted = null;
    if (activeRaw) {
      const displayNo = formatQueueCode(activeRaw.noantrian, activeRaw.type);

      activeQueueFormatted = {
        kd: activeRaw.kd,
        noantrian: displayNo,
        rawNoantrian: activeRaw.noantrian,
        loket: "Loket",
        type: activeRaw.type,
        callCount,
        lastCalledAt,
        callKey: `call_${activeRaw.kd}_${callCount}`,
      };
    }

    return successResponse(
      {
        deviceCode,
        hospital: {
          name: appSettings.hospitalName || env.DEFAULT_HOSPITAL_NAME,
          subtitle: appSettings.hospitalSubtitle || env.DEFAULT_HOSPITAL_SUBTITLE,
        },
        video: {
          videoId: appSettings.videoId || env.DEFAULT_VIDEO_ID,
          videoUrl: appSettings.videoUrl || "",
          videoType: appSettings.videoType || "YOUTUBE",
        },
        runningText:
          appSettings.runningText ||
          "Selamat datang di UPT RSUD Pintu Padang | Silakan tunggu nomor antrian Anda dipanggil petugas.",
        activeQueue: activeQueueFormatted,
        upcomingQueues: upcoming,
        serverTime: now.toISOString(),
      },
      200,
      requestId
    );
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

