import { prisma } from "@/infrastructure/db/prisma";
import { hashPassword } from "@/lib/auth";
import { Role } from "@prisma/client";
import { ValidationError, DomainError } from "@/core/errors";

export interface CreateUserInput {
  username: string;
  password: string;
  fullName: string;
  role: Role;
}

export interface CreateCounterInput {
  counterCode: string;
  counterName: string;
  queueType?: string;
  displayOrder?: number;
}

export interface CreateDeviceInput {
  deviceCode: string;
  displayName: string;
  counterScope?: string;
}

export class AdminService {
  // ---------------------------------------------------------------------------
  // 1. MANAJEMEN PENGGUNA (USERS)
  // ---------------------------------------------------------------------------
  async getUsers() {
    return prisma.user.findMany({
      select: {
        id: true,
        username: true,
        fullName: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async createUser(input: CreateUserInput) {
    const existing = await prisma.user.findUnique({
      where: { username: input.username },
    });
    if (existing) {
      throw new ValidationError(`Username "${input.username}" sudah digunakan.`);
    }

    const passwordHash = await hashPassword(input.password);
    return prisma.user.create({
      data: {
        username: input.username,
        passwordHash,
        fullName: input.fullName,
        role: input.role,
      },
      select: {
        id: true,
        username: true,
        fullName: true,
        role: true,
        isActive: true,
      },
    });
  }

  async toggleUserActive(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new DomainError("Pengguna tidak ditemukan", "VALIDATION_ERROR", 404);

    return prisma.user.update({
      where: { id: userId },
      data: { isActive: !user.isActive },
    });
  }

  // ---------------------------------------------------------------------------
  // 2. MANAJEMEN LOKET (COUNTERS)
  // ---------------------------------------------------------------------------
  async getCounters() {
    return prisma.queueCounter.findMany({
      orderBy: { displayOrder: "asc" },
      include: {
        assignments: {
          where: { isActive: true },
          include: {
            user: { select: { id: true, fullName: true, username: true } },
          },
        },
      },
    });
  }

  async createCounter(input: CreateCounterInput) {
    const existing = await prisma.queueCounter.findUnique({
      where: { counterCode: input.counterCode },
    });
    if (existing) {
      throw new ValidationError(`Kode loket "${input.counterCode}" sudah terdaftar.`);
    }

    return prisma.queueCounter.create({
      data: {
        counterCode: input.counterCode,
        counterName: input.counterName,
        queueType: input.queueType || "Loket",
        displayOrder: input.displayOrder || 1,
      },
    });
  }

  // ---------------------------------------------------------------------------
  // 3. MANAJEMEN PERANGKAT DISPLAY (DISPLAY DEVICES)
  // ---------------------------------------------------------------------------
  async getDisplayDevices() {
    return prisma.queueDisplayDevice.findMany({
      orderBy: { createdAt: "desc" },
    });
  }

  async createDisplayDevice(input: CreateDeviceInput) {
    const existing = await prisma.queueDisplayDevice.findUnique({
      where: { deviceCode: input.deviceCode },
    });
    if (existing) {
      throw new ValidationError(`Kode perangkat "${input.deviceCode}" sudah terdaftar.`);
    }

    const token = `dsp_${crypto.randomUUID().replace(/-/g, "")}`;
    return prisma.queueDisplayDevice.create({
      data: {
        deviceCode: input.deviceCode,
        displayName: input.displayName,
        counterScope: input.counterScope || "*",
        token,
      },
    });
  }

  // ---------------------------------------------------------------------------
  // 4. PENGATURAN APLIKASI (SETTINGS)
  // ---------------------------------------------------------------------------
  async getSettings(): Promise<Record<string, string>> {
    const settings = await prisma.queueAppSetting.findMany();
    const result: Record<string, string> = {
      hospitalName: "UPT RSUD Pintu Padang",
      hospitalSubtitle: "Rumah Sakit Umum Daerah",
      videoId: "G4im8_n0OoI",
      videoUrl: "",
      videoType: "YOUTUBE", // "YOUTUBE" | "FILE" | "UPLOAD"
      runningText:
        "Selamat datang di UPT RSUD Pintu Padang. Pelayanan pasien dilakukan sesuai nomor antrian.",
      timezone: "Asia/Jakarta",
    };

    for (const s of settings) {
      result[s.settingKey] = s.settingValue;
    }
    return result;
  }

  async updateSetting(key: string, value: string, description?: string) {
    return prisma.queueAppSetting.upsert({
      where: { settingKey: key },
      update: { settingValue: value, description },
      create: { settingKey: key, settingValue: value, description },
    });
  }

  // ---------------------------------------------------------------------------
  // 5. LAPORAN & AUDIT METRICS (REPORTS)
  // ---------------------------------------------------------------------------
  async getOperationalReport(startDate: string, endDate: string) {
    const start = new Date(`${startDate}T00:00:00.000Z`);
    const end = new Date(`${endDate}T23:59:59.999Z`);

    const events = await prisma.queueCallEvent.findMany({
      where: {
        occurredAt: { gte: start, lte: end },
      },
      include: {
        actorUser: {
          select: { fullName: true, username: true },
        },
      },
      orderBy: { occurredAt: "asc" },
    });

    const totalCalled = events.filter((e) => e.eventType === "CALLED").length;
    const totalRecalled = events.filter((e) => e.eventType === "RECALLED").length;
    const totalCompleted = events.filter((e) => e.eventType === "COMPLETED").length;
    const totalSkipped = events.filter((e) => e.eventType === "SKIPPED").length;

    return {
      summary: {
        totalCalled,
        totalRecalled,
        totalCompleted,
        totalSkipped,
        totalEvents: events.length,
      },
      events,
    };
  }
}

export const adminService = new AdminService();
