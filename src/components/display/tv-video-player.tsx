"use client";

import React, { useState, useRef, useEffect } from "react";
import { Play, Pause, Volume2, VolumeX, Maximize, AlertCircle, RefreshCw } from "lucide-react";

interface TVVideoPlayerProps {
  videoId?: string;
  videoUrl?: string;
  isDucking?: boolean;
}

/**
 * Ekstrak ID YouTube dari berbagai macam format URL atau ID mentah
 */
export function extractYouTubeId(urlOrId?: string): string | null {
  if (!urlOrId) return null;
  const clean = urlOrId.trim();

  // Jika sudah berupa ID 11 karakter (misal: "G4im8_n0OoI")
  if (/^[a-zA-Z0-9_-]{11}$/.test(clean)) {
    return clean;
  }

  // Format https://www.youtube.com/watch?v=XXX atau https://youtu.be/XXX
  const match = clean.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|v\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i
  );
  if (match) {
    return match[1];
  }

  return null;
}

/**
 * Cek apakah string merupakan tautan file video lokal / direct MP4/WebM
 */
export function isDirectVideoSource(url?: string): boolean {
  if (!url) return false;
  const clean = url.trim().toLowerCase();
  return (
    clean.startsWith("/uploads/") ||
    clean.endsWith(".mp4") ||
    clean.endsWith(".webm") ||
    clean.endsWith(".ogg") ||
    clean.endsWith(".mov") ||
    clean.endsWith(".mkv") ||
    clean.includes(".mp4?") ||
    clean.startsWith("blob:")
  );
}

