"use client";

import React from "react";
import { Clock, Compass, Trophy, Eye } from "lucide-react";

interface GameHUDProps {
  roomCode: string;
  currentRound: number;
  totalRounds: number;
  timeLeft: number;
  cameraControl: string;
  totalScore: number;
}

export default function GameHUD({
  roomCode,
  currentRound,
  totalRounds,
  timeLeft,
  cameraControl,
  totalScore,
}: GameHUDProps) {
  return (
    <div className="fixed top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-4 pointer-events-none">
      {/* Info Room & Ronde */}
      <div className="flex items-center gap-3 bg-slate-900/90 backdrop-blur-md border border-slate-700 px-4 py-2.5 rounded-xl shadow-lg pointer-events-auto">
        <div className="flex items-center gap-2 text-blue-400 font-bold">
          <Compass size={20} />
          <span>Room: {roomCode}</span>
        </div>
        <span className="text-slate-600">|</span>
        <div className="text-sm font-semibold text-slate-200">
          Ronde <span className="text-white">{currentRound}</span> / {totalRounds}
        </div>
        <span className="text-slate-600">|</span>
        <div className="flex items-center gap-1.5 text-xs bg-slate-800 px-2.5 py-1 rounded-md text-amber-400 border border-slate-700">
          <Eye size={14} />
          <span>{cameraControl}</span>
        </div>
      </div>

      {/* Timer Mundur */}
      <div
        className={`flex items-center gap-2 px-6 py-2.5 rounded-full font-extrabold text-lg shadow-xl border backdrop-blur-md pointer-events-auto transition-colors ${
          timeLeft <= 10 && timeLeft > 0
            ? "bg-red-600/90 border-red-400 text-white animate-pulse"
            : "bg-slate-900/90 border-slate-700 text-white"
        }`}
      >
        <Clock size={20} className={timeLeft <= 10 ? "text-white" : "text-blue-400"} />
        <span>{timeLeft > 0 ? `${timeLeft}s` : "∞"}</span>
      </div>

      {/* Skor Pemain */}
      <div className="flex items-center gap-2.5 bg-slate-900/90 backdrop-blur-md border border-slate-700 px-5 py-2.5 rounded-xl shadow-lg pointer-events-auto">
        <Trophy size={20} className="text-yellow-400" />
        <div className="text-sm text-slate-300">
          Skor: <span className="text-white font-bold text-base">{totalScore.toLocaleString()}</span> pts
        </div>
      </div>
    </div>
  );
}