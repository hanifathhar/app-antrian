"use client";

import React from "react";
import { ActiveQueueItem } from "@/core/entities/queue";
import { Monitor, BellRing } from "lucide-react";
import { formatQueueCode, formatCounterLabel } from "@/lib/format-queue";

interface ActiveCallCardProps {
  activeQueue: ActiveQueueItem | null;
  counterCode?: string;
}

export function ActiveCallCard({
  activeQueue,
  counterCode = "1",
}: ActiveCallCardProps) {
  if (!activeQueue) {
    return (
      <div className="bg-slate-100/90 border border-slate-200 rounded-2xl p-6 text-center text-slate-500 flex flex-col items-center justify-center min-h-[160px] shadow-inner">
        <BellRing className="w-10 h-10 text-slate-300 mb-2 stroke-[1.5]" />
        <h4 className="font-extrabold text-slate-700 text-base">Belum Ada Antrian Dipanggil</h4>
        <p className="text-xs text-slate-400 mt-1">
          Klik tombol &quot;Panggil Berikutnya&quot; di bawah untuk mulai melayani antrian.
        </p>
      </div>
    );
  }

  // Format jam panggil jika ISO string atau time string
  const formattedCallTime = activeQueue.calledAt?.includes("T")
    ? new Date(activeQueue.calledAt).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      })
    : activeQueue.calledAt || activeQueue.end_time || activeQueue.start_time;

  return (
    <div className="bg-[#16a34a] rounded-2xl p-6 text-white shadow-lg shadow-emerald-700/20 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
      {/* Decorative background glow */}
      <div className="absolute -right-8 -bottom-8 w-36 h-36 bg-emerald-500/20 rounded-full blur-2xl pointer-events-none"></div>

      {/* Left Column: Number & Counter */}
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-100 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-200 animate-ping"></span>
          Sedang Dipanggil
        </span>
        <div className="mt-1">
          <span className="text-5xl md:text-6xl font-black tracking-tight drop-shadow-sm">
            {formatQueueCode(activeQueue.noantrian, activeQueue.type)}
          </span>
        </div>
        <div className="mt-2 flex items-center gap-2 text-emerald-100 text-sm font-bold">
          <Monitor className="w-4 h-4 text-emerald-200" />
          <span>Loket</span>
        </div>
      </div>

      {/* Right Column: Time & Call Count Sub-card (Matching Prototype) */}
      <div className="bg-white text-slate-800 rounded-xl px-5 py-3.5 shadow-sm min-w-[170px] border border-emerald-600/30 self-stretch md:self-auto flex flex-col justify-center space-y-1.5">
        <div>
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Waktu Panggil
          </span>
          <span className="font-mono text-sm font-black text-slate-800">
            {formattedCallTime}
          </span>
        </div>
        <div className="pt-1.5 border-t border-slate-100">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Jumlah Panggil
          </span>
          <span className="text-sm font-black text-emerald-600">
            {activeQueue.callCount}x
          </span>
        </div>
      </div>
    </div>
  );
}

