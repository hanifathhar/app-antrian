/**
 * Audio Engine for Smart TV Display
 * Menggunakan Web Audio API synthesizer untuk lonceng ding-dong (tanpa dependensi berkas eksternal)
 * dan Web Speech API (ID-ID) untuk pelafalan suara nomor antrian dan loket.
 * Dilengkapi Audio Playback Queue (FIFO) agar pemanggilan berdekatan tidak saling tumpang tindih.
 */

import { formatQueueCode, formatCounterLabel } from "@/lib/format-queue";

export interface AudioAnnouncement {
  noantrian: string;
  loket: string;
  callKey?: string;
}

export type AudioLifecycleCallback = () => void;

const DIGIT_SPEECH_MAP: Record<string, string> = {
  "0": "kosong",
  "1": "satu",
  "2": "dua",
  "3": "tiga",
  "4": "empat",
  "5": "lima",
  "6": "enam",
  "7": "tujuh",
  "8": "delapan",
  "9": "sembilan",
};

/**
 * Memformat nomor antrian agar dibaca dengan jeda jelas antara huruf dan angka.
 * Mengonversi digit ke teks fonetik agar artikulasi Web Speech konsisten.
 * Contoh:
 * - "A003"  -> "A, , kosong kosong tiga" (jeda tegas antara huruf A dan 003)
 * - "A-008" -> "A, , kosong kosong delapan"
 * - "B12"   -> "B, , satu dua"
 * - "005"   -> "kosong kosong lima"
 */
export function formatQueueNumberForSpeech(noantrian: string): string {
  const clean = noantrian.trim();
  // Pisahkan huruf awalan (prefix) dan sisa digit angka
  const match = clean.match(/^([A-Za-z]+)?[-_\s]*(.+)$/);

  if (match) {
    const prefix = match[1] ? match[1].toUpperCase() : "";
    const rest = match[2] || "";

    const formattedDigits = rest
      .split("")
      .map((char) => {
        if (char === "-") return "";
        return DIGIT_SPEECH_MAP[char] || char;
      })
      .filter(Boolean)
      .join(" ");

    if (prefix) {
      // Tanda koma ganda ", ," memberikan jeda hening alami pada Web Speech API
      return `${prefix}, , ${formattedDigits}`;
    }
    return formattedDigits;
  }

  return clean.split("").join(" ");
}

class DisplayAudioEngine {
  private queue: AudioAnnouncement[] = [];
  private isPlaying = false;
  private audioCtx: AudioContext | null = null;
  private isUnlocked = false;
  private onStartListeners: Set<AudioLifecycleCallback> = new Set();
  private onEndListeners: Set<AudioLifecycleCallback> = new Set();
  private lastAnnouncedCallKey = "";
  private lastAnnouncedTime = 0;

  /**
   * Daftarkan listener saat pemanggilan suara antrian dimulai (misal untuk mengecilkan volume video / ducking)
   */
  onStart(cb: AudioLifecycleCallback): () => void {
    this.onStartListeners.add(cb);
    return () => this.onStartListeners.delete(cb);
  }

  /**
   * Daftarkan listener saat pemanggilan suara antrian selesai (misal untuk mengembalikan volume video semula)
   */
  onEnd(cb: AudioLifecycleCallback): () => void {
    this.onEndListeners.add(cb);
    return () => this.onEndListeners.delete(cb);
  }

  constructor() {
    // Otomatis pasang listener interaksi pertama pada window jika di browser
    if (typeof window !== "undefined") {
      const autoUnlock = () => {
        this.unlockAudio();
        window.removeEventListener("click", autoUnlock);
        window.removeEventListener("keydown", autoUnlock);
        window.removeEventListener("touchstart", autoUnlock);
      };
      window.addEventListener("click", autoUnlock, { once: true });
      window.addEventListener("keydown", autoUnlock, { once: true });
      window.addEventListener("touchstart", autoUnlock, { once: true });
    }
  }

