"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Music,
  Play,
  Square,
  Volume2,
  Send,
  Sparkles,
  MapPin,
  Youtube,
} from "lucide-react";

interface AnthemPlayerProps {
  question: {
    id?: string;
    title: string;
    province: string;
    region?: string;
    youtubeVideoId?: string;
    lyricsHint?: string;
    melodyNotes?: { freq: number; dur: number }[];
    funFact?: string;
  };
  hasGuessed: boolean;
  onSubmitAnswer: (answer: string) => void;
}

const DEFAULT_MELODY = [
  { freq: 261.63, dur: 0.35 },
  { freq: 329.63, dur: 0.35 },
  { freq: 392.0, dur: 0.45 },
  { freq: 329.63, dur: 0.35 },
  { freq: 293.66, dur: 0.35 },
  { freq: 349.23, dur: 0.45 },
  { freq: 329.63, dur: 0.6 },
];

const QUICK_PROVINCES = [
  "Nasional (Indonesia)",
  "Maluku",
  "Papua",
  "Jawa Tengah",
  "Kalimantan Selatan",
  "Riau",
  "Jawa Barat",
  "Aceh",
  "Sulawesi Selatan",
  "Nusa Tenggara Timur",
];

export default function AnthemPlayer({
  question,
  hasGuessed,
  onSubmitAnswer,
}: AnthemPlayerProps) {
  const [answer, setAnswer] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [ytMounted, setYtMounted] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const stopFlagRef = useRef(false);

  const sendYouTubeCommand = (func: "playVideo" | "pauseVideo" | "stopVideo") => {
    if (!iframeRef.current?.contentWindow) return;
    iframeRef.current.contentWindow.postMessage(
      JSON.stringify({ event: "command", func, args: [] }),
      "*"
    );
  };

  const stopAllAudio = () => {
    stopFlagRef.current = true;
    setIsPlaying(false);
    sendYouTubeCommand("pauseVideo");

    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  };

  const playSynthBackup = async () => {
    stopFlagRef.current = false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    audioCtxRef.current = ctx;
    setIsPlaying(true);

    const notes =
      question.melodyNotes && question.melodyNotes.length > 0
        ? question.melodyNotes
        : DEFAULT_MELODY;

    for (const note of notes) {
      if (stopFlagRef.current) break;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(note.freq, ctx.currentTime);

      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + note.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + note.dur);

      await new Promise((res) => setTimeout(res, note.dur * 1000 + 45));
    }

    if (!stopFlagRef.current) {
      setIsPlaying(false);
    }
  };

  const handleTogglePlay = async () => {
    if (isPlaying) {
      stopAllAudio();
      return;
    }

    // Jika ID video YouTube tersedia, putar audio langsung dari YouTube IFrame tersembunyi
    if (question.youtubeVideoId) {
      if (!ytMounted) {
        setYtMounted(true);
      } else {
        sendYouTubeCommand("playVideo");
      }
      setIsPlaying(true);
      return;
    }

    // Cadangan jika server sedang offline
    await playSynthBackup();
  };

  useEffect(() => {
    setAnswer("");
    setYtMounted(false);
    stopAllAudio();
    return () => stopAllAudio();
  }, [question?.title, question?.youtubeVideoId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!answer.trim() || hasGuessed) return;
    stopAllAudio();
    onSubmitAnswer(answer.trim());
  };

  return (
    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0B132B] via-[#131A2B] to-[#0B0F19] px-4 pt-20 pb-8 overflow-y-auto">
      <div className="max-w-2xl w-full bg-slate-900/95 border border-blue-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 my-auto relative overflow-hidden">
        {/* YouTube IFrame Tersembunyi (judul & video tertutup agar tidak membocorkan jawaban) */}
        {question.youtubeVideoId && ytMounted && (
          <div className="w-[200px] h-[112px] opacity-0 pointer-events-none absolute -top-40 -left-40 overflow-hidden">
            <iframe
              ref={iframeRef}
              width="200"
              height="112"
              src={`https://www.youtube-nocookie.com/embed/${question.youtubeVideoId}?enablejsapi=1&autoplay=1&controls=0&loop=1&playlist=${question.youtubeVideoId}`}
              title="Audio Lagu Nusantara"
              allow="autoplay; encrypted-media"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30">
            <Music size={14} /> Tebak Lagu Daerah & Nasional
          </span>
          <span className="text-xs text-slate-400 font-semibold flex items-center gap-1.5">
            {question.youtubeVideoId ? (
              <>
                <Youtube size={15} className="text-rose-500" />
                Audio Stream YouTube
              </>
            ) : (
              <>
                <Volume2 size={14} className="text-cyan-400" />
                Audio Synthesizer
              </>
            )}
          </span>
        </div>

        {/* Pemutar Audio & Equalizer Visual */}
        <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-6 flex flex-col items-center text-center space-y-4">
          <div className="flex items-end justify-center gap-1.5 h-14">
            {[28, 48, 36, 54, 42, 50, 32, 46, 38].map((h, i) => (
              <div
                key={i}
                style={{ height: isPlaying ? `${h}px` : "12px" }}
                className={`w-2.5 rounded-full transition-all duration-200 ${
                  isPlaying
                    ? "bg-gradient-to-t from-rose-500 via-blue-400 to-cyan-300 animate-pulse"
                    : "bg-slate-700"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleTogglePlay}
            className={`px-6 py-3 rounded-xl font-extrabold text-sm flex items-center gap-2.5 shadow-lg transition-all cursor-pointer ${
              isPlaying
                ? "bg-rose-600 hover:bg-rose-500 text-white"
                : "bg-gradient-to-r from-blue-500 to-cyan-400 hover:from-blue-400 hover:to-cyan-300 text-slate-950"
            }`}
          >
            {isPlaying ? (
              <>
                <Square size={16} className="fill-white" />
                <span>Hentikan Lagu</span>
              </>
            ) : (
              <>
                <Play size={16} className="fill-slate-950" />
                <span>Putar Lagu dari YouTube</span>
              </>
            )}
          </button>

          {question.lyricsHint && (
            <div className="bg-blue-950/40 border border-blue-500/20 rounded-xl px-4 py-3 text-sm italic text-blue-200 max-w-lg">
              &ldquo;{question.lyricsHint}&rdquo;
            </div>
          )}
        </div>

        {/* Pilihan Cepat Provinsi */}
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1">
            <MapPin size={12} className="text-cyan-400" /> Pilihan Cepat Asal Daerah:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROVINCES.map((prov) => (
              <button
                key={prov}
                type="button"
                disabled={hasGuessed}
                onClick={() => setAnswer(prov)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                  answer.toLowerCase() === prov.toLowerCase()
                    ? "bg-blue-600 border-blue-400 text-white"
                    : "bg-slate-800/90 border-slate-700 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {prov}
              </button>
            ))}
          </div>
        </div>

        {/* Form Jawaban */}
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            disabled={hasGuessed}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Ketik asal provinsi atau judul lagu (misal: Maluku / Rasa Sayange)..."
            className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            disabled={hasGuessed || !answer.trim()}
            className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold px-6 py-3 rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Send size={16} />
            <span>{hasGuessed ? "Terkunci" : "Jawab"}</span>
          </button>
        </form>

        <p className="text-xs text-slate-400 flex items-center gap-1.5">
          <Sparkles size={13} className="text-amber-400" />
          Judul video YouTube disembunyikan otomatis selama ronde berlangsung. Tebak{" "}
          <strong>Provinsi asal</strong> atau <strong>Judul Lagunya</strong>.
        </p>
      </div>
    </div>
  );
}
