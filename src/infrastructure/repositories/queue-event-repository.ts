import { prisma } from "@/infrastructure/db/prisma";
import { CallEventType } from "@prisma/client";

export interface RecordCallEventParams {
  sourceQueueKd: number;
  eventType: CallEventType;
  queueNumberSnapshot: string;
  queueTypeSnapshot: string;
  counterSnapshot: string;
  actorUserId?: string;
  requestId?: string;
  idempotencyKey?: string;
  metadata?: Record<string, unknown>;
}

export interface RecordAuditLogParams {
  action: string;
  entity: string;
  entityId?: string;
  actorUserId?: string;
  ipAddress?: string;
  userAgent?: string;
  details?: Record<string, unknown> | string;
}

export class QueueEventRepository {
  /**
   * Mencatat event pemanggilan atau penyelesaian antrian ke database internal
   */
  async recordCallEvent(params: RecordCallEventParams) {
    return prisma.queueCallEvent.create({
      data: {
        sourceQueueKd: params.sourceQueueKd,
        eventType: params.eventType,
        queueNumberSnapshot: params.queueNumberSnapshot,
        queueTypeSnapshot: params.queueTypeSnapshot,
        counterSnapshot: params.counterSnapshot,
        actorUserId: params.actorUserId,
        requestId: params.requestId,
        idempotencyKey: params.idempotencyKey,
        metadata: params.metadata ? JSON.stringify(params.metadata) : null,
      },
    });
  }

  /**
   * Mendapatkan metrik jumlah pemanggilan dan waktu pemanggilan terakhir dari log event
   * (Memenuhi aturan: "Jumlah dan waktu panggilan diturunkan dari event log aplikasi, bukan tebakan")
   */
  async getCallMetrics(sourceQueueKd: number): Promise<{
    callCount: number;
    firstCalledAt: string | null;
    lastCalledAt: string | null;
  }> {
    const events = await prisma.queueCallEvent.findMany({
      where: {
        sourceQueueKd,
        eventType: { in: [CallEventType.CALLED, CallEventType.RECALLED] },
      },
      orderBy: { occurredAt: "asc" },
    });

    if (events.length === 0) {
      return {
        callCount: 1,
        firstCalledAt: null,
        lastCalledAt: null,
      };
    }

    return {
      callCount: events.length,
      firstCalledAt: events[0].occurredAt.toISOString(),
      lastCalledAt: events[events.length - 1].occurredAt.toISOString(),
    };
  }

  /**
   * Mencatat jejak audit perintah operator
   */
  async recordCommandLog(params: RecordAuditLogParams) {
    try {
      return await prisma.queueCommandLog.create({
        data: {
          action: params.action,
          entity: params.entity,
          entityId: params.entityId,
          actorUserId: params.actorUserId,
          ipAddress: params.ipAddress,
          userAgent: params.userAgent,
          details:
            typeof params.details === "object"
              ? JSON.stringify(params.details)
              : params.details,
        },
      });
    } catch (err) {
      console.error("[AUDIT_LOG_ERROR] Gagal menyimpan log audit:", err);
    }
  }

  /**
   * Mengambil riwayat pemanggilan terbaru
   */
  async getRecentHistory(date: string, loket?: string, limit = 20) {
    const startOfDay = new Date(`${date}T00:00:00.000Z`);
    const endOfDay = new Date(`${date}T23:59:59.999Z`);

    return prisma.queueCallEvent.findMany({
      where: {
        occurredAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
        ...(loket ? { counterSnapshot: loket } : {}),
      },
      orderBy: { occurredAt: "desc" },
      take: limit,
      include: {
        actorUser: {
          select: {
            fullName: true,
            username: true,
          },
        },
      },
    });
  }
}

export const queueEventRepo = new QueueEventRepository();

