"use client";

import React from "react";
import { Megaphone, RotateCw, CheckCircle, Grid, Flag, Loader2 } from "lucide-react";

interface OperatorActionButtonsProps {
  onCallNext: () => void;
  onRecall: () => void;
  onComplete: () => void;
  onOpenCallSpecific: () => void;
  onSkip?: () => void;
  isCallingNext?: boolean;
  isRecalling?: boolean;
  isCompleting?: boolean;
  hasActiveQueue?: boolean;
  hasWaitingQueue?: boolean;
}

export function OperatorActionButtons({
  onCallNext,
  onRecall,
  onComplete,
  onOpenCallSpecific,
  onSkip,
  isCallingNext = false,
  isRecalling = false,
  isCompleting = false,
  hasActiveQueue = false,
  hasWaitingQueue = true,
}: OperatorActionButtonsProps) {
  const isAnyLoading = isCallingNext || isRecalling || isCompleting;

  return (
    <div className="space-y-3.5">
      {/* 3 Primary Action Buttons (Grid 3) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {/* Button 1: Panggil Berikutnya (Hijau) */}
        <button
          type="button"
          onClick={onCallNext}
          disabled={isAnyLoading || !hasWaitingQueue}
          className={`flex items-center justify-center space-x-2.5 py-4 px-4 rounded-2xl font-black text-sm text-white shadow-md transition-all duration-150 select-none ${
            isAnyLoading || !hasWaitingQueue
              ? "bg-slate-300 text-slate-500 cursor-not-allowed shadow-none"
              : "bg-[#16a34a] hover:bg-[#15803d] active:scale-[0.98] shadow-emerald-600/30 cursor-pointer"
          }`}
        >
          {isCallingNext ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Megaphone className="w-5 h-5" />
          )}
          <span>Panggil Berikutnya</span>
        </button>

        {/* Button 2: Panggil Ulang (Biru) */}
        <button
          type="button"
          onClick={onRecall}
          disabled={isAnyLoading || !hasActiveQueue}
          className={`flex items-center justify-center space-x-2.5 py-4 px-4 rounded-2xl font-black text-sm text-white shadow-md transition-all duration-150 select-none ${
            isAnyLoading || !hasActiveQueue
              ? "bg-slate-300 text-slate-500 cursor-not-allowed shadow-none"
              : "bg-[#2563eb] hover:bg-[#1d4ed8] active:scale-[0.98] shadow-blue-600/30 cursor-pointer"
          }`}
        >
          {isRecalling ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <RotateCw className="w-5 h-5" />
          )}
          <span>Panggil Ulang</span>
        </button>

        {/* Button 3: Selesaikan Pelayanan (Oranye) */}
        <button
          type="button"
          onClick={onComplete}
          disabled={isAnyLoading || !hasActiveQueue}
          className={`flex items-center justify-center space-x-2.5 py-4 px-4 rounded-2xl font-black text-sm text-white shadow-md transition-all duration-150 select-none ${
            isAnyLoading || !hasActiveQueue
              ? "bg-slate-300 text-slate-500 cursor-not-allowed shadow-none"
              : "bg-[#ea580c] hover:bg-[#c2410c] active:scale-[0.98] shadow-orange-600/30 cursor-pointer"
          }`}
        >
          {isCompleting ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <CheckCircle className="w-5 h-5" />
          )}
          <span>Selesaikan Pelayanan</span>
        </button>
      </div>

      {/* 2 Secondary Action Buttons (Grid 2 Outline) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {/* Button 4: Panggil Nomor */}
        <button
          type="button"
          onClick={onOpenCallSpecific}
          disabled={isAnyLoading}
          className="flex items-center justify-center space-x-2 py-3 px-4 rounded-xl border-2 border-blue-500 text-blue-600 hover:bg-blue-50 font-bold text-xs transition duration-150 cursor-pointer"
        >
          <Grid className="w-4 h-4" />
          <span>Panggil Nomor</span>
        </button>

        {/* Button 5: Lewati */}
        <button
          type="button"
          onClick={onSkip}
          disabled={isAnyLoading || !hasActiveQueue}
          className={`flex items-center justify-center space-x-2 py-3 px-4 rounded-xl border-2 font-bold text-xs transition duration-150 ${
            !hasActiveQueue
              ? "border-slate-200 text-slate-400 cursor-not-allowed"
              : "border-rose-400 text-rose-600 hover:bg-rose-50 cursor-pointer"
          }`}
        >
          <Flag className="w-4 h-4" />
          <span>Lewati</span>
        </button>
      </div>
    </div>
  );
}

