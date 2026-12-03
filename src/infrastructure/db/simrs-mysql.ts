import mysql, { Pool, PoolConnection, RowDataPacket, ResultSetHeader } from "mysql2/promise";
import { env } from "@/lib/env";

declare global {
  // eslint-disable-next-line no-var
  var simrsPoolGlobal: Pool | undefined;
}

/**
 * SIMRS MySQL Adapter
 * Mengelola koneksi ke database SIMRS eksisting secara aman (server-side only).
 * Tidak mengizinkan DDL/mutasi destruktif.
 */
function createSimrsPool(): Pool {
  return mysql.createPool({
    host: env.SIMRS_DATABASE_HOST,
    port: env.SIMRS_DATABASE_PORT,
    user: env.SIMRS_DATABASE_USER,
    password: env.SIMRS_DATABASE_PASSWORD,
    database: env.SIMRS_DATABASE_NAME,
    waitForConnections: true,
    connectionLimit: env.SIMRS_DATABASE_CONNECTION_LIMIT,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    dateStrings: true, // Pastikan date/time dikembalikan sebagai string konsisten
  });
}

export const simrsPool = globalThis.simrsPoolGlobal ?? createSimrsPool();

if (process.env.NODE_ENV !== "production") {
  globalThis.simrsPoolGlobal = simrsPool;
}

/**
 * Helper untuk query parameterized SELECT
 */
export async function querySimrs<T extends RowDataPacket[]>(
  sql: string,
  params: (string | number | boolean | null)[] = []
): Promise<T> {
  const [rows] = await simrsPool.execute<T>(sql, params);
  return rows;
}

/**
 * Helper untuk execute parameterized UPDATE (conditional update)
 */
export async function executeSimrs(
  sql: string,
  params: (string | number | boolean | null)[] = []
): Promise<ResultSetHeader> {
  const [result] = await simrsPool.execute<ResultSetHeader>(sql, params);
  return result;
}

/**
 * Helper untuk menjalankan serangkaian operasi dalam transaksi dengan koneksi terisolasi
 */
export async function withSimrsTransaction<T>(
  callback: (conn: PoolConnection) => Promise<T>
): Promise<T> {
  const connection = await simrsPool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Health check koneksi SIMRS
 */
export async function checkSimrsConnection(): Promise<{ ok: boolean; message: string; latencyMs: number }> {
  const startTime = Date.now();
  try {
    await simrsPool.query("SELECT 1 AS health");
    const latencyMs = Date.now() - startTime;
    return { ok: true, message: "Koneksi SIMRS aktif", latencyMs };
  } catch (error) {
    const latencyMs = Date.now() - startTime;
    const msg = error instanceof Error ? error.message : "Gagal terhubung ke database SIMRS";
    return { ok: false, message: msg, latencyMs };
  }
}

