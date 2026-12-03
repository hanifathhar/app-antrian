"use client";

import React, { useState, useEffect } from "react";
import { Calendar, Clock, Wifi, WifiOff } from "lucide-react";

interface OperatorHeaderProps {
  title?: string;
  subtitle?: string;
  isConnected?: boolean;
}

export function OperatorHeader({
  title = "Dashboard Operator",
  subtitle = "Loket Pendaftaran",
  isConnected = true,
}: OperatorHeaderProps) {
  const [currentTime, setCurrentTime] = useState<string>("");
  const [currentDate, setCurrentDate] = useState<string>("");

  useEffect(() => {
    const updateDateTime = () => {
      const now = new Date();
      // Format Jam: HH:mm:ss
      setCurrentTime(
        now.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        })
      );
      // Format Tanggal: Hari, DD Bln YYYY
      setCurrentDate(
        now.toLocaleDateString("id-ID", {
          weekday: "long",
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      );
    };

    updateDateTime();
    const interval = setInterval(updateDateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="bg-white border-b border-slate-200 px-8 py-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-sm">
      {/* Title & Subtitle */}
      <div>
        <h2 className="text-2xl font-black text-slate-800 tracking-tight leading-snug">
          {title}
        </h2>
        <p className="text-sm font-semibold text-slate-500">{subtitle}</p>
      </div>

      {/* Badges: Date, Time & Connection */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Date Badge */}
        <div className="flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold shadow-xs">
          <Calendar className="w-4 h-4 text-blue-600" />
          <span>{currentDate || "Memuat tanggal..."}</span>
        </div>

        {/* Time Badge (Live Digital Clock) */}
        <div className="flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs font-black tracking-wider shadow-xs">
          <Clock className="w-4 h-4 text-blue-600 animate-pulse" />
          <span className="font-mono text-sm">{currentTime || "--:--:--"}</span>
        </div>

        {/* Connection Status Badge */}
        <div
          className={`flex items-center space-x-2 px-3 py-1.5 rounded-full text-xs font-bold border transition ${
            isConnected
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : "bg-amber-50 text-amber-700 border-amber-200 animate-pulse"
          }`}
        >
          {isConnected ? (
            <>
              <Wifi className="w-3.5 h-3.5 text-emerald-600" />
              <span>Online</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-amber-600" />
              <span>Offline</span>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

