"use client";

import React from "react";

interface TVRunningTextProps {
  text?: string;
}

export function TVRunningText({
  text = "Selamat datang di RSUD Tapanuli Selatan  |  Silakan tunggu nomor antrian Anda dipanggil.",
}: TVRunningTextProps) {
  return (
    <footer className="relative z-10 bg-[#006bd6] text-white px-8 py-3.5 flex items-center space-x-5 shadow-lg select-none overflow-hidden border-t border-white/20">
      {/* Circular (i) Information Icon matching prototype */}
      <div className="shrink-0 flex items-center justify-center">
        <div className="w-8 h-8 rounded-full bg-white text-[#006bd6] flex items-center justify-center font-serif font-black text-lg shadow-sm">
          i
        </div>
      </div>

      {/* Marquee Running Text matching prototype */}
      <div className="flex-1 overflow-hidden relative">
        <div className="inline-block whitespace-nowrap animate-marquee font-bold text-base md:text-lg tracking-wide text-white drop-shadow-sm">
          {text} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&bull;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; {text}
        </div>
      </div>
    </footer>
  );
}
