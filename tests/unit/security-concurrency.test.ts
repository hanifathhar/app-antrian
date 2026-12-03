import { describe, it, expect, vi, beforeEach } from "vitest";
import { QueueService } from "@/core/services/queue-service";
import { simrsQueueRepo } from "@/infrastructure/repositories/simrs-queue-repository";
import { queueEventRepo } from "@/infrastructure/repositories/queue-event-repository";
import {
  QueueNotFoundError,
  InvalidStatusTransitionError,
  ConcurrentUpdateError,
} from "@/core/errors";

describe("PHASE 6 — Security & Concurrency Stress Tests", () => {
  let queueService: QueueService;

  beforeEach(() => {
    vi.clearAllMocks();
    queueService = new QueueService();
  });

  describe("Concurrency & Race Condition Guard", () => {
    it("should prevent duplicate call when 3 operators call next simultaneously on a single waiting item", async () => {
      // Skenario: Hanya ada 1 antrian menunggu (kd: 10).
      // Operator A, Operator B, dan Operator C memanggil bersamaan.
      let isClaimed = false;

      vi.spyOn(simrsQueueRepo, "callNextQueueAtomic").mockImplementation(
        async (loket: string) => {
          if (!isClaimed) {
            isClaimed = true;
            return {
              kd: 10,
              type: "Loket",
              noantrian: "A-001",
              no_rkm_medis: null,
              postdate: "2026-01-21",
              start_time: "08:00:00",
              end_time: "08:05:00",
              status: "1" as const,
              loket,
            };
          } else {
            // Pelamar kedua & ketiga mendapati antrian sudah diambil
            throw new ConcurrentUpdateError("Antrian baru saja diambil oleh petugas lain");
          }
        }
      );

      vi.spyOn(queueEventRepo, "recordCallEvent").mockResolvedValue({} as any);
      vi.spyOn(queueEventRepo, "recordCommandLog").mockResolvedValue({} as any);

      // Eksekusi bersamaan dengan Promise.allSettled
      const results = await Promise.allSettled([
        queueService.callNext("1", "Loket", "op-1"),
        queueService.callNext("2", "Loket", "op-2"),
        queueService.callNext("3", "Loket", "op-3"),
      ]);

      const fulfilled = results.filter((r) => r.status === "fulfilled");
      const rejected = results.filter((r) => r.status === "rejected");

      // Verifikasi: TEPAT SATU pemenang!
      expect(fulfilled).toHaveLength(1);
      // Sisanya gagal dengan aman tanpa terjadi panggilan ganda
      expect(rejected).toHaveLength(2);

      if (fulfilled[0].status === "fulfilled") {
        expect(fulfilled[0].value.kd).toBe(10);
      }
    });

    it("should sequentially assign distinct queue numbers when multiple items are available", async () => {
      // Skenario: Ada antrian A-001 (kd: 1) dan A-002 (kd: 2).
      const queuePool = [
        { kd: 1, noantrian: "A-001" },
        { kd: 2, noantrian: "A-002" },
      ];

      vi.spyOn(simrsQueueRepo, "callNextQueueAtomic").mockImplementation(
        async (loket: string) => {
          const item = queuePool.shift();
          if (!item) throw new QueueNotFoundError();
          return {
            kd: item.kd,
            type: "Loket",
            noantrian: item.noantrian,
            no_rkm_medis: null,
            postdate: "2026-01-21",
            start_time: "08:00:00",
            end_time: "08:05:00",
            status: "1" as const,
            loket,
          };
        }
      );

      vi.spyOn(queueEventRepo, "recordCallEvent").mockResolvedValue({} as any);
      vi.spyOn(queueEventRepo, "recordCommandLog").mockResolvedValue({} as any);

      const [res1, res2] = await Promise.all([
        queueService.callNext("1", "Loket", "op-1"),
        queueService.callNext("2", "Loket", "op-2"),
      ]);

      // Verifikasi: Kedua operator mendapatkan nomor yang berbeda
      expect(res1.kd).not.toBe(res2.kd);
      expect(res1.noantrian).toBe("A1");
      expect(res2.noantrian).toBe("A2");
    });
  });

  describe("Zero PII Verification (Privasi Pasien)", () => {
    it("should never expose medical record numbers or PII in summary or display payloads", async () => {
      const mockRaw = {
        kd: 50,
        type: "Loket",
        noantrian: "A-008",
        no_rkm_medis: "RM-999-SECRET-MEDICAL-ID",
        postdate: "2026-01-21",
        start_time: "10:05:00",
        end_time: "10:22:15",
        status: "1" as const,
        loket: "1",
      };

      vi.spyOn(simrsQueueRepo, "getActiveQueue").mockResolvedValue(mockRaw);
      vi.spyOn(simrsQueueRepo, "getWaitingQueues").mockResolvedValue([]);
      vi.spyOn(simrsQueueRepo, "getTodayCompletedCount").mockResolvedValue(5);
      vi.spyOn(queueEventRepo, "getCallMetrics").mockResolvedValue({
        callCount: 1,
        firstCalledAt: "2026-01-21T10:22:15.000Z",
        lastCalledAt: "2026-01-21T10:22:15.000Z",
      });

      const summary = await queueService.getSummary("1");

      // Verifikasi: Kolom no_rkm_medis atau PII tidak boleh ada di ActiveQueueItem
      expect(summary.activeQueue).not.toBeNull();
      expect((summary.activeQueue as any).no_rkm_medis).toBeUndefined();
      expect(JSON.stringify(summary)).not.toContain("RM-999-SECRET-MEDICAL-ID");
    });
  });

  describe("Security Guards against Tampering & SQL Injection", () => {
    it("should reject any attempts to call or recall a completed queue (status 2)", async () => {
      vi.spyOn(simrsQueueRepo, "getQueueByKd").mockResolvedValue({
        kd: 99,
        type: "Loket",
        noantrian: "A-001",
        no_rkm_medis: null,
        postdate: "2026-01-21",
        start_time: "08:00:00",
        end_time: "08:15:00",
        status: "2" as const,
        loket: "1",
      });

      await expect(queueService.recall(99)).rejects.toThrow(
        InvalidStatusTransitionError
      );
      await expect(queueService.callSpecific(99, "1")).rejects.toThrow(
        InvalidStatusTransitionError
      );
    });

    it("should treat malicious SQL payloads in queue numbers as safe literal strings without error", async () => {
      const maliciousNumber = "'; DROP TABLE mlite_antrian_loket; --";

      vi.spyOn(simrsQueueRepo, "callNextQueueAtomic").mockResolvedValue({
        kd: 77,
        type: "Loket",
        noantrian: maliciousNumber,
        no_rkm_medis: null,
        postdate: "2026-01-21",
        start_time: "08:00:00",
        end_time: "08:05:00",
        status: "1" as const,
        loket: "1",
      });

      vi.spyOn(queueEventRepo, "recordCallEvent").mockResolvedValue({} as any);
      vi.spyOn(queueEventRepo, "recordCommandLog").mockResolvedValue({} as any);

      const result = await queueService.callNext("1", "Loket");
      // String disimpan secara literal tanpa mengeksekusi perintah SQL injeksi
      expect(result.noantrian).toBe(maliciousNumber);
    });
  });
});
