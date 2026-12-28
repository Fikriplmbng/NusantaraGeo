"use client";

import React, { useMemo } from "react";
import dynamic from "next/dynamic";
import {
  MapPin,
  Trophy,
  ArrowRight,
  Home,
  BookOpen,
  CheckCircle2,
  Clock,
  Navigation,
  Music,
  Landmark,
  RotateCcw,
  ExternalLink,
} from "lucide-react";
import type { AnswerMatchType, GameQuestion, PlayerRoundRecord } from "@/types/game";
import type { SummaryMapActualPoint, SummaryMapPlayer } from "./RoundSummaryMap";

const RoundSummaryMap = dynamic(() => import("./RoundSummaryMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-slate-900 flex items-center justify-center text-sm text-slate-400">
      Memuat peta perbandingan lokasi...
    </div>
  ),
});

const PLAYER_PIN_COLORS = [
  "#f43f5e", // Rose
  "#3b82f6", // Blue
  "#f59e0b", // Amber
  "#a855f7", // Purple
  "#06b6d4", // Cyan
  "#ec4899", // Pink
  "#84cc16", // Lime
  "#f97316", // Orange
];

interface PlayerResult {
  id: string;
  nickname: string;
  score: number;
  lastRoundScore: number;
  guessLat?: number | null;
  guessLng?: number | null;
  distanceKm?: number | null;
  guessTimeSec?: number | null;
  guessAnswer?: string | null;
  answerMatchType?: AnswerMatchType | null;
  roundHistory?: PlayerRoundRecord[];
}

interface RoundSummaryModalProps {
  isFinished: boolean;
  isHost: boolean;
  players: PlayerResult[];
  question: any;
  allQuestions?: GameQuestion[];
  gameMode: string;
  currentRound?: number;
  totalRounds?: number;
  onNextRound: () => void;
  onPlayAgain: () => void;
  onBackHome: () => void;
}

function formatGuessDuration(sec?: number | null): string {
  if (typeof sec !== "number" || !Number.isFinite(sec)) {
    return "Waktu habis";
  }
  const rounded = Math.max(0, Math.round(sec));
  if (rounded < 60) {
    return `${rounded} detik`;
  }
  const mins = Math.floor(rounded / 60);
  const rem = rounded % 60;
  return `${mins}m ${String(rem).padStart(2, "0")}d`;
}

function formatAverageDuration(history?: PlayerRoundRecord[]): string {
  if (!history || history.length === 0) return "-";
  const times = history
    .map((h) => h.guessTimeSec)
    .filter((t): t is number => typeof t === "number" && Number.isFinite(t));
  if (times.length === 0) return "-";
  const avg = times.reduce((sum, t) => sum + t, 0) / times.length;
  if (avg < 60) {
    return `${avg.toFixed(1)} dtk`;
  }
  const mins = Math.floor(avg / 60);
  const rem = Math.round(avg % 60);
  return `${mins}m ${String(rem).padStart(2, "0")}d`;
}

