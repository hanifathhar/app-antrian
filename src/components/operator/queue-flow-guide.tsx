"use client";

import React from "react";
import { Users, Megaphone, CheckCircle, ArrowRight } from "lucide-react";

export function QueueFlowGuide() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
      <h4 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider mb-3">
        Alur Proses Antrian
      </h4>

      <div className="flex items-center justify-between gap-2 max-w-sm">
        {/* Step 0: Belum Dipanggil */}
        <div className="flex flex-col items-center text-center p-2.5 rounded-xl bg-slate-50 border border-slate-200/60 flex-1">
          <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 mb-1">
            <Users className="w-4 h-4" />
          </div>
          <span className="font-black text-slate-800 text-sm">0</span>
          <span className="text-[10px] font-bold text-slate-500 leading-tight">
            Belum Dipanggil
          </span>
        </div>

        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />

        {/* Step 1: Sedang Dipanggil */}
        <div className="flex flex-col items-center text-center p-2.5 rounded-xl bg-blue-50 border border-blue-200 flex-1 shadow-xs">
          <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white mb-1 shadow-xs">
            <Megaphone className="w-4 h-4" />
          </div>
          <span className="font-black text-blue-700 text-sm">1</span>
          <span className="text-[10px] font-bold text-blue-600 leading-tight">
            Sedang Dipanggil
          </span>
        </div>

        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />

        {/* Step 2: Selesai */}
        <div className="flex flex-col items-center text-center p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex-1 shadow-xs">
          <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center text-white mb-1 shadow-xs">
            <CheckCircle className="w-4 h-4" />
          </div>
          <span className="font-black text-emerald-700 text-sm">2</span>
          <span className="text-[10px] font-bold text-emerald-600 leading-tight">
            Selesai
          </span>
        </div>
      </div>
    </div>
  );
}

