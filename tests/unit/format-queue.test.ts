import { describe, it, expect } from "vitest";
import { formatQueueCode, formatCounterLabel } from "@/lib/format-queue";

describe("formatQueueCode", () => {
  it("harus memformat nomor Loket menjadi A1, A2, A10, dst (tanpa '00')", () => {
    expect(formatQueueCode("1", "Loket")).toBe("A1");
    expect(formatQueueCode(2, "Loket")).toBe("A2");
    expect(formatQueueCode("10", "Loket")).toBe("A10");
    expect(formatQueueCode("123", "Loket")).toBe("A123");
  });

  it("harus memformat nomor CS menjadi B1, B2, B10, dst (tanpa '00')", () => {
    expect(formatQueueCode("1", "CS")).toBe("B1");
    expect(formatQueueCode(2, "CS")).toBe("B2");
    expect(formatQueueCode("15", "CS")).toBe("B15");
    expect(formatQueueCode("210", "CS")).toBe("B210");
  });

  it("harus membersihkan leading zeros jika input sebelumnya 001", () => {
    expect(formatQueueCode("001", "Loket")).toBe("A1");
    expect(formatQueueCode("A-008", "Loket")).toBe("A8");
    expect(formatQueueCode("CS-01", "CS")).toBe("B1");
    expect(formatQueueCode("B005", "CS")).toBe("B5");
  });
});

describe("formatCounterLabel", () => {
  it("harus selalu menghasilkan 'Loket' karena hanya ada 1 loket tunggal", () => {
    expect(formatCounterLabel("1")).toBe("Loket");
    expect(formatCounterLabel("Loket 1")).toBe("Loket");
    expect(formatCounterLabel("CS", "CS", "B1")).toBe("Loket");
    expect(formatCounterLabel("1", "CS", "B1")).toBe("Loket");
    expect(formatCounterLabel(null)).toBe("Loket");
  });
});
