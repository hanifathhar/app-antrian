import { simrsQueueRepo } from "@/infrastructure/repositories/simrs-queue-repository";
import { queueEventRepo } from "@/infrastructure/repositories/queue-event-repository";
import { adminService } from "@/core/services/admin-service";
import { env } from "@/lib/env";
import { formatQueueCode, formatCounterLabel } from "@/lib/format-queue";
import {
  TVDisplayClient,
  TVDisplayInitialData,
} from "@/components/display/tv-display-client";

export const dynamic = "force-dynamic";

/**
 * Server Component untuk Layar Display Smart TV.
 * Mengambil data awal secara langsung dari database (SSR) agar browser Smart TV (LG webOS, Tizen, dll)
 * langsung menerima HTML lengkap berisi data institusi, video lokal unggahan, dan antrian aktif,
 * tanpa bergantung pada delay eksekusi client-side JavaScript.
 */
export default async function TVDisplayPage({
  params,
}: {
  params: Promise<{ deviceCode: string }>;
}) {
  const { deviceCode } = await params;

  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const today = `${year}-${month}-${day}`;

  // 1. Ambil antrian aktif hari ini dari loket dan tipe mana pun (termasuk CS)
  let activeQueue = null;
  try {
    const activeRaw = await simrsQueueRepo.getActiveQueue(today, "ALL", "ALL");
    if (activeRaw) {
      let callCount = 1;
      let lastCalledAt = now.toISOString();
      try {
        const metrics = await queueEventRepo.getCallMetrics(activeRaw.kd);
        callCount = metrics.callCount;
        if (metrics.lastCalledAt) lastCalledAt = metrics.lastCalledAt;
      } catch {
        // Fallback
      }

      const displayNo = formatQueueCode(activeRaw.noantrian, activeRaw.type);

      activeQueue = {
        noantrian: displayNo,
        loket: "Loket",
        isPulsing: false,
        callCount,
        lastCalledAt,
        callKey: `call_${activeRaw.kd}_${callCount}`,
      };
    }
  } catch (err) {
    console.error("[SSR_ACTIVE_QUEUE_ERROR]", err);
  }

  // 2. Ambil antrian berikutnya hari ini (5 antrian teratas dari semua tipe antrian)
  let upcomingQueues: { noantrian: string; loket: string; type: string }[] = [];
  try {
    const waitingList = await simrsQueueRepo.getWaitingQueues(today, "ALL");
    upcomingQueues = waitingList.slice(0, 5).map((q) => {
      const displayNo = formatQueueCode(q.noantrian, q.type);

      return {
        noantrian: displayNo,
        loket: "Loket",
        type: q.type,
      };
    });
  } catch (err) {
    console.error("[SSR_WAITING_QUEUES_ERROR]", err);
  }

  // 3. Ambil pengaturan dinamis aplikasi
  let appSettings: Record<string, string> = {};
  try {
    appSettings = await adminService.getSettings();
  } catch (err) {
    console.error("[SSR_SETTINGS_ERROR]", err);
  }

  const initialData: TVDisplayInitialData = {
    deviceCode,
    hospitalName: appSettings.hospitalName || env.DEFAULT_HOSPITAL_NAME,
    hospitalSubtitle:
      appSettings.hospitalSubtitle || env.DEFAULT_HOSPITAL_SUBTITLE,
    videoId: appSettings.videoId || env.DEFAULT_VIDEO_ID,
    videoUrl: appSettings.videoUrl || "",
    videoType: appSettings.videoType || "UPLOAD",
    runningText:
      appSettings.runningText ||
      "Selamat datang di UPT RSUD Pintu Padang | Silakan tunggu nomor antrian Anda dipanggil.",
    activeQueue,
    upcomingQueues,
  };

  return <TVDisplayClient deviceCode={deviceCode} initialData={initialData} />;
}
