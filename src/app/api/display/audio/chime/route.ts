export const dynamic = "force-dynamic";

/**
 * Menghasilkan file audio WAV lonceng ding-dong dua nada (Chime)
 * Nada 1: C#5 (554.37 Hz)
 * Nada 2: A4 (440.00 Hz)
 * Standar kompatibel 100% untuk semua browser Smart TV tanpa Web Audio Synthesizer.
 */
function generateChimeWav(): Buffer {
  const sampleRate = 44100;
  const duration = 1.4; // 1.4 detik total
  const numSamples = Math.floor(sampleRate * duration);
  const dataSize = numSamples * 2; // 16-bit = 2 bytes per sample

  const buffer = Buffer.alloc(44 + dataSize);

  // RIFF Header
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);

  // Sub-chunk 1 "fmt "
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // Audio format 1 = PCM
  buffer.writeUInt16LE(1, 22); // Num channels = 1 (Mono)
  buffer.writeUInt32LE(sampleRate, 24); // Sample rate
  buffer.writeUInt32LE(sampleRate * 2, 28); // Byte rate (sampleRate * numChannels * bitsPerSample/8)
  buffer.writeUInt16LE(2, 32); // Block align
  buffer.writeUInt16LE(16, 34); // Bits per sample

  // Sub-chunk 2 "data"
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  // Generate Samples
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let sample = 0;

    // Nada 1: 554.37 Hz (mulai t=0 s/d 0.7s)
    if (t >= 0 && t < 0.7) {
      const envelope = Math.exp(-4 * t);
      sample += 0.5 * Math.sin(2 * Math.PI * 554.37 * t) * envelope;
    }

    // Nada 2: 440.00 Hz (mulai t=0.3 s/d 1.4s)
    if (t >= 0.3) {
      const t2 = t - 0.3;
      const envelope = Math.exp(-3 * t2);
      sample += 0.55 * Math.sin(2 * Math.PI * 440.0 * t2) * envelope;
    }

    // Clamp ke range 16-bit [-32768, 32767]
    const clamped = Math.max(-1, Math.min(1, sample));
    const int16 = Math.floor(clamped * 32767);
    buffer.writeInt16LE(int16, 44 + i * 2);
  }

  return buffer;
}

const chimeCache = generateChimeWav();

export async function GET() {
  return new Response(new Uint8Array(chimeCache), {
    headers: {
      "Content-Type": "audio/wav",
      "Cache-Control": "public, max-age=604800, immutable",
    },
  });
}

