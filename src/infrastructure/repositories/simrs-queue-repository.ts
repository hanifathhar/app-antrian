import { RowDataPacket } from "mysql2/promise";
import {
  querySimrs,
  executeSimrs,
  withSimrsTransaction,
} from "@/infrastructure/db/simrs-mysql";
import { SimrsQueueRow, WaitingQueueItem } from "@/core/entities/queue";
import {
  QueueNotFoundError,
  QueueAlreadyProcessedError,
  InvalidStatusTransitionError,
  ConcurrentUpdateError,
} from "@/core/errors";

interface QueueRowPacket extends RowDataPacket, SimrsQueueRow {}

export class SimrsQueueRepository {
  /**
   * Mengambil daftar antrian yang menunggu (status '0')
   */
  async getWaitingQueues(date: string, type?: string): Promise<WaitingQueueItem[]> {
    let sql = `
      SELECT kd, type, noantrian, postdate, start_time, status
      FROM mlite_antrian_loket
      WHERE postdate = ? AND status = '0'
    `;
    const params: (string | number)[] = [date];

    if (type && type !== "ALL") {
      sql += " AND type = ?";
      params.push(type);
    }

    sql += " ORDER BY kd ASC";

    const rows = await querySimrs<QueueRowPacket[]>(sql, params);
    return rows.map((r) => ({
      kd: r.kd,
      type: r.type,
      noantrian: r.noantrian,
      postdate: r.postdate,
      start_time: r.start_time,
      status: "0",
    }));
  }

  /**
   * Mengambil antrian aktif (status '1')
   * Jika loket adalah "ALL" atau "*" atau undefined: mengambil antrian aktif terbaru dari loket/tipe mana pun (termasuk CS)
   */
  async getActiveQueue(
    date: string,
    loket?: string,
    type?: string
  ): Promise<SimrsQueueRow | null> {
    let sql = `
      SELECT kd, type, noantrian, no_rkm_medis, postdate, start_time, end_time, status, loket
      FROM mlite_antrian_loket
      WHERE postdate = ? AND status = '1'
    `;
    const params: (string | number)[] = [date];

    if (loket && loket !== "ALL" && loket !== "*") {
      sql += " AND loket = ?";
      params.push(loket);
    }

    if (type && type !== "ALL") {
      sql += " AND type = ?";
      params.push(type);
    }

    sql += " ORDER BY end_time DESC, kd DESC LIMIT 1";

    const rows = await querySimrs<QueueRowPacket[]>(sql, params);
    return rows[0] || null;
  }

  /**
   * Mengambil antrian berdasarkan primary key kd
   */
  async getQueueByKd(kd: number): Promise<SimrsQueueRow | null> {
    const sql = `
      SELECT kd, type, noantrian, no_rkm_medis, postdate, start_time, end_time, status, loket
      FROM mlite_antrian_loket
      WHERE kd = ?
      LIMIT 1
    `;
    const rows = await querySimrs<QueueRowPacket[]>(sql, [kd]);
    return rows[0] || null;
  }

  /**
   * Panggil berikutnya secara atomik:
   * Melindungi race condition dengan transaksi dan row locking (FOR UPDATE)
   */
  async callNextQueueAtomic(
    loket: string,
    type: string,
    date: string
  ): Promise<SimrsQueueRow> {
    return withSimrsTransaction(async (conn) => {
      // 1. Kunci baris kandidat teratas dalam transaksi
      let selectSql = `
        SELECT kd, type, noantrian, no_rkm_medis, postdate, start_time, end_time, status, loket
        FROM mlite_antrian_loket
        WHERE postdate = ? AND status = '0'
      `;
      const selectParams: (string | number)[] = [date];

      if (type && type !== "ALL") {
        selectSql += " AND type = ?";
        selectParams.push(type);
      }

      selectSql += " ORDER BY kd ASC LIMIT 1 FOR UPDATE";

      const [rows] = await conn.execute<QueueRowPacket[]>(selectSql, selectParams);
      const candidate = rows[0];

      if (!candidate) {
        throw new QueueNotFoundError("Tidak ada antrian menunggu dalam daftar antrian hari ini");
      }

      // 2. Eksekusi conditional update
      const updateSql = `
        UPDATE mlite_antrian_loket
        SET status = '1', loket = ?, end_time = CURTIME()
        WHERE kd = ? AND status = '0'
      `;
      const [updateResult] = await conn.execute<any>(updateSql, [loket, candidate.kd]);

      if (updateResult.affectedRows !== 1) {
        throw new ConcurrentUpdateError("Antrian ini baru saja diambil oleh petugas lain. Silakan coba kembali.");
      }

      return {
        ...candidate,
        status: "1",
        loket,
      };
    });
  }

