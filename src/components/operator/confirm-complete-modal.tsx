"use client";

import React, { useState } from "react";
import { CheckCircle, X, Loader2 } from "lucide-react";

interface ConfirmCompleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  queueNumber: string;
}

export function ConfirmCompleteModal({
  isOpen,
  onClose,
  onConfirm,
  queueNumber,
}: ConfirmCompleteModalProps) {
  const [isLoading, setIsLoading] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleConfirm = async () => {
    try {
      setIsLoading(true);
      await onConfirm();
      onClose();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center space-x-2 text-slate-800 font-extrabold text-base">
            <CheckCircle className="w-5 h-5 text-emerald-600" />
            <span>Selesaikan Pelayanan?</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-700">
            Ubah status antrian{" "}
            <span className="font-black text-slate-900 text-lg underline decoration-emerald-500 underline-offset-4">
              {queueNumber}
            </span>{" "}
            menjadi <span className="text-emerald-700 font-black">Selesai (2)</span>?
          </p>
          <p className="text-xs text-slate-400 leading-relaxed">
            Data akan diarsipkan ke riwayat pemanggilan dan nomor antrian aktif berikutnya dapat dipanggil.
          </p>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end space-x-3 px-6 py-4 bg-slate-50 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-100 font-bold text-xs transition"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isLoading}
            className="px-6 py-2.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs shadow-md shadow-emerald-600/30 flex items-center space-x-2 transition"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle className="w-4 h-4" />
            )}
            <span>Ya, Selesaikan</span>
          </button>
        </div>
      </div>
    </div>
  );
}

