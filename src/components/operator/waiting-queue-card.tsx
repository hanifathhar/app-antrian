"use client";

import React from "react";
import { WaitingQueueItem } from "@/core/entities/queue";
import { Users, Clock } from "lucide-react";
import { formatQueueCode } from "@/lib/format-queue";

interface WaitingQueueCardProps {
  queues: WaitingQueueItem[];
  isLoading?: boolean;
  onSelectQueue?: (queue: WaitingQueueItem) => void;
}

export function WaitingQueueCard({
  queues,
  isLoading = false,
  onSelectQueue,
}: WaitingQueueCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm flex flex-col h-full overflow-hidden">
      {/* Header with Badge Count */}
      <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
        <div className="flex items-center space-x-2.5">
          <Users className="w-5 h-5 text-blue-600" />
          <h3 className="font-extrabold text-slate-800 text-sm tracking-tight">
            Daftar Antrian (Belum Dipanggil)
          </h3>
        </div>
        <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-black shadow-xs">
          {isLoading ? "..." : queues.length}
        </span>
      </div>

      {/* Table Body */}
      <div className="flex-1 overflow-y-auto max-h-[380px] p-2">
        {isLoading ? (
          <div className="p-8 text-center text-slate-400 text-sm animate-pulse">
            Memuat daftar antrian...
          </div>
        ) : queues.length === 0 ? (
          <div className="p-12 text-center text-slate-400 flex flex-col items-center justify-center space-y-2">
            <Users className="w-10 h-10 text-slate-300 stroke-[1.5]" />
            <p className="text-sm font-semibold text-slate-600">Tidak ada antrian menunggu</p>
            <p className="text-xs text-slate-400">Semua antrian loket telah diproses.</p>
          </div>
        ) : (
          <table className="w-full text-left text-sm border-separate border-spacing-y-1">
            <thead>
              <tr className="text-slate-400 font-bold text-xs uppercase tracking-wider">
                <th className="py-2.5 px-3 w-12 text-center">No.</th>
                <th className="py-2.5 px-3">No. Antrian</th>
                <th className="py-2.5 px-3 text-right">Waktu</th>
              </tr>
            </thead>
            <tbody>
              {queues.map((item, idx) => (
                <tr
                  key={item.kd}
                  onClick={() => onSelectQueue?.(item)}
                  className="group hover:bg-blue-50/80 transition cursor-pointer rounded-xl text-slate-700 font-medium"
                >
                  <td className="py-2.5 px-3 text-center text-xs text-slate-400 font-mono rounded-l-xl">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-3 font-black text-slate-800 group-hover:text-blue-600 transition tracking-wide flex items-center gap-1.5">
                    <span>{formatQueueCode(item.noantrian, item.type)}</span>
                    {item.type && (
                      <span
                        className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded ${
                          item.type === "CS"
                            ? "bg-amber-100 text-amber-800 border border-amber-200"
                            : "bg-blue-100 text-blue-800 border border-blue-200"
                        }`}
                      >
                        {item.type}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right text-xs text-slate-500 font-mono rounded-r-xl">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {item.start_time.substring(0, 5)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