  /**
   * Selesaikan pelayanan antrian (status '1' -> '2')
   */
  async completeQueue(kd: number, loket?: string): Promise<boolean> {
    let sql = `
      UPDATE mlite_antrian_loket
      SET status = '2', end_time = CURTIME()
      WHERE kd = ? AND status = '1'
    `;
    const params: (string | number)[] = [kd];

    if (loket) {
      sql += " AND loket = ?";
      params.push(loket);
    }

    const result = await executeSimrs(sql, params);

    if (result.affectedRows === 0) {
      const existing = await this.getQueueByKd(kd);
      if (!existing) {
        throw new QueueNotFoundError(`Antrian dengan nomor referensi ${kd} tidak ditemukan`);
      }
      if (existing.status === "2") {
        throw new QueueAlreadyProcessedError("Antrian ini sudah selesai diproses sebelumnya");
      }
      if (existing.status === "0") {
        throw new InvalidStatusTransitionError("Antrian masih berstatus menunggu dan belum dipanggil");
      }
      throw new InvalidStatusTransitionError("Gagal menyelesaikan pelayanan antrian");
    }

    return true;
  }

  /**
   * Panggil nomor tertentu secara spesifik (berdasarkan kd atau nomor antrian)
   */
  async callSpecificQueue(
    kd: number,
    loket: string
  ): Promise<SimrsQueueRow> {
    const existing = await this.getQueueByKd(kd);
    if (!existing) {
      throw new QueueNotFoundError(`Antrian dengan referensi ${kd} tidak ditemukan`);
    }

    if (existing.status === "2") {
      throw new InvalidStatusTransitionError("Antrian telah berstatus selesai dan ditolak untuk dipanggil kembali");
    }

    if (existing.status === "0") {
      const updateSql = `
        UPDATE mlite_antrian_loket
        SET status = '1', loket = ?, end_time = CURTIME()
        WHERE kd = ? AND status = '0'
      `;
      const result = await executeSimrs(updateSql, [loket, kd]);
      if (result.affectedRows !== 1) {
        throw new ConcurrentUpdateError("Gagal memanggil antrian. Antrian mungkin telah diproses oleh petugas lain.");
      }
      return {
        ...existing,
        status: "1",
        loket,
      };
    }

    // Jika sudah status '1', ini adalah pemanggilan ulang (recall)
    return existing;
  }

  /**
   * Menghitung total antrian yang telah selesai hari ini
   */
  async getTodayCompletedCount(date: string, loket?: string, type?: string): Promise<number> {
    let sql = `
      SELECT COUNT(*) AS total
      FROM mlite_antrian_loket
      WHERE postdate = ? AND status = '2'
    `;
    const params: (string | number)[] = [date];

    if (loket) {
      sql += " AND loket = ?";
      params.push(loket);
    }
    if (type && type !== "ALL") {
      sql += " AND type = ?";
      params.push(type);
    }

    const rows = await querySimrs<RowDataPacket[]>(sql, params);
    return Number(rows[0]?.total || 0);
  }
}

export const simrsQueueRepo = new SimrsQueueRepository();

