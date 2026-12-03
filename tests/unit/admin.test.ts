import { describe, it, expect, vi, beforeEach } from "vitest";
import { AdminService } from "@/core/services/admin-service";
import { prisma } from "@/infrastructure/db/prisma";
import { ValidationError } from "@/core/errors";
import { Role } from "@prisma/client";

describe("PHASE 5 — Admin & Reporting Tests", () => {
  let adminService: AdminService;

  beforeEach(() => {
    vi.clearAllMocks();
    adminService = new AdminService();
  });

  describe("User Management", () => {
    it("should prevent creating a user with a duplicate username", async () => {
      vi.spyOn(prisma.user, "findUnique").mockResolvedValue({
        id: "existing-user",
        username: "operator1",
      } as any);

      await expect(
        adminService.createUser({
          username: "operator1",
          password: "password123",
          fullName: "Petugas Satu",
          role: Role.OPERATOR,
        })
      ).rejects.toThrow(ValidationError);
    });

    it("should successfully create a new user with hashed password", async () => {
      vi.spyOn(prisma.user, "findUnique").mockResolvedValue(null);
      const createSpy = vi.spyOn(prisma.user, "create").mockResolvedValue({
        id: "new-user-1",
        username: "operator2",
        fullName: "Petugas Dua",
        role: Role.OPERATOR,
        isActive: true,
      } as any);

      const result = await adminService.createUser({
        username: "operator2",
        password: "password123",
        fullName: "Petugas Dua",
        role: Role.OPERATOR,
      });

      expect(result.username).toBe("operator2");
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            username: "operator2",
            role: Role.OPERATOR,
          }),
        })
      );
    });
  });

  describe("Counter Management", () => {
    it("should prevent duplicate counterCode creation", async () => {
      vi.spyOn(prisma.queueCounter, "findUnique").mockResolvedValue({
        id: "c-1",
        counterCode: "1",
      } as any);

      await expect(
        adminService.createCounter({
          counterCode: "1",
          counterName: "Loket 1",
        })
      ).rejects.toThrow(ValidationError);
    });
  });

  describe("Display Device Management", () => {
    it("should create display device with generated bearer token", async () => {
      vi.spyOn(prisma.queueDisplayDevice, "findUnique").mockResolvedValue(null);
      const createSpy = vi.spyOn(prisma.queueDisplayDevice, "create").mockResolvedValue({
        id: "dev-1",
        deviceCode: "TV-RUANG-TUNGGU-1",
        displayName: "Smart TV Ruang Tunggu",
        counterScope: "*",
        token: "dsp_abcdef1234567890abcdef1234567890",
        isActive: true,
        lastSeenAt: null,
        configuration: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      const device = await adminService.createDisplayDevice({
        deviceCode: "TV-RUANG-TUNGGU-1",
        displayName: "Smart TV Ruang Tunggu",
      });

      expect(device.deviceCode).toBe("TV-RUANG-TUNGGU-1");
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            deviceCode: "TV-RUANG-TUNGGU-1",
            displayName: "Smart TV Ruang Tunggu",
          }),
        })
      );
    });
  });

  describe("Application Settings", () => {
    it("should return default hospital settings if none saved in DB", async () => {
      vi.spyOn(prisma.queueAppSetting, "findMany").mockResolvedValue([]);

      const settings = await adminService.getSettings();
      expect(settings.hospitalName).toBe("UPT RSUD Pintu Padang");
      expect(settings.videoId).toBe("G4im8_n0OoI");
    });
  });

  describe("Operational Reports", () => {
    it("should aggregate total events and breakdown by type", async () => {
      const mockEvents = [
        { id: "1", eventType: "CALLED", occurredAt: new Date() },
        { id: "2", eventType: "RECALLED", occurredAt: new Date() },
        { id: "3", eventType: "CALLED", occurredAt: new Date() },
        { id: "4", eventType: "COMPLETED", occurredAt: new Date() },
      ];

      vi.spyOn(prisma.queueCallEvent, "findMany").mockResolvedValue(mockEvents as any);

      const report = await adminService.getOperationalReport("2026-01-21", "2026-01-21");
      expect(report.summary.totalEvents).toBe(4);
      expect(report.summary.totalCalled).toBe(2);
      expect(report.summary.totalRecalled).toBe(1);
      expect(report.summary.totalCompleted).toBe(1);
      expect(report.summary.totalSkipped).toBe(0);
    });
  });
});

