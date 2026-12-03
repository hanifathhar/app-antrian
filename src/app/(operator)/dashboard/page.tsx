"use client";

import React, { useState, useEffect, useCallback } from "react";
import { OperatorSidebar } from "@/components/operator/operator-sidebar";
import { OperatorHeader } from "@/components/operator/operator-header";
import { WaitingQueueCard } from "@/components/operator/waiting-queue-card";
import { ActiveCallCard } from "@/components/operator/active-call-card";
import { OperatorActionButtons } from "@/components/operator/operator-action-buttons";
import { QueueFlowGuide } from "@/components/operator/queue-flow-guide";
import { CallSpecificModal } from "@/components/operator/call-specific-modal";
import { ConfirmCompleteModal } from "@/components/operator/confirm-complete-modal";
import { CallHistoryTable, HistoryItem } from "@/components/operator/call-history-table";
import { ActiveQueueItem, WaitingQueueItem } from "@/core/entities/queue";
import { formatQueueCode } from "@/lib/format-queue";

export default function OperatorDashboardPage() {
  const [counterCode, setCounterCode] = useState<string>("1");
  const [queueType, setQueueType] = useState<string>("ALL");
  const [waitingQueues, setWaitingQueues] = useState<WaitingQueueItem[]>([]);
  const [activeQueue, setActiveQueue] = useState<ActiveQueueItem | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCallingNext, setIsCallingNext] = useState<boolean>(false);
  const [isRecalling, setIsRecalling] = useState<boolean>(false);
  const [isCompleting, setIsCompleting] = useState<boolean>(false);
  const [isConnected, setIsConnected] = useState<boolean>(true);

  // Modals state
  const [isCallSpecificOpen, setIsCallSpecificOpen] = useState<boolean>(false);
  const [isConfirmCompleteOpen, setIsConfirmCompleteOpen] = useState<boolean>(false);

  // Toast / Banner feedback state
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);

  const showToast = (message: string, type: "success" | "error" | "info" = "info") => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  /**
   * Fetch data summary & queues
   */
  const fetchData = useCallback(async () => {
    try {
      // 1. Fetch summary
      const sumRes = await fetch(
        `/api/queue/summary?counterCode=${counterCode}&type=${queueType}&date=${selectedDate}`
      );
      if (sumRes.ok) {
        const sumJson = await sumRes.json();
        if (sumJson.success && sumJson.data) {
          setActiveQueue(sumJson.data.activeQueue);
        }
      }

      // 2. Fetch waiting list
      const waitRes = await fetch(
        `/api/queue/waiting?type=${queueType}&date=${selectedDate}`
      );
      if (waitRes.ok) {
        const waitJson = await waitRes.json();
        if (waitJson.success && waitJson.data) {
          setWaitingQueues(waitJson.data);
        }
      }

      // 3. Fetch history
      const histRes = await fetch(
        `/api/queue/history?date=${selectedDate}&loket=${counterCode}`
      );
      if (histRes.ok) {
        const histJson = await histRes.json();
        if (histJson.success && Array.isArray(histJson.data)) {
          const mapped: HistoryItem[] = histJson.data.map((item: any) => ({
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

      setIsConnected(true);
    } catch (err) {
      console.error("[OPERATOR_FETCH_ERROR]", err);
      setIsConnected(false);
    } finally {
      setIsLoading(false);
    }
  }, [counterCode, queueType, selectedDate]);

  // Initial load & Polling fallback (8s)
  useEffect(() => {
    fetchData();
    const pollInterval = setInterval(fetchData, 8000);
    return () => clearInterval(pollInterval);
  }, [fetchData]);

  // Real-Time SSE Listener
  useEffect(() => {
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource(`/api/display/OPERATOR-${counterCode}/events`);
      eventSource.onopen = () => setIsConnected(true);
      eventSource.onerror = () => setIsConnected(false);
      eventSource.addEventListener("queue", () => {
        // Ketika event queue baru dipancarkan oleh siapa pun, sinkronkan data
        fetchData();
      });
    } catch {
      setIsConnected(false);
    }

    return () => {
      if (eventSource) eventSource.close();
    };
  }, [counterCode, fetchData]);

  /**
   * Action: Panggil Berikutnya (0 -> 1)
   */
  const handleCallNext = async () => {
    try {
      setIsCallingNext(true);
      const res = await fetch("/api/queue/call-next", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ counterCode, type: queueType }),
      });
      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error?.message || "Gagal memanggil antrian berikutnya");
      }
      setActiveQueue(data.data);
      showToast(`Nomor antrian ${data.data.noantrian} berhasil dipanggil!`, "success");

      await fetchData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Terjadi kesalahan", "error");
    } finally {
      setIsCallingNext(false);
    }
  };

  /**
   * Action: Panggil Ulang (Recall: 1 -> 1)
   */
  const handleRecall = async () => {
    if (!activeQueue) return;
    try {
      setIsRecalling(true);
      const res = await fetch(`/api/queue/${activeQueue.kd}/recall`, {
        method: "POST",
      });
      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error?.message || "Gagal memanggil ulang antrian");
      }
      setActiveQueue(data.data);
      showToast(`Panggilan ulang nomor ${activeQueue.noantrian} terkirim! (Ke-${data.data.callCount})`, "info");

      await fetchData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Terjadi kesalahan", "error");
    } finally {
      setIsRecalling(false);
    }
  };

  /**
   * Action: Selesaikan Pelayanan (1 -> 2)
   */
  const handleCompleteConfirm = async () => {
    if (!activeQueue) return;
    try {
      setIsCompleting(true);
      const res = await fetch(`/api/queue/${activeQueue.kd}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ counterCode }),
      });
      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error?.message || "Gagal menyelesaikan antrian");
      }
      showToast(`Pelayanan nomor ${activeQueue.noantrian} selesai.`, "success");
      setActiveQueue(null);
      await fetchData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Terjadi kesalahan", "error");
    } finally {
      setIsCompleting(false);
    }
  };

  /**
   * Action: Panggil Nomor Tertentu
   */
  const handleCallSpecific = async (kd: number, noantrian: string) => {
    const res = await fetch("/api/queue/call-specific", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kd, counterCode }),
    });
    const data = await res.json();
    if (!data.success) {
      throw new Error(data.error?.message || "Gagal memanggil nomor antrian");
    }
    setActiveQueue(data.data);
    showToast(`Nomor ${noantrian} berhasil dipanggil ke Loket`, "success");

    await fetchData();
  };

  return (
    <div className="flex h-screen bg-slate-100/70 overflow-hidden text-slate-800">
      {/* Sidebar (Left) */}
      <OperatorSidebar
        operatorName="Petugas Loket"
        counterCode={counterCode}
      />

      {/* Main Content Area (Right) */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <OperatorHeader
          title="Dashboard Operator"
          subtitle="Loket Pelayanan"
          isConnected={isConnected}
        />

        {/* Toast / Banner Feedback */}
        {feedback && (
          <div
            className={`mx-8 mt-4 p-3.5 rounded-xl font-bold text-xs flex items-center justify-between shadow-sm animate-in fade-in slide-in-from-top-2 duration-150 ${
              feedback.type === "success"
                ? "bg-emerald-500 text-white"
                : feedback.type === "error"
                ? "bg-rose-500 text-white"
                : "bg-blue-600 text-white"
            }`}
          >
            <span>{feedback.message}</span>
            <button
              onClick={() => setFeedback(null)}
              className="text-white/80 hover:text-white font-black ml-4"
            >
              &times;
            </button>
          </div>
        )}

        <main className="p-8 space-y-6 flex-1">
          {/* Filter Tipe Antrian */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-4">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Filter Antrian:
              </span>
              <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl">
                {[
                  { id: "ALL", label: "Semua Antrian (A & B)" },
                  { id: "Loket", label: "Loket Pendaftaran (A)" },
                  { id: "CS", label: "Customer Service (B)" },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setQueueType(t.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition ${
                      queueType === t.id
                        ? "bg-blue-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="text-xs text-slate-500 font-bold">
              Pelayanan: <span className="text-blue-600">Loket Tunggal</span>
            </div>
          </div>

          {/* Main 2-Column Workstation Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Waiting Queue (Span 5) */}
            <div className="lg:col-span-5 h-[460px]">
              <WaitingQueueCard
                queues={waitingQueues}
                isLoading={isLoading}
                onSelectQueue={(q) => handleCallSpecific(q.kd, q.noantrian)}
              />
            </div>

            {/* Right Column: Active Card & Action Buttons (Span 7) */}
            <div className="lg:col-span-7 space-y-5">
              <ActiveCallCard
                activeQueue={activeQueue}
                counterCode={counterCode}
              />

              <OperatorActionButtons
                onCallNext={handleCallNext}
                onRecall={handleRecall}
                onComplete={() => setIsConfirmCompleteOpen(true)}
                onOpenCallSpecific={() => setIsCallSpecificOpen(true)}
                onSkip={() => {
                  if (activeQueue) {
                    showToast(`Antrian ${activeQueue.noantrian} dilewati.`, "info");
                    handleCallNext();
                  }
                }}
                isCallingNext={isCallingNext}
                isRecalling={isRecalling}
                isCompleting={isCompleting}
                hasActiveQueue={activeQueue !== null}
                hasWaitingQueue={waitingQueues.length > 0}
              />
            </div>
          </div>

          {/* Sub-row: Process Flow & Riwayat Pemanggilan */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pt-2">
            {/* Alur Proses Antrian (Span 4) */}
            <div className="lg:col-span-4">
              <QueueFlowGuide />
            </div>

            {/* Riwayat Pemanggilan Table (Span 8) */}
            <div className="lg:col-span-8">
              <CallHistoryTable
                history={history}
                selectedDate={selectedDate}
                onDateChange={(d) => setSelectedDate(d)}
                isLoading={isLoading}
              />
            </div>
          </div>
        </main>
      </div>

      {/* Modal Dialogs */}
      <CallSpecificModal
        isOpen={isCallSpecificOpen}
        onClose={() => setIsCallSpecificOpen(false)}
        onCall={handleCallSpecific}
        waitingQueues={waitingQueues}
      />

      <ConfirmCompleteModal
        isOpen={isConfirmCompleteOpen}
        onClose={() => setIsConfirmCompleteOpen(false)}
        onConfirm={handleCompleteConfirm}
        queueNumber={activeQueue?.noantrian || ""}
      />
    </div>
  );
}