  /**
   * Menginisialisasi & membuka lock AudioContext setelah ada interaksi pengguna
   */
  unlockAudio(): boolean {
    try {
      if (typeof window === "undefined") return false;

      if (!this.audioCtx) {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioContextClass) {
          this.audioCtx = new AudioContextClass();
        }
      }

      if (this.audioCtx && this.audioCtx.state === "suspended") {
        this.audioCtx.resume();
      }

      // Pastikan speechSynthesis dalam kondisi resume (tidak paused)
      if ("speechSynthesis" in window && window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }

      this.isUnlocked = true;
      return true;
    } catch (err) {
      console.warn("[AUDIO_UNLOCK_FAILED]", err);
      return false;
    }
  }

  /**
   * Mainkan lonceng singkat sebagai konfirmasi bahwa speaker Smart TV telah aktif
   */
  playUnlockChime() {
    this.unlockAudio();
    if (typeof Audio !== "undefined") {
      try {
        const audio = new Audio("/api/display/audio/chime");
        audio.volume = 0.4;
        audio.play().catch(() => {});
      } catch {
        // Abaikan
      }
    }
  }

  get isAudioUnlocked(): boolean {
    return this.isUnlocked;
  }

  /**
   * Menghasilkan suara lonceng ding-dong dua nada (chime)
   * Mengutamakan HTML5 Audio element (/api/display/audio/chime) agar 100% kompatibel dengan Smart TV.
   * Fallback ke Web Audio API Synthesizer jika diperlukan.
   */
  private async playChime(): Promise<void> {
    if (typeof window === "undefined") return;

    // Prioritas 1: Mainkan via HTML5 Audio Element (Kompatibel 100% Smart TV LG, Samsung, Android TV)
    if (typeof Audio !== "undefined") {
      try {
        const audio = new Audio("/api/display/audio/chime");
        audio.preload = "auto";
        await new Promise<void>((resolve) => {
          const timer = setTimeout(() => resolve(), 1800);
          audio.onended = () => {
            clearTimeout(timer);
            resolve();
          };
          audio.onerror = () => {
            clearTimeout(timer);
            resolve();
          };
          audio.play().catch(() => {
            clearTimeout(timer);
            resolve();
          });
        });
        return;
      } catch {
        // Fallback ke Web Audio Synthesizer di bawah jika Audio element gagal
      }
    }

    if (!this.audioCtx) {
      this.unlockAudio();
    }

    if (!this.audioCtx) return;

    if (this.audioCtx.state === "suspended") {
      try {
        await this.audioCtx.resume();
      } catch {
        // Lanjutkan
      }
    }

    return new Promise((resolve) => {
      try {
        const now = this.audioCtx!.currentTime;

        // Nada Pertama (554.37 Hz - C#5)
        const osc1 = this.audioCtx!.createOscillator();
        const gain1 = this.audioCtx!.createGain();
        osc1.type = "sine";
        osc1.frequency.setValueAtTime(554.37, now);
        gain1.gain.setValueAtTime(0.35, now);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
        osc1.connect(gain1);
        gain1.connect(this.audioCtx!.destination);
        osc1.start(now);
        osc1.stop(now + 0.6);

        // Nada Kedua (440.0 Hz - A4)
        const osc2 = this.audioCtx!.createOscillator();
        const gain2 = this.audioCtx!.createGain();
        osc2.type = "sine";
        osc2.frequency.setValueAtTime(440.0, now + 0.3);
        gain2.gain.setValueAtTime(0.35, now + 0.3);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
        osc2.connect(gain2);
        gain2.connect(this.audioCtx!.destination);
        osc2.start(now + 0.3);
        osc2.stop(now + 1.1);

        setTimeout(resolve, 1200);
      } catch {
        resolve();
      }
    });
  }

  /**
   * Melafalkan teks nomor antrian dan loket.
   * Mengutamakan HTML5 Audio Streaming (/api/display/audio/speech) yang didukung 100% oleh semua Smart TV.
   * Fallback ke Web Speech API jika browser memilikinya.
   */
  private async speak(text: string): Promise<void> {
    if (typeof window === "undefined") return;

    // Prioritas 1: HTML5 Audio Stream dari Server TTS (Bekerja sempurna di Smart TV yang tidak punya Web Speech API)
    if (typeof Audio !== "undefined") {
      try {
        const cleanText = text
          .replace(/\bloket(\s+loket)+/gi, "Loket")
          .replace(/loket-loket/gi, "Loket")
          .replace(/\s+/g, " ")
          .trim();
        const speechUrl = `/api/display/audio/speech?text=${encodeURIComponent(cleanText)}&_t=${Date.now()}`;
        const audio = new Audio(speechUrl);
        audio.preload = "auto";

        const played = await new Promise<boolean>((resolve) => {
          // Safety timeout 12 detik
          const timer = setTimeout(() => resolve(false), 12000);
          audio.onended = () => {
            clearTimeout(timer);
            resolve(true);
          };
          audio.onerror = () => {
            clearTimeout(timer);
            resolve(false);
          };
          audio.play().catch(() => {
            clearTimeout(timer);
            resolve(false);
          });
        });

        if (played) return;
      } catch {
        // Fallback ke Web Speech API di bawah
      }
    }

    // Prioritas 2: Fallback ke Web Speech API bawaan jika peramban mendukungnya
    return new Promise((resolve) => {
      if (!("speechSynthesis" in window)) {
        return resolve();
      }

      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }

        window.speechSynthesis.cancel();

        setTimeout(() => {
          try {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = "id-ID";
            utterance.rate = 0.85;
            utterance.pitch = 1.0;

            const voices = window.speechSynthesis.getVoices();
            if (voices.length > 0) {
              const idVoice = voices.find(
                (v) => v.lang.includes("id") || v.lang.includes("ID")
              );
              if (idVoice) utterance.voice = idVoice;
            }

            let resolved = false;
            const finish = () => {
              if (!resolved) {
                resolved = true;
                resolve();
              }
            };

            utterance.onend = finish;
            utterance.onerror = () => finish();
            setTimeout(finish, 10000);

            window.speechSynthesis.speak(utterance);

            if (window.speechSynthesis.paused) {
              window.speechSynthesis.resume();
            }
          } catch {
            resolve();
          }
        }, 50);
      } catch {
        resolve();
      }
    });
  }

  /**
   * Mengosongkan seluruh antrean pemutaran audio dan membatalkan pemanggilan aktif
   */
  clearQueue() {
    this.queue = [];
    this.isPlaying = false;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Abaikan
      }
    }
    // Pulihkan volume listener jika ada ducking yang tertinggal
    this.onEndListeners.forEach((cb) => {
      try {
        cb();
      } catch {
        // Abaikan
      }
    });
  }

  /**
   * Menambahkan pemanggilan ke antrean pemutaran audio (FIFO) dengan perlindungan deduplikasi
   */
  enqueue(announcement: AudioAnnouncement) {
    const key =
      announcement.callKey || `${announcement.noantrian}_${announcement.loket}`;
    const now = Date.now();

    // 1. Abaikan panggilan yang sama jika tiba dalam interval kurang dari 6 detik
    if (this.lastAnnouncedCallKey === key && now - this.lastAnnouncedTime < 6000) {
      return;
    }

    // 2. Abaikan jika panggilan yang sama sudah mengantre di queue
    const isAlreadyQueued = this.queue.some(
      (q) =>
        (q.callKey && q.callKey === announcement.callKey) ||
        (q.noantrian === announcement.noantrian && q.loket === announcement.loket)
    );
    if (isAlreadyQueued) {
      return;
    }

    this.lastAnnouncedCallKey = key;
    this.lastAnnouncedTime = now;

    // Batasi panjang antrean maksimal 3 agar tidak menumpuk panggilan berlebihan
    if (this.queue.length >= 3) {
      this.queue.shift(); // Buang antrean tertua jika ada antrean menumpuk
    }
    this.queue.push(announcement);
    this.processQueue();
  }

  private async processQueue() {
    if (this.isPlaying || this.queue.length === 0) return;

    this.isPlaying = true;
    const item = this.queue.shift();

    if (item) {
      try {
        // Beri tahu listener (Duck video volume down sebelum pemanggilan dimulai)
        this.onStartListeners.forEach((cb) => {
          try {
            cb();
          } catch (err) {
            console.warn("[AUDIO_LISTENER_START_ERROR]", err);
          }
        });

        // 1. Putar Chime Ding-Dong
        await this.playChime();

        // 2. Lafalkan nomor antrian dan tujuan tunggal "Loket"
        const isCS =
          item.noantrian.toUpperCase().startsWith("B") ||
          item.noantrian.toUpperCase().startsWith("CS");
        const formattedCode = formatQueueCode(item.noantrian, isCS ? "CS" : "Loket");

        const speechText = `Nomor antrian... ${formatQueueNumberForSpeech(
          formattedCode
        )}... silakan menuju Loket.`;

        await this.speak(speechText);
      } catch (err) {
        console.error("[AUDIO_PLAYBACK_ERROR]", err);
      } finally {
        // Beri tahu listener (Restore video volume up setelah pemanggilan selesai)
        this.onEndListeners.forEach((cb) => {
          try {
            cb();
          } catch (err) {
            console.warn("[AUDIO_LISTENER_END_ERROR]", err);
          }
        });
      }
    }

    this.isPlaying = false;
    // Lanjutkan ke antrean berikutnya jika ada
    if (this.queue.length > 0) {
      setTimeout(() => this.processQueue(), 500);
    }
  }
}

export const displayAudioEngine = new DisplayAudioEngine();

