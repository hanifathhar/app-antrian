import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Endpoint Text-To-Speech (TTS) Bahasa Indonesia
 * Menyajikan stream audio MP3 untuk Smart TV (LG webOS, Samsung Tizen, Android TV, dll)
 * yang tidak memiliki Web Speech API (window.speechSynthesis) bawaan di browser TV.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rawText = searchParams.get("text") || "Nomor antrian";

  // Sanitasi ketat: pastikan kata "loket" tidak pernah berulang (misal "Loket Loket" -> "Loket")
  const text = rawText
    .replace(/\bloket(\s+loket)+/gi, "Loket")
    .replace(/loket-loket/gi, "Loket")
    .replace(/\s+/g, " ")
    .trim();

  try {
    const encodedText = encodeURIComponent(text);
    const googleTtsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=id&client=tw-ob&q=${encodedText}`;

    const res = await fetch(googleTtsUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Referer: "https://translate.google.com/",
      },
    });

    if (!res.ok) {
      throw new Error(`TTS upstream error: ${res.statusText}`);
    }

    const audioBuffer = await res.arrayBuffer();

    return new Response(audioBuffer, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0",
        Pragma: "no-cache",
        Expires: "0",
      },
    });
  } catch (err) {
    console.error("[TTS_PROXY_ERROR]", err);
    return new Response("Gagal memproses audio TTS", { status: 500 });
  }
}

