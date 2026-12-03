const mysql = require("mysql2/promise");
const fs = require("fs");
const path = require("path");

// Baca .env manual
const envPath = path.join(__dirname, "..", ".env");
const envContent = fs.readFileSync(envPath, "utf-8");

const envVars = {};
for (const line of envContent.split("\n")) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const match = trimmed.match(/^([^=]+)=(.*)$/);
  if (match) {
    const key = match[1].trim();
    let val = match[2].trim();
    if (val.startsWith('"') && val.endsWith('"')) {
      val = val.slice(1, -1);
    }
    envVars[key] = val;
  }
}

async function testProductionConnection() {
  console.log("==================================================");
  console.log("   UJI KONEKSI READ-ONLY DATABASE SIMRS PRODUKSI   ");
  console.log("==================================================");
  console.log("Host     :", envVars.SIMRS_DATABASE_HOST);
  console.log("Port     :", envVars.SIMRS_DATABASE_PORT);
  console.log("User     :", envVars.SIMRS_DATABASE_USER);
  console.log("Database :", envVars.SIMRS_DATABASE_NAME);
  console.log("--------------------------------------------------");

  let conn = null;
  try {
    console.log("Menghubungi server MySQL produksi...");
    conn = await mysql.createConnection({
      host: envVars.SIMRS_DATABASE_HOST,
      port: Number(envVars.SIMRS_DATABASE_PORT) || 3306,
      user: envVars.SIMRS_DATABASE_USER,
      password: envVars.SIMRS_DATABASE_PASSWORD,
      database: envVars.SIMRS_DATABASE_NAME,
      connectTimeout: 10000, // 10 detik timeout
    });

    console.log("✅ KONEKSI BERHASIL TERHUBUNG KE MYSQL PRODUKSI!");

    // 1. Info Server
    const [info] = await conn.query("SELECT DATABASE() AS current_db, VERSION() AS version, NOW() AS server_time");
    console.log("\n[INFO SERVER PRODUKSI]:");
    console.log(info[0]);

    // 2. Cek keberadaan tabel mlite_antrian_loket
    const [tables] = await conn.query("SHOW TABLES LIKE 'mlite_antrian_loket'");
    if (tables.length === 0) {
      console.log("⚠️ Tabel mlite_antrian_loket TIDAK DITEMUKAN di database ini!");
    } else {
      console.log("✅ Tabel mlite_antrian_loket DITEMUKAN.");

      // 3. Hitung total baris di tabel mlite_antrian_loket
      const [countResult] = await conn.query("SELECT COUNT(*) AS total_rows FROM mlite_antrian_loket");
      console.log("\n[STATISTIK DATA]:");
      console.log("Total baris antrian di SIMRS produksi:", countResult[0].total_rows);

      // 4. Cek antrian hari ini (CURDATE())
      const [todayCount] = await conn.query("SELECT COUNT(*) AS today_rows, CURDATE() AS today_date FROM mlite_antrian_loket WHERE postdate = CURDATE()");
      console.log("Antrian hari ini (" + todayCount[0].today_date + "):", todayCount[0].today_rows, "antrian");

      // 5. Cek 5 data antrian terakhir
      const [latest] = await conn.query("SELECT kd, type, noantrian, postdate, start_time, end_time, status, loket FROM mlite_antrian_loket ORDER BY kd DESC LIMIT 5");
      console.log("\n[5 DATA ANTRIAN TERBARU (READ-ONLY)]:");
      console.table(latest);
    }

    console.log("\n==================================================");
    console.log("✅ STATUS: READ-ONLY TEST SELESAI DENGAN AMAN.");
    console.log("   (Tidak ada data yang dimodifikasi / di-insert)");
    console.log("==================================================");
  } catch (err) {
    console.error("\n❌ GAGAL TERHUBUNG KE DATABASE PRODUKSI:");
    console.error("Pesan Error:", err.message);
    if (err.code) console.error("Kode Error :", err.code);
  } finally {
    if (conn) await conn.end();
  }
}

testProductionConnection();

