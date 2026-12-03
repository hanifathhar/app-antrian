"use client";

import React from "react";
import { History, Calendar, CheckCircle2, Megaphone } from "lucide-react";

export interface HistoryItem {
  id: string;
  noantrian: string;
  loket: string;
  waktuPanggil: string;
  waktuSelesai?: string;
  status: "Dipanggil" | "Selesai";
}

interface CallHistoryTableProps {
  history: HistoryItem[];
  selectedDate?: string;
  onDateChange?: (date: string) => void;
  isLoading?: boolean;
}

export function CallHistoryTable({
  history,
  selectedDate,
  onDateChange,
  isLoading = false,
}: CallHistoryTableProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
      {/* Header with Date Filter */}
      <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
        <div className="flex items-center space-x-2.5">
          <History className="w-5 h-5 text-blue-600" />
          <h3 className="font-extrabold text-slate-800 text-sm tracking-tight">
            Riwayat Pemanggilan
          </h3>
        </div>

        {/* Date Filter Dropdown */}
        <div className="flex items-center space-x-2">
          <Calendar className="w-4 h-4 text-slate-400" />
          <input
            type="date"
            value={selectedDate || new Date().toISOString().split("T")[0]}
            onChange={(e) => onDateChange?.(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs"
          />
        </div>
      </div>

      {/* Table Content */}
      <div className="overflow-x-auto p-2">
        {isLoading ? (
          <div className="p-8 text-center text-slate-400 text-sm animate-pulse">
            Memuat riwayat pemanggilan...
          </div>
        ) : history.length === 0 ? (
          <div className="p-10 text-center text-slate-400 text-sm">
            Belum ada riwayat aktivitas pemanggilan pada tanggal ini.
          </div>
        ) : (
          <table className="w-full text-left text-sm border-separate border-spacing-y-1">
            <thead>
              <tr className="text-slate-400 font-bold text-xs uppercase tracking-wider">
                <th className="py-2.5 px-4">No. Antrian</th>
                <th className="py-2.5 px-4 text-center">Loket</th>
                <th className="py-2.5 px-4">Waktu Panggil</th>
                <th className="py-2.5 px-4">Waktu Selesai</th>
                <th className="py-2.5 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {history.map((row) => (
                <tr
                  key={row.id}
                  className="hover:bg-slate-50 transition rounded-xl text-slate-700 font-medium"
                >
                  <td className="py-2.5 px-4 font-black text-slate-800 tracking-wide rounded-l-xl">
                    {row.noantrian}
                  </td>
                  <td className="py-2.5 px-4 text-center text-xs font-bold text-slate-600">
                    Loket {row.loket}
                  </td>
                  <td className="py-2.5 px-4 text-xs font-mono text-slate-600">
                    {row.waktuPanggil}
                  </td>
                  <td className="py-2.5 px-4 text-xs font-mono text-slate-500">
                    {row.waktuSelesai || "-"}
                  </td>
                  <td className="py-2.5 px-4 text-right rounded-r-xl">
                    {row.status === "Selesai" ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-black">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Selesai
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-black">
                        <Megaphone className="w-3.5 h-3.5 text-blue-600" />
                        Dipanggil
                      </span>
                    )}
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

