import { describe, it, expect } from "vitest";
import { formatQueueNumberForSpeech } from "@/components/display/audio-engine";

describe("formatQueueNumberForSpeech", () => {
  it("harus memberikan jeda terpisah antara huruf A dan angka 003", () => {
    const result = formatQueueNumberForSpeech("A003");
    expect(result).toBe("A, , kosong kosong tiga");
  });

  it("harus memformat nomor dengan tanda strip seperti A-008", () => {
    const result = formatQueueNumberForSpeech("A-008");
    expect(result).toBe("A, , kosong kosong delapan");
  });

  it("harus menangani nomor tanpa awalan huruf seperti 005", () => {
    const result = formatQueueNumberForSpeech("005");
    expect(result).toBe("kosong kosong lima");
  });

  it("harus menangani prefix multihuruf seperti CS01", () => {
    const result = formatQueueNumberForSpeech("CS01");
    expect(result).toBe("CS, , kosong satu");
  });

  it("harus menangani nomor antrian B12", () => {
    const result = formatQueueNumberForSpeech("B12");
    expect(result).toBe("B, , satu dua");
  });
});

