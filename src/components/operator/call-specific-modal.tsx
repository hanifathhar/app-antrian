"use client";

import React, { useState } from "react";
import { Megaphone, X, Loader2 } from "lucide-react";
import { WaitingQueueItem } from "@/core/entities/queue";
import { formatQueueCode } from "@/lib/format-queue";

interface CallSpecificModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCall: (kd: number, noantrian: string) => Promise<void>;
  waitingQueues: WaitingQueueItem[];
}

export function CallSpecificModal({
  isOpen,
  onClose,
  onCall,
  waitingQueues,
}: CallSpecificModalProps) {
  const [selectedKd, setSelectedKd] = useState<number | "">("");
  const [manualInput, setManualInput] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    let targetKd: number | null = null;
    let targetNo = "";

    if (selectedKd !== "") {
      const found = waitingQueues.find((q) => q.kd === selectedKd);
      if (found) {
        targetKd = found.kd;
        targetNo = formatQueueCode(found.noantrian, found.type);
      }
    } else if (manualInput.trim()) {
      const query = manualInput.trim().toUpperCase();
      const match = waitingQueues.find(
        (q) =>
          q.noantrian.toUpperCase() === query ||
          formatQueueCode(q.noantrian, q.type).toUpperCase() === query ||
          (query.replace(/\D/g, "") &&
            q.noantrian.replace(/\D/g, "") === query.replace(/\D/g, ""))
      );
      if (match) {
        targetKd = match.kd;
        targetNo = formatQueueCode(match.noantrian, match.type);
      } else {
        setErrorMsg(`Nomor antrian "${query}" tidak ditemukan di daftar antrian menunggu hari ini.`);
        return;
      }
    }

    if (!targetKd) {
      setErrorMsg("Pilih nomor antrian atau masukkan nomor antrian yang valid.");
      return;
    }

    try {
      setIsLoading(true);
      await onCall(targetKd, targetNo);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal memanggil nomor antrian");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center space-x-2 text-slate-800 font-extrabold text-base">
            <Megaphone className="w-5 h-5 text-blue-600" />
            <span>Panggil Nomor</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Masukkan nomor antrian yang akan dipanggil
            </label>
            <input
              type="text"
              placeholder="Contoh: A001, B001, atau nomor urut"
              value={manualInput}
              onChange={(e) => {
                setManualInput(e.target.value);
                setSelectedKd("");
              }}
              className="w-full px-4 py-3 rounded-xl border border-slate-300 font-black text-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition placeholder:text-slate-400 placeholder:font-normal placeholder:text-sm"
              autoFocus
            />
          </div>

          {/* Quick Select from Waiting Queue */}
          {waitingQueues.length > 0 && (
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Atau pilih langsung dari daftar antrian menunggu:
              </label>
              <select
                value={selectedKd}
                onChange={(e) => {
                  setSelectedKd(Number(e.target.value));
                  setManualInput("");
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">-- Pilih Antrian Menunggu --</option>
                {waitingQueues.map((q) => (
                  <option key={q.kd} value={q.kd}>
                    {formatQueueCode(q.noantrian, q.type)} ({q.type} - Jam {q.start_time.substring(0, 5)})
                  </option>
                ))}
              </select>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end space-x-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-50 font-bold text-xs transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs shadow-md shadow-blue-600/30 flex items-center space-x-2 transition"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Megaphone className="w-4 h-4" />
              )}
              <span>Panggil</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

