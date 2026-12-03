const mysql = require("mysql2/promise");

async function main() {
  const conn = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "!Rw4nsy4h",
    database: "db_simrs",
  });

  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const today = `${year}-${month}-${day}`;

  console.log("Generating 10 queues for date:", today);

  const values = [];
  for (let i = 1; i <= 10; i++) {
    const numStr = String(i).padStart(3, "0");
    const noantrian = `A${numStr}`;
    const minute = String(i * 3).padStart(2, "0");
    const startTime = `08:${minute}:00`;
    values.push([
      "Loket",
      noantrian,
      null,
      today,
      startTime,
      "00:00:00",
      "0",
      "0",
    ]);
  }

  const query =
    "INSERT INTO mlite_antrian_loket (type, noantrian, no_rkm_medis, postdate, start_time, end_time, status, loket) VALUES ?";
  const [result] = await conn.query(query, [values]);
  console.log(
    "INSERT SUCCESS! Affected rows:",
    result.affectedRows,
    "First inserted ID:",
    result.insertId
  );

  const [check] = await conn.query(
    "SELECT kd, noantrian, postdate, status, loket FROM mlite_antrian_loket WHERE postdate = ? ORDER BY kd ASC",
    [today]
  );
  console.log("CURRENT QUEUES FOR TODAY:", check);

  await conn.end();
}

main().catch((err) => {
  console.error("ERROR:", err);
  process.exit(1);
});

