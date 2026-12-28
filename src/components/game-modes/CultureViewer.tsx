"use client";

import React, { useEffect, useState } from "react";
import {
  Landmark,
  Send,
  Sparkles,
  HelpCircle,
  MapPin,
  Globe,
  Maximize2,
  Minimize2,
} from "lucide-react";

interface CultureViewerProps {
  question: {
    title: string;
    category?: string;
    province: string;
    region?: string;
    imageUrl?: string;
    clueText: string;
    extraClue?: string;
    funFact?: string;
  };
  hasGuessed: boolean;
  onSubmitAnswer: (answer: string) => void;
}

const POPULAR_REGIONS = [
  "Sumatera Barat",
  "Sulawesi Selatan",
  "Papua",
  "Bali",
  "Aceh",
  "Jawa Timur",
  "Jawa Tengah",
  "Jawa Barat",
  "Maluku",
  "Nusa Tenggara Timur",
];

export default function CultureViewer({
  question,
  hasGuessed,
  onSubmitAnswer,
}: CultureViewerProps) {
  const [answer, setAnswer] = useState("");
  const [showSecondClue, setShowSecondClue] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [zoomImage, setZoomImage] = useState(false);

  useEffect(() => {
    setAnswer("");
    setShowSecondClue(false);
    setImgError(false);
    setZoomImage(false);
  }, [question?.title, question?.imageUrl]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!answer.trim() || hasGuessed) return;
    onSubmitAnswer(answer.trim());
  };

  return (
    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#1C140D] via-[#141824] to-[#0B0F19] px-4 pt-20 pb-8 overflow-y-auto">
      <div className="max-w-2xl w-full bg-slate-900/95 border border-amber-500/30 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5 my-auto">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30">
            <Landmark size={14} /> Budaya Nusantara — {question.category || "Warisan Adat"}
          </span>
          <span className="text-xs font-semibold text-slate-400 flex items-center gap-1">
            <Globe size={13} className="text-amber-400" /> Foto: Wikipedia & Wikimedia
          </span>
        </div>

        {/* Foto Asli Warisan Budaya dari Internet */}
        {question.imageUrl && !imgError && (
          <div
            className={`relative w-full ${
              zoomImage ? "h-80 sm:h-96" : "h-52 sm:h-64"
            } rounded-2xl overflow-hidden border border-amber-500/30 bg-slate-950 transition-all duration-300`}
          >
            <img
              src={question.imageUrl}
              alt="Warisan Budaya Nusantara"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => setZoomImage(!zoomImage)}
              className="absolute top-3 right-3 bg-black/75 hover:bg-black text-white p-2 rounded-xl border border-white/15 transition-colors cursor-pointer"
              title={zoomImage ? "Perkecil foto" : "Perbesar foto"}
            >
              {zoomImage ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </button>
          </div>
        )}

        {/* Kartu Deskripsi & Petunjuk Budaya */}
        <div className="bg-slate-950/90 border border-amber-500/20 rounded-2xl p-4 space-y-2.5">
          <p className="text-sm leading-relaxed text-slate-100 font-medium">
            {question.clueText}
          </p>

          {question.extraClue && (
            <div>
              {showSecondClue ? (
                <div className="bg-amber-950/40 border border-amber-500/25 rounded-xl p-3 text-xs text-amber-200">
                  <strong>Petunjuk Tambahan:</strong> {question.extraClue}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowSecondClue(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-400 hover:text-amber-300 cursor-pointer"
                >
                  <HelpCircle size={14} />
                  <span>Tampilkan Petunjuk Tambahan</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Pilihan Cepat Provinsi */}
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1">
            <MapPin size={12} className="text-amber-400" /> Pilihan Cepat Provinsi:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {POPULAR_REGIONS.map((prov) => (
              <button
                key={prov}
                type="button"
                disabled={hasGuessed}
                onClick={() => setAnswer(prov)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                  answer.toLowerCase() === prov.toLowerCase()
                    ? "bg-amber-600 border-amber-400 text-white"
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
            placeholder="Ketik provinsi asal atau nama budaya (misal: Sumatera Barat / Rumah Gadang)..."
            className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-400"
          />
          <button
            type="submit"
            disabled={hasGuessed || !answer.trim()}
            className="bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-extrabold px-6 py-3 rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Send size={16} />
            <span>{hasGuessed ? "Terkunci" : "Jawab"}</span>
          </button>
        </form>

        <p className="text-xs text-slate-400 flex items-center gap-1.5">
          <Sparkles size={13} className="text-emerald-400" />
          Jawaban benar akan menampilkan penjelasan lengkap dari Wikipedia di layar hasil ronde.
        </p>
      </div>
    </div>
  );
}