export function TVVideoPlayer({
  videoId = "G4im8_n0OoI",
  videoUrl = "",
  isDucking = false,
}: TVVideoPlayerProps) {
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(false); // Audio terbuka tanpa mute secara default
  const [hasError, setHasError] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Tentukan apakah sumber video berupa file direct atau YouTube
  const isDirect = isDirectVideoSource(videoUrl) || isDirectVideoSource(videoId);
  const resolvedDirectUrl = isDirectVideoSource(videoUrl)
    ? videoUrl
    : isDirectVideoSource(videoId)
    ? videoId
    : "";
  const resolvedYouTubeId = !isDirect
    ? extractYouTubeId(videoUrl) || extractYouTubeId(videoId) || "G4im8_n0OoI"
    : null;

  useEffect(() => {
    setHasError(false);
  }, [videoUrl, videoId]);

  // Efek Pemutaran Video Lokal: Putar tanpa mute dan volume penuh saat layar TV dibuka
  useEffect(() => {
    if (isDirect && resolvedDirectUrl && videoRef.current) {
      setHasError(false);
      videoRef.current.load();
      videoRef.current.muted = false;
      videoRef.current.volume = 1.0;
      if (isPlaying) {
        const promise = videoRef.current.play();
        if (promise !== undefined) {
          promise.catch((err) => {
            console.warn("[VIDEO_AUTOPLAY_MUTED_FALLBACK]", err);
            // Fallback kebijakan browser jika autoplay bersuara diblokir sebelum interaksi:
            if (videoRef.current) {
              videoRef.current.muted = true;
              setIsMuted(true);
              videoRef.current.play().catch(() => {});
            }
          });
        }
      } else {
        videoRef.current.pause();
      }
    }
  }, [resolvedDirectUrl, isDirect, isPlaying]);

  // Listener interaksi universal untuk langsung membuka suara penuh jika sempat terblokir browser
  useEffect(() => {
    const handleUnmute = () => {
      setIsMuted(false);
      if (videoRef.current) {
        videoRef.current.muted = false;
        videoRef.current.volume = 1.0;
      }
      if (iframeRef.current && iframeRef.current.contentWindow) {
        try {
          iframeRef.current.contentWindow.postMessage(
            JSON.stringify({ event: "command", func: "unMute", args: [] }),
            "*"
          );
          iframeRef.current.contentWindow.postMessage(
            JSON.stringify({ event: "command", func: "setVolume", args: [100] }),
            "*"
          );
        } catch {
          // Abaikan
        }
      }
    };

    window.addEventListener("click", handleUnmute);
    window.addEventListener("keydown", handleUnmute);
    window.addEventListener("touchstart", handleUnmute);

    return () => {
      window.removeEventListener("click", handleUnmute);
      window.removeEventListener("keydown", handleUnmute);
      window.removeEventListener("touchstart", handleUnmute);
    };
  }, []);

  useEffect(() => {
    if (videoRef.current && !isDucking) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted, isDucking]);

  // Efek Audio Ducking: Matikan total audio video saat pemanggilan berjalan, nyalakan kembali setelah selesai
  useEffect(() => {
    // 1. Ducking pada Video Lokal (HTML5 <video>)
    if (videoRef.current) {
      if (isDucking) {
        // Matikan sementara audio video saat nomor antrian dipanggil
        videoRef.current.muted = true;
        videoRef.current.volume = 0;
      } else {
        // Kembalikan audio video dan hidupkan suara normal (unmuted) setelah pemanggilan selesai
        videoRef.current.muted = false;
        videoRef.current.volume = 1.0;
        setIsMuted(false);
      }
    }

    // 2. Ducking pada Video YouTube (via YouTube iframe postMessage API)
    if (iframeRef.current && iframeRef.current.contentWindow) {
      try {
        if (isDucking) {
          iframeRef.current.contentWindow.postMessage(
            JSON.stringify({ event: "command", func: "mute", args: [] }),
            "*"
          );
        } else {
          iframeRef.current.contentWindow.postMessage(
            JSON.stringify({ event: "command", func: "unMute", args: [] }),
            "*"
          );
          iframeRef.current.contentWindow.postMessage(
            JSON.stringify({
              event: "command",
              func: "setVolume",
              args: [100],
            }),
            "*"
          );
        }
      } catch {
        // Abaikan cross-origin exception
      }
    }
  }, [isDucking]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div
      ref={containerRef}
      style={{
        isolation: "isolate",
        transform: "translateZ(0)",
      }}
      className="relative w-full h-full bg-slate-900 rounded-3xl overflow-hidden border-2 border-white/20 shadow-2xl flex flex-col justify-end group select-none"
    >
      {/* 1. Video Layer (Terkunci mutlak di dalam rounded-3xl) */}
      <div
        style={{
          isolation: "isolate",
          transform: "translateZ(0)",
        }}
        className="absolute inset-0 w-full h-full rounded-3xl overflow-hidden z-0"
      >
        {!hasError ? (
          isDirect && resolvedDirectUrl ? (
            <video
              key={resolvedDirectUrl}
              ref={videoRef}
              autoPlay
              loop
              muted={isDucking ? true : isMuted}
              playsInline
              preload="auto"
              onCanPlay={() => {
                if (videoRef.current && isPlaying) {
                  videoRef.current.muted = isDucking ? true : isMuted;
                  videoRef.current.volume = isDucking ? 0 : 1.0;
                  videoRef.current.play().catch(() => {});
                }
              }}
              onError={(e) => {
                console.warn("[LOCAL_VIDEO_PLAYBACK_WARN]", e);
              }}
              className="w-full h-full object-cover rounded-3xl"
            >
              <source src={resolvedDirectUrl} type="video/mp4" />
              <source src={resolvedDirectUrl} type="video/webm" />
              Browser Smart TV tidak mendukung format video ini.
            </video>
          ) : resolvedYouTubeId ? (
            <iframe
              ref={iframeRef}
              src={`https://www.youtube.com/embed/${resolvedYouTubeId}?enablejsapi=1&autoplay=1&mute=${
                isMuted ? "1" : "0"
              }&loop=1&playlist=${resolvedYouTubeId}&controls=0&modestbranding=1&rel=0`}
              title="Video Informasi Layanan Rumah Sakit"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0 pointer-events-none rounded-3xl scale-105"
              onError={() => setHasError(true)}
            />
          ) : (
            <div className="w-full h-full bg-slate-900 flex items-center justify-center text-slate-500 rounded-3xl">
              Tidak ada sumber video
            </div>
          )
        ) : (
          /* Fallback Poster jika pemutaran video gagal */
          <div className="w-full h-full bg-gradient-to-br from-blue-900 via-slate-900 to-sky-950 flex flex-col items-center justify-center p-8 text-center text-white rounded-3xl">
            <div className="w-20 h-20 rounded-3xl bg-blue-600/20 border border-blue-400/30 flex items-center justify-center text-blue-300 mb-4 shadow-lg">
              <AlertCircle className="w-10 h-10" />
            </div>
            <h3 className="text-2xl font-black mb-2">UPT RSUD Pintu Padang</h3>
            <p className="text-sm text-sky-200 max-w-md mb-4 leading-relaxed">
              Melayani dengan Sepenuh Hati. Silakan perhatikan nomor antrian pada panel di sebelah kanan.
            </p>
            <button
              onClick={() => setHasError(false)}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center space-x-2 transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Muat Ulang Video</span>
            </button>
          </div>
        )}
      </div>

      {/* 2. Center Big Play Button (matching prototype saat video di-pause atau standby) */}
      {!isPlaying && (
        <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
          <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-white/80 text-slate-900 flex items-center justify-center shadow-2xl backdrop-blur-xs pl-1">
            <Play className="w-10 h-10 md:w-12 md:h-12 fill-slate-900" />
          </div>
        </div>
      )}

      {/* 3. Floating Bottom Video Controls Bar matching prototype (0:12 / 3:45 with progress bar) */}
      <div className="relative z-20 px-6 py-4 bg-gradient-to-t from-black/85 via-black/50 to-transparent flex items-center justify-between text-white rounded-b-3xl">
        {/* Left: Pause/Play Button & Timeline */}
        <div className="flex items-center space-x-4 flex-1 max-w-md">
          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center backdrop-blur-xs transition cursor-pointer text-white shrink-0"
            title={isPlaying ? "Jeda Video" : "Putar Video"}
          >
            {isPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 ml-0.5 fill-white" />}
          </button>

          {/* Timeline & Progress Bar matching prototype */}
          <div className="flex items-center space-x-3 text-xs md:text-sm font-medium text-white/90 w-full">
            <span className="shrink-0">0:12 / 3:45</span>
            <div className="flex-1 h-1.5 bg-white/30 rounded-full overflow-visible relative flex items-center">
              <div className="w-1/3 h-full bg-[#0099ff] rounded-full"></div>
              {/* Blue slider thumb matching prototype */}
              <div className="w-3.5 h-3.5 rounded-full bg-[#0099ff] border-2 border-white shadow-md -ml-1"></div>
            </div>
          </div>
        </div>

        {/* Right: Mute & Fullscreen Button */}
        <div className="flex items-center space-x-3 shrink-0 ml-4">
          <button
            type="button"
            onClick={() => setIsMuted(!isMuted)}
            className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center backdrop-blur-xs transition text-white/90 cursor-pointer"
            title={isMuted ? "Bunyikan Suara Video" : "Bisukan Video"}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center backdrop-blur-xs transition text-white/90 cursor-pointer"
            title="Layar Penuh (16:9)"
          >
            <Maximize className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
