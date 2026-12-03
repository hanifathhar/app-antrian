import { simrsQueueRepo } from "@/infrastructure/repositories/simrs-queue-repository";
import { queueEventRepo } from "@/infrastructure/repositories/queue-event-repository";
import { eventBroadcaster } from "@/infrastructure/sse/event-broadcaster";
import {
  ActiveQueueItem,
  QueueSummary,
  WaitingQueueItem,
} from "@/core/entities/queue";
import {
  QueueNotFoundError,
  InvalidStatusTransitionError,
} from "@/core/errors";
import { CallEventType } from "@prisma/client";
import { formatQueueCode, formatCounterLabel } from "@/lib/format-queue";

export class QueueService {
  /**
   * Mengambil tanggal hari ini dalam format YYYY-MM-DD (WIB / zona waktu lokal)
   */
  private getTodayDate(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  /**
   * Mengambil ringkasan status antrian loket tertentu
   */
  async getSummary(
    counterCode: string,
    type = "ALL",
    date = this.getTodayDate()
  ): Promise<QueueSummary> {
    const waitingQueues = await simrsQueueRepo.getWaitingQueues(date, type);
    const activeRaw = await simrsQueueRepo.getActiveQueue(date, counterCode, type);
    const todayCompletedCount = await simrsQueueRepo.getTodayCompletedCount(date, counterCode, type);

    let activeQueue: ActiveQueueItem | null = null;
    if (activeRaw) {
      const metrics = await queueEventRepo.getCallMetrics(activeRaw.kd);
      activeQueue = {
        kd: activeRaw.kd,
        type: activeRaw.type,
        noantrian: formatQueueCode(activeRaw.noantrian, activeRaw.type),
        loket: activeRaw.loket,
        postdate: activeRaw.postdate,
        start_time: activeRaw.start_time,
        end_time: activeRaw.end_time,
        status: activeRaw.status,
        calledAt: metrics.lastCalledAt || activeRaw.end_time || activeRaw.start_time,
        callCount: metrics.callCount,
      };
    }

    return {
      waitingCount: waitingQueues.length,
      activeQueue,
      todayCompletedCount,
      counterCode,
      date,
    };
  }

  /**
   * Mengambil daftar antrian menunggu (status '0')
   */
  async getWaitingQueues(type = "ALL", date = this.getTodayDate()): Promise<WaitingQueueItem[]> {
    const rows = await simrsQueueRepo.getWaitingQueues(date, type);
    return rows.map((r) => ({
      ...r,
      noantrian: formatQueueCode(r.noantrian, r.type),
    }));
  }

  /**
   * Mengambil antrian aktif pada loket tertentu
   */
  async getActiveQueue(
    counterCode: string,
    type = "ALL",
    date = this.getTodayDate()
  ): Promise<ActiveQueueItem | null> {
    const activeRaw = await simrsQueueRepo.getActiveQueue(date, counterCode, type);
    if (!activeRaw) return null;

    const metrics = await queueEventRepo.getCallMetrics(activeRaw.kd);
    return {
      kd: activeRaw.kd,
      type: activeRaw.type,
      noantrian: formatQueueCode(activeRaw.noantrian, activeRaw.type),
      loket: activeRaw.loket,
      postdate: activeRaw.postdate,
      start_time: activeRaw.start_time,
      end_time: activeRaw.end_time,
      status: activeRaw.status,
      calledAt: metrics.lastCalledAt || activeRaw.end_time,
      callCount: metrics.callCount,
    };
  }

  /**
   * Memanggil antrian berikutnya secara atomik
   */
  async callNext(
    counterCode: string,
    type = "Loket",
    actorUserId?: string,
    requestId?: string,
    idempotencyKey?: string
  ): Promise<ActiveQueueItem> {
    const today = this.getTodayDate();

    // 1. Eksekusi seleksi & update atomik pada SIMRS
    const updated = await simrsQueueRepo.callNextQueueAtomic(counterCode, type, today);

    // 2. Catat event pada Event Store internal
    await queueEventRepo.recordCallEvent({
      sourceQueueKd: updated.kd,
      eventType: CallEventType.CALLED,
      queueNumberSnapshot: updated.noantrian,
      queueTypeSnapshot: updated.type,
      counterSnapshot: counterCode,
      actorUserId,
      requestId,
      idempotencyKey,
    });

    // 3. Catat command log audit
    await queueEventRepo.recordCommandLog({
      action: "CALL_NEXT",
      entity: "mlite_antrian_loket",
      entityId: String(updated.kd),
      actorUserId,
      details: { noantrian: updated.noantrian, loket: counterCode, type },
    });

    // 4. Broadcast event ke Display TV & Operator via SSE
    const formattedNo = formatQueueCode(updated.noantrian, updated.type);
    const counterLabel = "Loket";
    const callKey = `call_${updated.kd}_1`;

    const broadcastEvent = {
      id: crypto.randomUUID(),
      callKey,
      eventType: "CALLED" as const,
      kd: updated.kd,
      noantrian: formattedNo,
      rawNoantrian: updated.noantrian,
      type: updated.type,
      loket: counterLabel,
      timestamp: new Date().toISOString(),
    };
    eventBroadcaster.broadcast(broadcastEvent);

    return {
      kd: updated.kd,
      type: updated.type,
      noantrian: formattedNo,
      loket: counterLabel,
      postdate: updated.postdate,
      start_time: updated.start_time,
      end_time: updated.end_time,
      status: "1",
      calledAt: broadcastEvent.timestamp,
      callCount: 1,
    };
  }

  /**
   * Panggil Ulang (Recall):
   * Status tetap '1', ZERO INSERT ke database SIMRS.
   * Menerbitkan event RECALLED baru ke event store dan broadcast SSE audio.
   */
  async recall(
    kd: number,
    actorUserId?: string,
    requestId?: string
  ): Promise<ActiveQueueItem> {
    const existing = await simrsQueueRepo.getQueueByKd(kd);
    if (!existing) {
      throw new QueueNotFoundError(`Antrian referensi ${kd} tidak ditemukan`);
    }

    if (existing.status !== "1") {
      throw new InvalidStatusTransitionError(
        `Hanya antrian berstatus '1' (Sedang Dipanggil) yang dapat dipanggil ulang. Status saat ini: '${existing.status}'`
      );
    }

    // 1. Simpan event RECALLED ke event store internal
    await queueEventRepo.recordCallEvent({
      sourceQueueKd: existing.kd,
      eventType: CallEventType.RECALLED,
      queueNumberSnapshot: existing.noantrian,
      queueTypeSnapshot: existing.type,
      counterSnapshot: existing.loket,
      actorUserId,
      requestId,
    });

    // 2. Hitung jumlah panggilan aktual dari event store
    const metrics = await queueEventRepo.getCallMetrics(existing.kd);

    // 3. Audit log
    await queueEventRepo.recordCommandLog({
      action: "RECALL",
      entity: "mlite_antrian_loket",
      entityId: String(existing.kd),
      actorUserId,
      details: {
        noantrian: existing.noantrian,
        loket: existing.loket,
        callCount: metrics.callCount,
      },
    });

    // 4. Broadcast event RECALLED via SSE
    const formattedNo = formatQueueCode(existing.noantrian, existing.type);
    const counterLabel = "Loket";
    const callKey = `call_${existing.kd}_${metrics.callCount}`;

    const broadcastEvent = {
      id: crypto.randomUUID(),
      callKey,
      eventType: "RECALLED" as const,
      kd: existing.kd,
      noantrian: formattedNo,
      rawNoantrian: existing.noantrian,
      type: existing.type,
      loket: counterLabel,
      timestamp: new Date().toISOString(),
    };
    eventBroadcaster.broadcast(broadcastEvent);

    return {
      kd: existing.kd,
      type: existing.type,
      noantrian: formattedNo,
      loket: counterLabel,
      postdate: existing.postdate,
      start_time: existing.start_time,
      end_time: existing.end_time,
      status: "1",
      calledAt: broadcastEvent.timestamp,
      callCount: metrics.callCount,
    };
  }

  /**
   * Selesaikan Pelayanan (Status '1' -> '2')
   */
  async complete(
    kd: number,
    counterCode: string,
    actorUserId?: string,
    requestId?: string
  ): Promise<boolean> {
    const existing = await simrsQueueRepo.getQueueByKd(kd);
    if (!existing) {
      throw new QueueNotFoundError(`Antrian referensi ${kd} tidak ditemukan`);
    }

    // 1. Mutasi conditional update status menjadi '2' pada database SIMRS
    await simrsQueueRepo.completeQueue(kd, counterCode);

    // 2. Catat event COMPLETED pada event store internal
    await queueEventRepo.recordCallEvent({
      sourceQueueKd: kd,
      eventType: CallEventType.COMPLETED,
      queueNumberSnapshot: existing.noantrian,
      queueTypeSnapshot: existing.type,
      counterSnapshot: counterCode,
      actorUserId,
      requestId,
    });

    // 3. Catat command audit log
    await queueEventRepo.recordCommandLog({
      action: "COMPLETE",
      entity: "mlite_antrian_loket",
      entityId: String(kd),
      actorUserId,
      details: { noantrian: existing.noantrian, loket: counterCode },
    });

    // 4. Broadcast COMPLETED event
    eventBroadcaster.broadcast({
      id: crypto.randomUUID(),
      eventType: "COMPLETED",
      kd,
      noantrian: existing.noantrian,
      type: existing.type,
      loket: counterCode,
      timestamp: new Date().toISOString(),
    });

    return true;
  }

  /**
   * Panggil nomor tertentu secara spesifik
   */
  async callSpecific(
    kd: number,
    counterCode: string,
    actorUserId?: string,
    requestId?: string
  ): Promise<ActiveQueueItem> {
    const existing = await simrsQueueRepo.getQueueByKd(kd);
    if (!existing) {
      throw new QueueNotFoundError(`Antrian dengan ID ${kd} tidak ditemukan`);
    }

    if (existing.status === "2") {
      throw new InvalidStatusTransitionError("Antrian ini sudah selesai dan tidak dapat dipanggil kembali");
    }

    if (existing.status === "1") {
      // Jika status sudah '1', perlakukan sebagai pemanggilan ulang
      return this.recall(kd, actorUserId, requestId);
    }

    // Jika status '0', lakukan update ke '1'
    const updated = await simrsQueueRepo.callSpecificQueue(kd, counterCode);

    await queueEventRepo.recordCallEvent({
      sourceQueueKd: updated.kd,
      eventType: CallEventType.CALLED,
      queueNumberSnapshot: updated.noantrian,
      queueTypeSnapshot: updated.type,
      counterSnapshot: counterCode,
      actorUserId,
      requestId,
    });

    await queueEventRepo.recordCommandLog({
      action: "CALL_SPECIFIC",
      entity: "mlite_antrian_loket",
      entityId: String(updated.kd),
      actorUserId,
      details: { noantrian: updated.noantrian, loket: counterCode },
    });

    const formattedNo = formatQueueCode(updated.noantrian, updated.type);
    const counterLabel = "Loket";
    const callKey = `call_${updated.kd}_1`;

    const broadcastEvent = {
      id: crypto.randomUUID(),
      callKey,
      eventType: "CALLED" as const,
      kd: updated.kd,
      noantrian: formattedNo,
      rawNoantrian: updated.noantrian,
      type: updated.type,
      loket: counterLabel,
      timestamp: new Date().toISOString(),
    };
    eventBroadcaster.broadcast(broadcastEvent);

    return {
      kd: updated.kd,
      type: updated.type,
      noantrian: formattedNo,
      loket: counterLabel,
      postdate: updated.postdate,
      start_time: updated.start_time,
      end_time: updated.end_time,
      status: "1",
      calledAt: broadcastEvent.timestamp,
      callCount: 1,
    };
  }

  /**
   * Mengambil riwayat pemanggilan
   */
  async getHistory(date = this.getTodayDate(), loket?: string) {
    return queueEventRepo.getRecentHistory(date, loket);
  }
}

export const queueService = new QueueService();

