"use client";

import React, { useState, useEffect } from "react";
import { Calendar } from "lucide-react";

interface TVHeaderProps {
  hospitalName?: string;
  hospitalSubtitle?: string;
}

export function TVHeader({
  hospitalName = "RSUD Tapanuli Selatan",
  hospitalSubtitle = "Rumah Sakit Umum Daerah",
}: TVHeaderProps) {
  const [timeStr, setTimeStr] = useState<string>("10:24");
  const [dateStr, setDateStr] = useState<string>("Selasa, 21 Januari 2026");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })
      );
      setDateStr(
        now.toLocaleDateString("id-ID", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      );
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="relative z-10 px-8 pt-5 pb-4 flex items-center justify-between text-white">
      {/* Left: Branding & Hospital Name matching prototype */}
      <div className="flex items-center space-x-4">
        {/* White Rounded Cross Icon matching prototype */}
        <div className="w-13 h-13 rounded-2xl bg-white text-[#0052cc] flex items-center justify-center font-black text-4xl shadow-md shrink-0">
          +
        </div>
        <div>
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-extrabold tracking-tight text-white drop-shadow-sm leading-tight">
            {hospitalName}
          </h1>
          <p className="text-sm md:text-base font-medium text-sky-100 tracking-wide">
            {hospitalSubtitle}
          </p>
        </div>
      </div>

      {/* Right: Date & Giant Sans Clock matching prototype */}
      <div className="flex flex-col items-end text-right">
        {/* Date Row with Calendar Icon */}
        <div className="flex items-center space-x-2 text-white/95 text-sm md:text-base font-semibold drop-shadow-sm mb-0.5">
          <Calendar className="w-4 h-4 md:w-5 md:h-5 text-white" />
          <span>{dateStr}</span>
        </div>

        {/* Giant Sans Digital Clock matching prototype (No seconds, bold sans-serif) */}
        <div>
          <span className="font-sans text-5xl md:text-6xl font-black text-white tracking-tight drop-shadow-md leading-none">
            {timeStr}
          </span>
        </div>
      </div>
    </header>
  );
}
