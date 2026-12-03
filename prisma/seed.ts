import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Menjalankan Database Seeder Queue SIMRS...");

  // 1. Seed Pengguna Default
  const adminPassword = await bcrypt.hash("admin123", 10);
  const operatorPassword = await bcrypt.hash("operator123", 10);

  const adminUser = await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      passwordHash: adminPassword,
      fullName: "Administrator SIMRS",
      role: Role.ADMINISTRATOR,
      isActive: true,
    },
  });

  const operatorUser = await prisma.user.upsert({
    where: { username: "operator1" },
    update: {},
    create: {
      username: "operator1",
      passwordHash: operatorPassword,
      fullName: "Petugas Loket 1",
      role: Role.OPERATOR,
      isActive: true,
    },
  });

  console.log("✔ Pengguna berhasil disiapkan: admin, operator1");

  // 2. Seed Loket Pelayanan Default
  const counter1 = await prisma.queueCounter.upsert({
    where: { counterCode: "1" },
    update: {},
    create: {
      counterCode: "1",
      counterName: "Loket 1 - Pendaftaran",
      queueType: "Loket",
      displayOrder: 1,
      isActive: true,
    },
  });

  await prisma.queueCounter.upsert({
    where: { counterCode: "2" },
    update: {},
    create: {
      counterCode: "2",
      counterName: "Loket 2 - Pendaftaran",
      queueType: "Loket",
      displayOrder: 2,
      isActive: true,
    },
  });

  await prisma.queueCounter.upsert({
    where: { counterCode: "CS" },
    update: {},
    create: {
      counterCode: "CS",
      counterName: "Loket Customer Service",
      queueType: "CS",
      displayOrder: 3,
      isActive: true,
    },
  });

  console.log("✔ Loket pelayanan berhasil disiapkan: Loket 1, Loket 2, Loket CS");

  // 3. Assign operator1 ke Loket 1
  const existingAssignment = await prisma.queueOperatorAssignment.findFirst({
    where: { userId: operatorUser.id, counterId: counter1.id },
  });

  if (!existingAssignment) {
    await prisma.queueOperatorAssignment.create({
      data: {
        userId: operatorUser.id,
        counterId: counter1.id,
        isActive: true,
      },
    });
    console.log("✔ Penugasan operator1 ke Loket 1 berhasil disiapkan");
  }

  // 4. Seed Perangkat Display TV Ruang Tunggu
  await prisma.queueDisplayDevice.upsert({
    where: { deviceCode: "TV-1" },
    update: {},
    create: {
      deviceCode: "TV-1",
      displayName: "Smart TV Ruang Tunggu Pendaftaran",
      counterScope: "*",
      token: "dsp_default_tv_ruang_tunggu_12345",
      isActive: true,
    },
  });

  console.log("✔ Perangkat display TV-1 berhasil didaftarkan");

  // 5. Seed Pengaturan Default Aplikasi
  const defaultSettings = [
    {
      key: "hospitalName",
      value: "UPT RSUD Pintu Padang",
      desc: "Nama resmi rumah sakit",
    },
    {
      key: "hospitalSubtitle",
      value: "Rumah Sakit Umum Daerah",
      desc: "Subjudul instansi",
    },
    {
      key: "videoId",
      value: "G4im8_n0OoI",
      desc: "ID Video YouTube anjungan",
    },
    {
      key: "runningText",
      value:
        "SELAMAT DATANG DI UPT RSUD. PINTU PADANG. MOHON PERHATIAN, PELAYANAN PASIEN DILAKUKAN SESUAI NOMOR ANTRIAN. HARAP MENUNGGU PANGGILAN PETUGAS. TERIMA KASIH ATAS KERJA SAMA ANDA.",
      desc: "Teks pengumuman berjalan layar TV",
    },
    {
      key: "timezone",
      value: "Asia/Jakarta",
      desc: "Zona waktu operasional",
    },
  ];

  for (const s of defaultSettings) {
    await prisma.queueAppSetting.upsert({
      where: { settingKey: s.key },
      update: {},
      create: {
        settingKey: s.key,
        settingValue: s.value,
        description: s.desc,
      },
    });
  }

  console.log("✔ Pengaturan default rumah sakit berhasil disiapkan");
  console.log("🎉 Database Seeding Selesai 100%!");
}

main()
  .catch((e) => {
    console.error("❌ Kesalahan saat seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

