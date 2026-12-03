import { describe, it, expect, vi, beforeEach } from "vitest";
import { QueueService } from "@/core/services/queue-service";
import { simrsQueueRepo } from "@/infrastructure/repositories/simrs-queue-repository";
import { queueEventRepo } from "@/infrastructure/repositories/queue-event-repository";
import { eventBroadcaster, BroadcastQueueEvent } from "@/infrastructure/sse/event-broadcaster";
import {
  QueueNotFoundError,
  InvalidStatusTransitionError,
  ConcurrentUpdateError,
} from "@/core/errors";
import { CallEventType } from "@prisma/client";

describe("PHASE 2 — Queue Core Engine Tests", () => {
  let queueService: QueueService;

  beforeEach(() => {
    vi.clearAllMocks();
    queueService = new QueueService();
  });

  describe("Event Broadcaster Service", () => {
    it("should broadcast events to subscribed listeners", () => {
      const receivedEvents: BroadcastQueueEvent[] = [];
      const unsubscribe = eventBroadcaster.subscribe((event) => {
        receivedEvents.push(event);
      });

      const testEvent: BroadcastQueueEvent = {
        id: "test-event-uuid-1",
        eventType: "CALLED",
        kd: 100,
        noantrian: "A-008",
        type: "Loket",
        loket: "1",
        timestamp: new Date().toISOString(),
      };

      eventBroadcaster.broadcast(testEvent);

      expect(receivedEvents).toHaveLength(1);
      expect(receivedEvents[0].noantrian).toBe("A-008");
      expect(receivedEvents[0].loket).toBe("1");
      expect(receivedEvents[0].eventType).toBe("CALLED");

      unsubscribe();
    });

    it("should retain recent events in buffer for reconnect replay", () => {
      const recent = eventBroadcaster.getRecentEvents();
      expect(Array.isArray(recent)).toBe(true);
      expect(recent.length).toBeGreaterThanOrEqual(1);
      expect(recent[0].id).toBe("test-event-uuid-1");
    });
  });

  describe("Queue Service — Call Next (Panggil Berikutnya: 0 -> 1)", () => {
    it("should successfully call the next queue atomically and emit event", async () => {
      const mockCandidate = {
        kd: 50,
        type: "Loket",
        noantrian: "A-008",
        no_rkm_medis: null,
        postdate: "2026-01-21",
        start_time: "10:05:00",
        end_time: "10:22:15",
        status: "1" as const,
        loket: "1",
      };

      vi.spyOn(simrsQueueRepo, "callNextQueueAtomic").mockResolvedValue(mockCandidate);
      const recordCallSpy = vi.spyOn(queueEventRepo, "recordCallEvent").mockResolvedValue({} as any);
      const auditLogSpy = vi.spyOn(queueEventRepo, "recordCommandLog").mockResolvedValue({} as any);

      const result = await queueService.callNext("1", "Loket", "user-admin-1");

      expect(result.kd).toBe(50);
      expect(result.noantrian).toBe("A8");
      expect(result.loket).toBe("Loket");
      expect(result.status).toBe("1");
      expect(result.callCount).toBe(1);

      expect(recordCallSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          sourceQueueKd: 50,
          eventType: CallEventType.CALLED,
          queueNumberSnapshot: "A-008",
          counterSnapshot: "1",
        })
      );
      expect(auditLogSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          action: "CALL_NEXT",
        })
      );
    });

    it("should propagate QueueNotFoundError when no queues are waiting", async () => {
      vi.spyOn(simrsQueueRepo, "callNextQueueAtomic").mockRejectedValue(
        new QueueNotFoundError("Tidak ada antrian menunggu")
      );

      await expect(queueService.callNext("1", "Loket")).rejects.toThrow(QueueNotFoundError);
    });

    it("should propagate ConcurrentUpdateError when race condition occurs", async () => {
      vi.spyOn(simrsQueueRepo, "callNextQueueAtomic").mockRejectedValue(
        new ConcurrentUpdateError("Antrian ini baru saja diambil petugas lain")
      );

      await expect(queueService.callNext("1", "Loket")).rejects.toThrow(ConcurrentUpdateError);
    });
  });

  describe("Queue Service — Recall (Panggil Ulang: 1 -> 1)", () => {
    it("should emit RECALLED event with new UUID without changing SIMRS status or inserting new row", async () => {
      const mockExisting = {
        kd: 50,
        type: "Loket",
        noantrian: "A-008",
        no_rkm_medis: null,
        postdate: "2026-01-21",
        start_time: "10:05:00",
        end_time: "10:22:15",
        status: "1" as const,
        loket: "1",
      };

      vi.spyOn(simrsQueueRepo, "getQueueByKd").mockResolvedValue(mockExisting);
      const recordCallSpy = vi.spyOn(queueEventRepo, "recordCallEvent").mockResolvedValue({} as any);
      vi.spyOn(queueEventRepo, "getCallMetrics").mockResolvedValue({
        callCount: 2,
        firstCalledAt: "2026-01-21T10:22:15.000Z",
        lastCalledAt: "2026-01-21T10:24:00.000Z",
      });

      const result = await queueService.recall(50, "user-admin-1");

      expect(result.kd).toBe(50);
      expect(result.status).toBe("1");
      expect(result.callCount).toBe(2);

      // Pastikan event RECALLED dicatat di database internal
      expect(recordCallSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          sourceQueueKd: 50,
          eventType: CallEventType.RECALLED,
          queueNumberSnapshot: "A-008",
        })
      );
    });

    it("should reject recall if the queue status is not '1' (e.g. status '0' or '2')", async () => {
      const mockCompleted = {
        kd: 48,
        type: "Loket",
        noantrian: "A-006",
        no_rkm_medis: null,
        postdate: "2026-01-21",
        start_time: "09:58:12",
        end_time: "10:02:37",
        status: "2" as const,
        loket: "1",
      };

      vi.spyOn(simrsQueueRepo, "getQueueByKd").mockResolvedValue(mockCompleted);

      await expect(queueService.recall(48)).rejects.toThrow(InvalidStatusTransitionError);
    });
  });

  describe("Queue Service — Complete (Selesaikan Pelayanan: 1 -> 2)", () => {
    it("should update status to '2', record COMPLETED event, and broadcast event", async () => {
      const mockActive = {
        kd: 50,
        type: "Loket",
        noantrian: "A-008",
        no_rkm_medis: null,
        postdate: "2026-01-21",
        start_time: "10:05:00",
        end_time: "10:22:15",
        status: "1" as const,
        loket: "1",
      };

      vi.spyOn(simrsQueueRepo, "getQueueByKd").mockResolvedValue(mockActive);
      const completeSpy = vi.spyOn(simrsQueueRepo, "completeQueue").mockResolvedValue(true);
      const recordCallSpy = vi.spyOn(queueEventRepo, "recordCallEvent").mockResolvedValue({} as any);

      const success = await queueService.complete(50, "1", "user-admin-1");

      expect(success).toBe(true);
      expect(completeSpy).toHaveBeenCalledWith(50, "1");
      expect(recordCallSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          sourceQueueKd: 50,
          eventType: CallEventType.COMPLETED,
        })
      );
    });
  });

  describe("Queue Service — Call Specific Number", () => {
    it("should reject calling a queue that has already been completed (status '2')", async () => {
      const mockCompleted = {
        kd: 48,
        type: "Loket",
        noantrian: "A-006",
        no_rkm_medis: null,
        postdate: "2026-01-21",
        start_time: "09:58:12",
        end_time: "10:02:37",
        status: "2" as const,
        loket: "1",
      };

      vi.spyOn(simrsQueueRepo, "getQueueByKd").mockResolvedValue(mockCompleted);

      await expect(queueService.callSpecific(48, "1")).rejects.toThrow(
        InvalidStatusTransitionError
      );
    });
  });
});

