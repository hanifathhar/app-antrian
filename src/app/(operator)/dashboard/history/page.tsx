"use client";

import React, { useState, useEffect, useCallback } from "react";
import { OperatorSidebar } from "@/components/operator/operator-sidebar";
import { OperatorHeader } from "@/components/operator/operator-header";
import { CallHistoryTable, HistoryItem } from "@/components/operator/call-history-table";
import { formatQueueCode } from "@/lib/format-queue";

export default function OperatorHistoryPage() {
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchHistory = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`/api/queue/history?date=${selectedDate}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          const mapped: HistoryItem[] = json.data.map((item: any) => ({
            id: item.id,
            noantrian: formatQueueCode(item.queueNumberSnapshot, item.queueTypeSnapshot),
            loket: item.counterSnapshot,
            waktuPanggil: new Date(item.occurredAt).toLocaleTimeString("id-ID", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
              hour12: false,
            }),
            status: item.eventType === "COMPLETED" ? "Selesai" : "Dipanggil",
          }));
          setHistory(mapped);
        }
      }
    } catch (err) {
      console.error("[FETCH_HISTORY_ERROR]", err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  return (
    <div className="flex h-screen bg-slate-100/70 overflow-hidden text-slate-800">
      <OperatorSidebar operatorName="Petugas Loket 1" counterCode="1" />

      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <OperatorHeader
          title="Riwayat Pemanggilan Antrian"
          subtitle="Daftar aktivitas pemanggilan dan penyelesaian antrian loket"
        />

        <main className="p-8 max-w-6xl w-full mx-auto space-y-6">
          <CallHistoryTable
            history={history}
            selectedDate={selectedDate}
            onDateChange={(d) => setSelectedDate(d)}
            isLoading={isLoading}
          />
        </main>
      </div>
    </div>
  );
}