export default function RoundSummaryModal({
  isFinished,
  isHost,
  players,
  question,
  allQuestions = [],
  gameMode,
  currentRound,
  totalRounds,
  onNextRound,
  onPlayAgain,
  onBackHome,
}: RoundSummaryModalProps) {
  const playerColorMap = useMemo(() => {
    const map = new Map<string, string>();
    players.forEach((p, idx) => {
      map.set(p.id, PLAYER_PIN_COLORS[idx % PLAYER_PIN_COLORS.length]);
    });
    return map;
  }, [players]);

  const mapPlayers: SummaryMapPlayer[] = useMemo(
    () =>
      players.map((p) => ({
        id: p.id,
        nickname: p.nickname,
        color: playerColorMap.get(p.id) || PLAYER_PIN_COLORS[0],
        guessLat: p.guessLat,
        guessLng: p.guessLng,
        distanceKm: p.distanceKm,
        roundHistory: p.roundHistory,
      })),
    [players, playerColorMap]
  );

  const actualPoints: SummaryMapActualPoint[] = useMemo(() => {
    if (isFinished && allQuestions.length > 0) {
      return allQuestions
        .map((q: any, idx) => {
          if (typeof q?.lat !== "number" || typeof q?.lng !== "number") {
            return null;
          }
          return {
            round: idx + 1,
            lat: q.lat,
            lng: q.lng,
            label: `${q.city || "Lokasi"}, ${q.province || "Indonesia"}`,
          };
        })
        .filter((pt): pt is SummaryMapActualPoint => pt !== null);
    }

    if (typeof question?.lat === "number" && typeof question?.lng === "number") {
      return [
        {
          round: currentRound || 1,
          lat: question.lat,
          lng: question.lng,
          label: `${question.city || "Lokasi"}, ${question.province || "Indonesia"}`,
        },
      ];
    }

    return [];
  }, [isFinished, allQuestions, question, currentRound]);

  if (!question) return null;

  const hasCoordinates = actualPoints.length > 0;
  const resolvedTotalRounds = totalRounds || currentRound || 5;

  const sortedPlayers = [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const tA = a.guessTimeSec ?? Number.MAX_SAFE_INTEGER;
    const tB = b.guessTimeSec ?? Number.MAX_SAFE_INTEGER;
    return tA - tB;
  });

  const locationTitle =
    gameMode === "PINPOINTING" || gameMode === "CITY_COUNTRY"
      ? `${question.city || "Lokasi"}, ${question.province || "Indonesia"}`
      : `${question.title || "Jawaban"} — ${question.province || "Nusantara"}`;

  const googleMapsUrl =
    typeof question?.lat === "number" && typeof question?.lng === "number"
      ? `https://www.google.com/maps/search/?api=1&query=${question.lat},${question.lng}`
      : null;

  return (
    <div className="fixed inset-0 z-50 w-screen h-screen bg-[#0D1320] flex flex-col lg:flex-row overflow-hidden">
      {/* PANEL KIRI: Peta Keseluruhan / Reveal Jawaban & Pin Tebakan Pemain */}
      <section className="relative w-full lg:w-[58%] h-[46vh] lg:h-full bg-slate-950 border-b lg:border-b-0 lg:border-r border-slate-800 overflow-hidden shrink-0">
        {hasCoordinates ? (
          <>
            <RoundSummaryMap
              actualPoints={actualPoints}
              players={mapPlayers}
              showAllRounds={isFinished}
            />

            {/* Label Atas + Legenda Warna Pemain */}
            <div className="absolute top-4 left-4 right-4 z-[400] flex flex-wrap items-start justify-between gap-2 pointer-events-none">
              <div className="bg-slate-950/90 border border-slate-700/90 backdrop-blur-md rounded-2xl px-4 py-2.5 shadow-2xl pointer-events-auto">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                  <Navigation size={12} />
                  {isFinished
                    ? `Ringkasan Peta (${actualPoints.length} Ronde)`
                    : "Lokasi Sebenarnya"}
                </span>
                <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-1.5 mt-0.5">
                  <MapPin size={17} className="text-emerald-400 shrink-0" />
                  <span>
                    {isFinished ? "Semua Lokasi & Tebakan" : locationTitle}
                  </span>
                </h2>
                {googleMapsUrl && (
                  <a
                    href={googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 bg-[#10223A] hover:bg-[#162E4E] border border-[#234168] hover:border-[#E8B84B] text-[#E8B84B] text-[11px] font-bold px-3 py-1.5 rounded-lg transition-colors"
                  >
                    <ExternalLink size={12} />
                    <span>
                      {isFinished
                        ? "Buka Lokasi Ronde Terakhir di Google Maps"
                        : "Buka di Google Maps"}
                    </span>
                  </a>
                )}
              </div>

              {/* Legenda Warna Pin */}
              <div className="bg-slate-950/90 border border-slate-700/90 backdrop-blur-md rounded-xl px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-slate-200 shadow-xl pointer-events-auto max-w-xs">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                  Lokasi Asli
                </span>
                {mapPlayers.map((mp) => (
                  <span key={mp.id} className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full inline-block"
                      style={{ backgroundColor: mp.color }}
                    />
                    <span className="truncate max-w-[90px]">{mp.nickname}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Wawasan Nusantara (saat ronde berjalan / bukan akhir) */}
            {!isFinished && question.funFact && (
              <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:max-w-lg z-[400] bg-slate-950/90 border border-slate-700/90 backdrop-blur-md rounded-2xl p-3.5 flex items-start gap-2.5 shadow-2xl">
                <BookOpen
                  size={16}
                  className="text-amber-400 shrink-0 mt-0.5"
                />
                <div className="text-xs text-slate-200 leading-relaxed line-clamp-3">
                  <strong className="text-white">Wawasan Nusantara: </strong>
                  {question.funFact}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center space-y-5 bg-gradient-to-br from-[#0F172A] via-[#172038] to-[#0B0F19]">
            {gameMode === "CULTURE" && question.imageUrl ? (
              <img
                src={question.imageUrl}
                alt={question.title || "Budaya Nusantara"}
                referrerPolicy="no-referrer"
                className="max-h-[45vh] w-auto rounded-2xl border border-slate-700 shadow-2xl object-contain"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center">
                {gameMode === "ANTHEM" ? (
                  <Music size={36} className="text-cyan-400" />
                ) : (
                  <Landmark size={36} className="text-amber-400" />
                )}
              </div>
            )}

            <div className="max-w-lg space-y-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                Jawaban Sebenarnya
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-white">
                {locationTitle}
              </h2>
              {question.funFact && (
                <p className="text-sm text-slate-300 leading-relaxed bg-slate-900/80 border border-slate-800 rounded-xl p-4">
                  {question.funFact}
                </p>
              )}
            </div>
          </div>
        )}
      </section>

      {/* PANEL KANAN: Skor Sementara / Akhir, Rincian Tiap Ronde, Rata-rata Waktu, & Badge X/Y */}
      <aside className="flex-1 lg:w-[42%] h-[54vh] lg:h-full bg-[#111827] flex flex-col overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between gap-3 bg-[#151D2E]">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 size={14} />
              {isFinished
                ? `Permainan Selesai — ${resolvedTotalRounds} Ronde`
                : currentRound && totalRounds
                ? `Hasil Ronde ${currentRound} / ${totalRounds}`
                : "Hasil Ronde"}
            </span>
            <h3 className="text-xl font-black text-white mt-0.5 flex items-center gap-2">
              <Trophy size={19} className="text-amber-400" />
              <span>{isFinished ? "Skor Akhir" : "Skor Sementara"}</span>
            </h3>
          </div>

          <span className="bg-slate-800 border border-slate-700 px-3 py-1 rounded-lg text-[11px] font-extrabold text-cyan-400 shrink-0">
            {gameMode}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {sortedPlayers.map((p, idx) => {
            const history = [...(p.roundHistory || [])].sort(
              (a, b) => a.round - b.round
            );
            const answeredCount = history.filter((h) => h.answered).length;
            const allAnswered =
              resolvedTotalRounds > 0 && answeredCount >= resolvedTotalRounds;
            const pinColor = playerColorMap.get(p.id) || PLAYER_PIN_COLORS[0];

            return (
              <div
                key={p.id}
                className={`rounded-2xl p-4 border space-y-3 ${
                  idx === 0
                    ? "bg-amber-500/10 border-amber-400/40"
                    : "bg-slate-900/85 border-slate-800"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                        idx === 0
                          ? "bg-amber-400 text-slate-950"
                          : idx === 1
                          ? "bg-slate-300 text-slate-950"
                          : idx === 2
                          ? "bg-amber-700 text-white"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {idx + 1}
                    </span>

                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/60"
                          style={{ backgroundColor: pinColor }}
                          title={`Warna pin: ${p.nickname}`}
                        />
                        <span className="text-sm font-extrabold text-white truncate">
                          {p.nickname}
                        </span>
                        {isFinished && (
                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded-full border shrink-0 ${
                              allAnswered
                                ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/40"
                                : "bg-amber-500/20 text-amber-300 border-amber-400/40"
                            }`}
                            title={`Berhasil menjawab ${answeredCount} dari ${resolvedTotalRounds} ronde`}
                          >
                            {answeredCount}/{resolvedTotalRounds}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px]">
                        <span className="text-amber-300 font-semibold flex items-center gap-1">
                          <Clock size={11} />
                          {isFinished
                            ? `Rata-rata: ${formatAverageDuration(history)}`
                            : formatGuessDuration(p.guessTimeSec)}
                        </span>
                        {!isFinished && typeof p.distanceKm === "number" && (
                          <span className="text-cyan-400 font-semibold">
                            {p.distanceKm.toFixed(2)} km
                          </span>
                        )}
                        {!isFinished && gameMode !== "PINPOINTING" && p.guessAnswer && (
                          <span className="text-slate-300 font-medium truncate max-w-[180px]">
                            “{p.guessAnswer}”
                          </span>
                        )}
                        {!isFinished && gameMode !== "PINPOINTING" && p.answerMatchType && (
                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                              p.answerMatchType === "CITY" || p.answerMatchType === "EXACT"
                                ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/40"
                                : p.answerMatchType === "PROVINCE"
                                ? "bg-amber-500/20 text-amber-300 border-amber-400/40"
                                : "bg-rose-500/20 text-rose-300 border-rose-400/40"
                            }`}
                          >
                            {p.answerMatchType === "CITY"
                              ? "Kota Tepat"
                              : p.answerMatchType === "PROVINCE"
                              ? "Provinsi Benar"
                              : p.answerMatchType === "EXACT"
                              ? "Tepat"
                              : "Kurang Tepat"}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    {!isFinished && (
                      <span className="text-xs font-extrabold text-emerald-400 block">
                        +{p.lastRoundScore.toLocaleString("id-ID")} pts
                      </span>
                    )}
                    <span className="text-base font-black text-white">
                      {p.score.toLocaleString("id-ID")}
                    </span>
                    {isFinished && (
                      <span className="block text-[10px] font-bold uppercase text-slate-400">
                        Total Poin
                      </span>
                    )}
                  </div>
                </div>

                {/* Breakdown Skor Tiap Ronde (saat permainan selesai) */}
                {isFinished && resolvedTotalRounds > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 pt-2.5 border-t border-white/10">
                    {Array.from({ length: resolvedTotalRounds }, (_, i) => {
                      const roundNum = i + 1;
                      const rec = history.find((h) => h.round === roundNum);
                      const answered = Boolean(rec?.answered);
                      const timeLabel =
                        rec?.guessTimeSec != null ? `${rec.guessTimeSec}d` : "—";
                      const distLabel =
                        typeof rec?.distanceKm === "number"
                          ? ` • ${rec.distanceKm.toFixed(1)} km`
                          : "";

                      return (
                        <div
                          key={roundNum}
                          title={
                            answered
                              ? `Ronde ${roundNum}: ${rec?.score.toLocaleString("id-ID")} pts • ${timeLabel}${distLabel}`
                              : `Ronde ${roundNum}: Tidak menjawab`
                          }
                          className={`rounded-lg px-2 py-1.5 text-center border text-[10px] ${
                            answered
                              ? "bg-slate-800/90 border-slate-700 text-slate-100"
                              : "bg-slate-950/60 border-slate-800/80 text-slate-500"
                          }`}
                        >
                          <div className="font-bold text-slate-400">R{roundNum}</div>
                          <div
                            className={`font-black ${
                              answered ? "text-emerald-400" : "text-slate-600"
                            }`}
                          >
                            {answered ? rec!.score.toLocaleString("id-ID") : "—"}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer Tombol Lanjut / Main Lagi / Keluar */}
        <div className="p-5 border-t border-slate-800 bg-[#151D2E] space-y-2">
          {isFinished ? (
            <>
              <div className="flex flex-col sm:flex-row gap-2.5">
                {isHost && (
                  <button
                    type="button"
                    onClick={onPlayAgain}
                    className="flex-1 bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black text-sm px-5 py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <RotateCcw size={16} />
                    <span>Main Lagi</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onBackHome}
                  className={`${
                    isHost ? "sm:w-auto bg-slate-800 hover:bg-slate-700 text-white" : "w-full bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950"
                  } font-black text-sm px-5 py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer`}
                >
                  <Home size={16} />
                  <span>Kembali ke Beranda</span>
                </button>
              </div>
              {!isHost && (
                <p className="text-center text-[11px] font-semibold text-slate-400">
                  Menunggu Host jika ingin memulai ulang permainan...
                </p>
              )}
            </>
          ) : isHost ? (
            <button
              type="button"
              onClick={onNextRound}
              className="w-full bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black text-sm px-6 py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <span>
                {currentRound && totalRounds && currentRound >= totalRounds
                  ? "Lihat Skor Akhir"
                  : "Lanjut ke Ronde Berikutnya"}
              </span>
              <ArrowRight size={17} />
            </button>
          ) : (
            <div className="w-full text-center text-xs font-bold text-slate-400 py-3 bg-slate-900/70 rounded-xl border border-slate-800">
              Menunggu Host melanjutkan ke ronde berikutnya...
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
