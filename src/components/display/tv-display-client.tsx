"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { TVHeader } from "@/components/display/tv-header";
import { TVVideoPlayer } from "@/components/display/tv-video-player";
import {
  TVQueuePanel,
  ActiveQueueDisplay,
  UpcomingQueueDisplay,
} from "@/components/display/tv-queue-panel";
import { TVRunningText } from "@/components/display/tv-running-text";
import { displayAudioEngine } from "@/components/display/audio-engine";
import { Volume2, WifiOff } from "lucide-react";

export interface TVDisplayInitialData {
  deviceCode: string;
  hospitalName: string;
  hospitalSubtitle: string;
  videoId: string;
  videoUrl: string;
  videoType: string;
  runningText: string;
  activeQueue: ActiveQueueDisplay | null;
  upcomingQueues: UpcomingQueueDisplay[];
}

export function TVDisplayClient({
  deviceCode,
  initialData,
}: {
  deviceCode: string;
  initialData: TVDisplayInitialData;
}) {
  const [activeQueue, setActiveQueue] = useState<ActiveQueueDisplay | null>(
    initialData.activeQueue
  );
  const [upcomingQueues, setUpcomingQueues] = useState<UpcomingQueueDisplay[]>(
    initialData.upcomingQueues
  );
  const [hospitalName, setHospitalName] = useState<string>(
    initialData.hospitalName
  );
  const [hospitalSubtitle, setHospitalSubtitle] = useState<string>(
    initialData.hospitalSubtitle
  );
  const [videoId, setVideoId] = useState<string>(initialData.videoId);
  const [videoUrl, setVideoUrl] = useState<string>(initialData.videoUrl);
  const [runningText, setRunningText] = useState<string>(initialData.runningText);

  const [isAudioUnlocked, setIsAudioUnlocked] = useState<boolean>(false);
  const [isConnected, setIsConnected] = useState<boolean>(true);
  const [isDucking, setIsDucking] = useState<boolean>(false);

  // Set deduplikasi untuk mencegah looping atau pemutaran ulang suara event yang sama
  const processedEventIdsRef = useRef<Set<string>>(new Set());

  // Inisialisasi callKey awal agar tidak memutar antrian yang sudah ada sebelum display dimuat
  useEffect(() => {
    if (initialData.activeQueue?.callKey) {
      processedEventIdsRef.current.add(initialData.activeQueue.callKey);
    }
  }, [initialData.activeQueue?.callKey]);

  // Buka lock audio secara otomatis saat tombol remote Smart TV atau layar disentuh/diklik
  const handleUnlockAudio = useCallback(() => {
    displayAudioEngine.playUnlockChime();
    setIsAudioUnlocked(true);
  }, []);

  useEffect(() => {
    // Listener interaksi universal untuk Smart TV (remote control tombol apa pun atau klik)
    const onUserInteraction = () => {
      handleUnlockAudio();
    };

    window.addEventListener("click", onUserInteraction);
    window.addEventListener("keydown", onUserInteraction);
    window.addEventListener("touchstart", onUserInteraction);

    return () => {
      window.removeEventListener("click", onUserInteraction);
      window.removeEventListener("keydown", onUserInteraction);
      window.removeEventListener("touchstart", onUserInteraction);
    };
  }, [handleUnlockAudio]);

  // Pastikan antrean audio bersih & coba buka audio secara langsung saat display dimuat
  useEffect(() => {
    displayAudioEngine.clearQueue();
    const unlocked = displayAudioEngine.unlockAudio();
    if (unlocked) {
      setIsAudioUnlocked(true);
    }
    return () => {
      displayAudioEngine.clearQueue();
    };
  }, []);

  /**
   * Listener Audio Ducking: Otomatis kecilkan volume video TV sebelum pemanggilan
   * dan kembalikan volume normal setelah pengucapan nomor antrian selesai.
   */
  useEffect(() => {
    const unsubStart = displayAudioEngine.onStart(() => setIsDucking(true));
    const unsubEnd = displayAudioEngine.onEnd(() => setIsDucking(false));
    return () => {
      unsubStart();
      unsubEnd();
    };
  }, []);

  /**
   * Sinkronisasi data berkala dari server (fallback polling cepat 2.5 detik)
   * Berfungsi sebagai jaminan utama jika koneksi SSE tidak didukung peramban Smart TV.
   */
  const fetchState = useCallback(async () => {
    try {
      const res = await fetch(`/api/display/${deviceCode}/state`);
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          const data = json.data;
          if (data.hospital?.name) setHospitalName(data.hospital.name);
          if (data.hospital?.subtitle) setHospitalSubtitle(data.hospital.subtitle);
          if (data.video?.videoId) setVideoId(data.video.videoId);
          if (data.video?.videoUrl) setVideoUrl(data.video.videoUrl);
          if (data.runningText) setRunningText(data.runningText);

          if (data.activeQueue) {
            const incomingCallKey = data.activeQueue.callKey;
            const isNewCall =
              incomingCallKey && !processedEventIdsRef.current.has(incomingCallKey);

            // Cek usia panggilan (jika panggilan terjadi kurang dari 25 detik yang lalu)
            const callTime = data.activeQueue.lastCalledAt
              ? new Date(data.activeQueue.lastCalledAt).getTime()
              : Date.now();
            const isFresh = Math.abs(Date.now() - callTime) < 25000;

            if (isNewCall) {
              processedEventIdsRef.current.add(incomingCallKey);

              // Jika ini panggilan/panggilan ulang baru, aktifkan kedip dan bunyikan audio di Smart TV
              if (isFresh) {
                setActiveQueue({
                  noantrian: data.activeQueue.noantrian,
                  loket: data.activeQueue.loket,
                  isPulsing: true,
                });

                displayAudioEngine.enqueue({
                  noantrian: data.activeQueue.noantrian,
                  loket: data.activeQueue.loket,
                  callKey: incomingCallKey,
                });

                setTimeout(() => {
                  setActiveQueue((prev) =>
                    prev ? { ...prev, isPulsing: false } : null
                  );
                }, 3000);
              } else {
                setActiveQueue({
                  noantrian: data.activeQueue.noantrian,
                  loket: data.activeQueue.loket,
                  isPulsing: false,
                });
              }
            } else {
              setActiveQueue((prev) => ({
                noantrian: data.activeQueue.noantrian,
                loket: data.activeQueue.loket,
                isPulsing: prev?.isPulsing || false,
              }));
            }
          } else {
            setActiveQueue(null);
          }

          if (Array.isArray(data.upcomingQueues)) {
            setUpcomingQueues(data.upcomingQueues);
          }
        }
      }
      setIsConnected(true);
    } catch {
      setIsConnected(false);
    }
  }, [deviceCode]);

  useEffect(() => {
    // Polling setiap 2.5 detik agar respon panggilan ulang sangat cepat di Smart TV
    const pollInterval = setInterval(fetchState, 2500);
    return () => clearInterval(pollInterval);
  }, [fetchState]);

  /**
   * Real-Time Server-Sent Events (SSE) Listener
   */
  useEffect(() => {
    let eventSource: EventSource | null = null;

    const setupSSE = () => {
      try {
        eventSource = new EventSource(`/api/display/${deviceCode}/events`);

        eventSource.onopen = () => {
          setIsConnected(true);
        };

        eventSource.onerror = () => {
          setIsConnected(false);
        };

        eventSource.addEventListener("queue", (e) => {
          try {
            const eventData = JSON.parse(e.data);
            if (eventData.eventType === "CALLED" || eventData.eventType === "RECALLED") {
              // Update kartu aktif dan picu animasi kedip highlight
              setActiveQueue({
                noantrian: eventData.noantrian,
                loket: eventData.loket,
                isPulsing: true,
              });

              // DEDUPLIKASI KETAT AUDIO MENGGUNAKAN CALLKEY & EVENTID
              const callKey =
                eventData.callKey || `call_${eventData.kd}_${eventData.callCount || 1}`;
              const eventId = eventData.id;
              const eventTimestamp = eventData.timestamp
                ? new Date(eventData.timestamp).getTime()
                : Date.now();
              const isStale = Math.abs(Date.now() - eventTimestamp) > 10000;
              const alreadyPlayed =
                processedEventIdsRef.current.has(callKey) ||
                (eventId && processedEventIdsRef.current.has(eventId));

              if (!alreadyPlayed && !isStale) {
                processedEventIdsRef.current.add(callKey);
                if (eventId) {
                  processedEventIdsRef.current.add(eventId);
                }

                // Putar lonceng ding-dong & lafalkan nomor antrian hanya untuk event LIVE baru
                displayAudioEngine.enqueue({
                  noantrian: eventData.noantrian,
                  loket: eventData.loket,
                  callKey,
                });
              }

              // Hilangkan highlight setelah 3 detik
              setTimeout(() => {
                setActiveQueue((prev) => (prev ? { ...prev, isPulsing: false } : null));
              }, 3000);

              // Segera perbarui daftar antrian berikutnya
              fetchState();
            } else if (eventData.eventType === "COMPLETED") {
              fetchState();
            }
          } catch (err) {
            console.error("[SSE_EVENT_PARSE_ERROR]", err);
          }
        });
      } catch {
        setIsConnected(false);
      }
    };

    setupSSE();

    return () => {
      if (eventSource) eventSource.close();
    };
  }, [deviceCode, fetchState]);

  return (
    <div
      onClick={!isAudioUnlocked ? handleUnlockAudio : undefined}
      className="w-screen h-screen overflow-hidden bg-gradient-to-b from-[#004bb3] via-[#0284c7] to-[#0059b3] flex flex-col justify-between font-sans select-none relative cursor-default"
    >
      {/* Decorative Wave Shapes Background matching prototype */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        {/* Top Wave Graphic */}
        <svg
          className="absolute top-0 left-0 w-full opacity-35"
          viewBox="0 0 1440 320"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            fill="#38bdf8"
            fillOpacity="0.4"
            d="M0,160L48,176C96,192,192,224,288,213.3C384,203,480,149,576,149.3C672,149,768,203,864,224C960,245,1056,235,1152,202.7C1248,171,1344,117,1392,90.7L1440,64L1440,0L1392,0C1344,0,1248,0,1152,0C1056,0,960,0,864,0C768,0,672,0,576,0C480,0,384,0,288,0C192,0,96,0,48,0L0,0Z"
          />
          <path
            fill="#bae6fd"
            fillOpacity="0.25"
            d="M0,96L60,117.3C120,139,240,181,360,186.7C480,192,600,160,720,133.3C840,107,960,85,1080,101.3C1200,117,1320,171,1380,197.3L1440,224L1440,0L1380,0C1320,0,1200,0,1080,0C960,0,840,0,720,0C600,0,480,0,360,0C240,0,120,0,60,0L0,0Z"
          />
        </svg>

        {/* Bottom Ambient Glow */}
        <div className="absolute bottom-0 inset-x-0 h-40 bg-gradient-to-t from-blue-900/40 to-transparent" />
      </div>

      {/* 1. Header Display TV matching prototype */}
      <TVHeader
        hospitalName={hospitalName}
        hospitalSubtitle={hospitalSubtitle}
      />

      {/* 2. Main 16:9 Composition (70% Video : 30% Queue Panel) */}
      <main className="flex-1 px-8 py-4 grid grid-cols-12 gap-6 min-h-0 items-stretch overflow-hidden relative z-10">
        {/* Left 70%: Video Player Edukasi Rumah Sakit (Span 8) */}
        <section className="col-span-8 md:col-span-8 lg:col-span-8 h-full min-h-0 overflow-hidden rounded-3xl relative">
          <TVVideoPlayer videoId={videoId} videoUrl={videoUrl} isDucking={isDucking} />
        </section>

        {/* Right 30%: Panel Antrian Raksasa (Span 4) */}
        <section className="col-span-4 md:col-span-4 lg:col-span-4 h-full min-h-0 overflow-hidden relative">
          <TVQueuePanel
            activeQueue={activeQueue}
            upcomingQueues={upcomingQueues}
          />
        </section>
      </main>

      {/* 3. Footer Running Text matching prototype */}
      <TVRunningText text={runningText} />

      {/* Autoplay Audio Unlock Banner Prompt (if not yet interacted) */}
      {!isAudioUnlocked && (
        <div
          onClick={handleUnlockAudio}
          className="absolute top-20 right-8 z-50 bg-amber-400 hover:bg-amber-500 text-slate-900 px-5 py-3 rounded-2xl font-black text-xs md:text-sm shadow-2xl flex items-center space-x-2.5 cursor-pointer animate-bounce transition border-2 border-white"
        >
          <Volume2 className="w-5 h-5 text-slate-950" />
          <span>Tekan OK / Klik Layar untuk Mengaktifkan Suara TV</span>
        </div>
      )}

      {/* Disconnected Warning Badge */}
      {!isConnected && (
        <div className="absolute top-20 left-8 z-50 bg-rose-600 text-white px-4 py-2 rounded-xl font-bold text-xs shadow-lg flex items-center space-x-2">
          <WifiOff className="w-4 h-4" />
          <span>Jaringan Terputus &mdash; Menghubungkan ulang...</span>
        </div>
      )}
    </div>
  );
}

