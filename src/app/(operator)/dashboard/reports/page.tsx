"use client";

import React, { useState, useEffect, useCallback } from "react";
import { OperatorSidebar } from "@/components/operator/operator-sidebar";
import { OperatorHeader } from "@/components/operator/operator-header";
import { Download, Calendar, CheckCircle2, Megaphone, Users, RotateCw } from "lucide-react";

export default function OperatorReportsPage() {
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [report, setReport] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchReport = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await fetch(
        `/api/admin/reports?startDate=${selectedDate}&endDate=${selectedDate}`
      );
      if (res.ok) {
        const json = await res.json();
        if (json.success) setReport(json.data);
      }
    } catch (err) {
      console.error("[FETCH_REPORT_ERROR]", err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  return (
    <div className="flex h-screen bg-slate-100/70 overflow-hidden text-slate-800">
      <OperatorSidebar operatorName="Petugas Loket 1" counterCode="1" />

      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <OperatorHeader
          title="Laporan Operasional Loket"
          subtitle="Ringkasan pemanggilan shift dan rekapitulasi harian"
        />

        <main className="p-8 max-w-6xl w-full mx-auto space-y-6">
          {/* Filter Bar */}
          <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              <Calendar className="w-5 h-5 text-blue-600" />
              <div>
                <h3 className="font-extrabold text-sm text-slate-800">
                  Tanggal Pelayanan
                </h3>
                <p className="text-xs text-slate-400">Pilih tanggal untuk melihat rekapitulasi</p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 bg-white"
              />
              <a
                href={`/api/admin/reports?startDate=${selectedDate}&endDate=${selectedDate}&format=csv`}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center space-x-2 shadow-xs transition"
                download
              >
                <Download className="w-4 h-4" />
                <span>Ekspor CSV</span>
              </a>
            </div>
          </div>

          {/* Metric Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Total Dipanggil</span>
                <Megaphone className="w-4 h-4 text-blue-600" />
              </div>
              <span className="text-3xl font-black text-blue-700 block">
                {report?.summary?.totalCalled || 0}
              </span>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Panggil Ulang</span>
                <RotateCw className="w-4 h-4 text-amber-600" />
              </div>
              <span className="text-3xl font-black text-amber-700 block">
                {report?.summary?.totalRecalled || 0}
              </span>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Selesai Dilayani</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <span className="text-3xl font-black text-emerald-700 block">
                {report?.summary?.totalCompleted || 0}
              </span>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Total Aktivitas</span>
                <Users className="w-4 h-4 text-purple-600" />
              </div>
              <span className="text-3xl font-black text-purple-700 block">
                {report?.summary?.totalEvents || 0}
              </span>
            </div>
          </div>

          {/* Event Log Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 bg-slate-50/50">
              <h3 className="font-extrabold text-slate-800 text-sm">
                Detail Jejak Aktivitas Pemanggilan
              </h3>
            </div>

            <div className="overflow-x-auto p-2">
              {isLoading ? (
                <div className="p-8 text-center text-slate-400 text-sm animate-pulse">
                  Memuat data laporan...
                </div>
              ) : report?.events?.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-sm">
                  Tidak ada aktivitas pemanggilan pada tanggal ini.
                </div>
              ) : (
                <table className="w-full text-left text-sm border-separate border-spacing-y-1">
                  <thead>
                    <tr className="text-slate-400 font-bold text-xs uppercase tracking-wider">
                      <th className="py-2.5 px-4">Waktu</th>
                      <th className="py-2.5 px-4">Tipe Event</th>
                      <th className="py-2.5 px-4">No. Antrian</th>
                      <th className="py-2.5 px-4">Loket</th>
                      <th className="py-2.5 px-4">Petugas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report?.events?.map((ev: any) => (
                      <tr key={ev.id} className="hover:bg-slate-50 transition rounded-xl text-slate-700 font-medium">
                        <td className="py-2.5 px-4 text-xs font-mono text-slate-500 rounded-l-xl">
                          {new Date(ev.occurredAt).toLocaleTimeString("id-ID")}
                        </td>
                        <td className="py-2.5 px-4 font-bold text-slate-800">
                          {ev.eventType}
                        </td>
                        <td className="py-2.5 px-4 font-black text-slate-900 tracking-wide">
                          {ev.queueNumberSnapshot}
                        </td>
                        <td className="py-2.5 px-4 text-xs font-bold text-slate-600">
                          Loket {ev.counterSnapshot}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-500 rounded-r-xl">
                          {ev.actorUser?.fullName || "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

