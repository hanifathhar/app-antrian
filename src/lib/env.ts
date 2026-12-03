import { z } from "zod";

// Load .env automatically jika belum ter-load (misal saat running vitest)
if (typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile();
  } catch {
    // Ignore jika file .env belum ada
  }
}

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(3000),

  // Database Queue SIMRS (Prisma)
  DATABASE_URL: z
    .string()
    .default("mysql://root:@127.0.0.1:3306/db_queue_simrs"),

  // Database SIMRS Legacy (mysql2)
  SIMRS_DATABASE_HOST: z.string().default("127.0.0.1"),
  SIMRS_DATABASE_PORT: z.coerce.number().default(3306),
  SIMRS_DATABASE_USER: z.string().default("root"),
  SIMRS_DATABASE_PASSWORD: z.string().default(""),
  SIMRS_DATABASE_NAME: z.string().default("db_simrs"),
  SIMRS_DATABASE_CONNECTION_LIMIT: z.coerce.number().default(10),

  // Auth & Security
  AUTH_SECRET: z
    .string()
    .min(16, "AUTH_SECRET harus memiliki panjang minimal 16 karakter")
    .default("test-auth-secret-key-32-chars-minimum-secure"),
  NEXTAUTH_URL: z.string().default("http://localhost:3000"),

  // Instansi & Tampilan Default
  DEFAULT_HOSPITAL_NAME: z.string().default("UPT RSUD Pintu Padang"),
  DEFAULT_HOSPITAL_SUBTITLE: z.string().default("Rumah Sakit Umum Daerah"),
  DEFAULT_TIMEZONE: z.string().default("Asia/Jakarta"),
  DEFAULT_VIDEO_ID: z.string().default("G4im8_n0OoI"),
});

export type Env = z.infer<typeof envSchema>;

function getEnv(): Env {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    console.error("❌ Konfigurasi Environment tidak valid:", result.error.format());
    throw new Error("Konfigurasi Environment tidak valid. Periksa file .env Anda.");
  }
  return result.data;
}

export const env = getEnv();
