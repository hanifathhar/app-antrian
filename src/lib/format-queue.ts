/**
 * Format nomor antrian sesuai spesifikasi:
 * - A = Loket (contoh: A1, A2, A10, dst., tanpa '00')
 * - B = CS (contoh: B1, B2, B10, dst., tanpa '00')
 */
export function formatQueueCode(
  noantrian: string | number | undefined | null,
  type?: string
): string {
  if (noantrian === undefined || noantrian === null || noantrian === "") {
    return "";
  }

  const rawStr = String(noantrian).trim();

  // Tentukan prefix: B untuk Customer Service (CS), A untuk Loket Pendaftaran
  const isCS =
    (type && type.toUpperCase() === "CS") ||
    rawStr.toUpperCase().startsWith("B") ||
    rawStr.toUpperCase().startsWith("CS");

  const prefix = isCS ? "B" : "A";

  // Ekstrak digit angka murni dari string
  const numericMatch = rawStr.match(/\d+/);
  if (!numericMatch) {
    return rawStr;
  }

  const numVal = parseInt(numericMatch[0], 10);

  // Tanpa zero-padding ('00'): langsung A1, A2, B1, B2, A10, dst.
  return `${prefix}${numVal}`;
}

/**
 * Format nama loket:
 * Hanya ada 1 loket pelayanan tunggal yaitu "Loket" (tanpa angka 1, tidak ada loket CS).
 * Seluruh pemanggilan baik antrian A maupun B diarahkan menuju "Loket".
 */
export function formatCounterLabel(
  _loket?: string | null,
  _type?: string,
  _noantrian?: string | null
): string {
  return "Loket";
}
