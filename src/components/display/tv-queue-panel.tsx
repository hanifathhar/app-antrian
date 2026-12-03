"use client";

import React from "react";
import { UserCheck } from "lucide-react";
import { formatQueueCode, formatCounterLabel } from "@/lib/format-queue";

export interface ActiveQueueDisplay {
  noantrian: string;
  loket: string;
  isPulsing?: boolean;
  callKey?: string;
  callCount?: number;
  lastCalledAt?: string;
}

export interface UpcomingQueueDisplay {
  noantrian: string;
  loket: string;
}

interface TVQueuePanelProps {
  activeQueue: ActiveQueueDisplay | null;
  upcomingQueues: UpcomingQueueDisplay[];
}

export function TVQueuePanel({
  activeQueue,
  upcomingQueues,
}: TVQueuePanelProps) {
  return (
    <div className="w-full h-full flex flex-col justify-between gap-5 select-none">
      {/* 1. Card Nomor Antrian Aktif matching prototype */}
      <div
        className={`bg-[#072852] rounded-3xl p-6 lg:p-7 text-center border-2 border-white/20 shadow-2xl flex flex-col justify-between items-center flex-1 transition-all duration-300 ${
          activeQueue?.isPulsing
            ? "ring-8 ring-amber-400 scale-[1.02] shadow-amber-500/50"
            : ""
        }`}
      >
        {/* Title */}
        <h2 className="text-white font-extrabold text-xl md:text-2xl tracking-wide">
          Nomor Antrian
        </h2>

        {/* Giant Yellow Queue Number (matching prototype "#f59e0b" large bold) */}
        <div className="my-auto py-2">
          <span className="font-black text-7xl md:text-8xl lg:text-9xl text-[#f59e0b] tracking-tight drop-shadow-[0_4px_16px_rgba(245,158,11,0.5)] leading-none">
            {activeQueue?.noantrian
              ? formatQueueCode(activeQueue.noantrian, (activeQueue as any).type)
              : "---"}
          </span>
        </div>

        {/* Counter Destination Box matching prototype */}
        <div className="w-full rounded-2xl border-2 border-sky-400/40 bg-sky-950/40 py-3.5 px-6 flex flex-col items-center justify-center shadow-inner">
          <span className="text-white/90 font-medium text-sm md:text-base">
            Silakan menuju
          </span>
          <div className="flex items-center justify-center space-x-2.5 text-white font-black text-2xl md:text-3xl tracking-wide mt-0.5">
            <UserCheck className="w-6 h-6 md:w-7 md:h-7 text-sky-300" />
            <span>Loket</span>
          </div>
        </div>
      </div>

      {/* 2. Card Antrian Berikutnya matching prototype */}
      <div className="bg-[#072852] rounded-3xl p-6 lg:p-7 border-2 border-white/20 shadow-2xl flex-1 flex flex-col justify-between">
        <h2 className="text-white font-extrabold text-xl md:text-2xl text-center tracking-wide mb-4">
          Antrian Berikutnya
        </h2>

        {/* List of 3 White Rounded Pill Cards matching prototype */}
        <div className="space-y-3.5 flex-1 flex flex-col justify-center">
          {upcomingQueues.length === 0 ? (
            <div className="text-center text-white/50 text-base py-4 font-semibold">
              Tidak ada antrian menunggu
            </div>
          ) : (
            upcomingQueues.slice(0, 3).map((item, idx) => (
              <div
                key={`${item.noantrian}-${idx}`}
                className="bg-white text-slate-900 rounded-2xl px-6 py-3.5 lg:py-4 flex items-center justify-between shadow-lg transform hover:scale-[1.01] transition border border-white"
              >
                <span className="font-black text-3xl md:text-4xl tracking-tight text-slate-900">
                  {formatQueueCode(item.noantrian, (item as any).type)}
                </span>
                <span className="font-extrabold text-lg md:text-xl text-slate-800">
                  Loket
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
