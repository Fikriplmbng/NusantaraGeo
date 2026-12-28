"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Building2,
  Compass,
  Loader2,
  MapPin,
  Send,
  CheckCircle2,
  Heart,
  XCircle,
} from "lucide-react";
import type { AutocompleteItem } from "@/types/game";

interface CityCountryInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  hasGuessed: boolean;
  wrongGuesses?: string[];
  maxLives?: number;
}

export default function CityCountryInput({
  value,
  onChange,
  onSubmit,
  hasGuessed,
  wrongGuesses = [],
  maxLives = 3,
}: CityCountryInputProps) {
  const [suggestions, setSuggestions] = useState<AutocompleteItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const prevWrongCountRef = useRef(wrongGuesses.length);

  const livesLeft = Math.max(0, maxLives - wrongGuesses.length);
  const outOfLives = livesLeft === 0;

  // Bersihkan input otomatis ketika ada jawaban salah baru (dan nyawa masih tersisa)
  useEffect(() => {
    if (wrongGuesses.length > prevWrongCountRef.current && !outOfLives && !hasGuessed) {
      onChange("");
      setSuggestions([]);
      setIsOpen(false);
      inputRef.current?.focus();
    }
    prevWrongCountRef.current = wrongGuesses.length;
  }, [wrongGuesses.length, outOfLives, hasGuessed, onChange]);

  // Tutup dropdown saat klik di luar
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch saran autocomplete dengan debounce 150ms
  useEffect(() => {
    if (hasGuessed || outOfLives) {
      setIsOpen(false);
      return;
    }

    const trimmed = value.trim();
    if (!trimmed) {
      setSuggestions([]);
      setActiveIndex(-1);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const res = await fetch(
          `/api/autocomplete?q=${encodeURIComponent(trimmed)}&limit=8`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data?.results)) {
          setSuggestions(data.results);
          setActiveIndex(data.results.length > 0 ? 0 : -1);
          setIsOpen(true);
        }
      } catch (err) {
        if ((err as Error)?.name !== "AbortError") {
          setSuggestions([]);
        }
      } finally {
        setIsLoading(false);
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, hasGuessed, outOfLives]);

  const handleSelectSuggestion = (item: AutocompleteItem) => {
    onChange(item.value);
    setIsOpen(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape" && isOpen) {
      e.preventDefault();
      e.stopPropagation();
      setIsOpen(false);
      return;
    }

    if (!isOpen || suggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? suggestions.length - 1 : prev - 1
      );
    } else if (e.key === "Enter" && activeIndex >= 0) {
      const selected = suggestions[activeIndex];
      if (selected && selected.value.toLowerCase() !== value.trim().toLowerCase()) {
        e.preventDefault();
        handleSelectSuggestion(selected);
      }
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (hasGuessed || outOfLives || !value.trim()) return;
    setIsOpen(false);
    onSubmit(value.trim());
  };

  const isDisabled = hasGuessed || outOfLives;

  return (
    <div
      ref={containerRef}
      className="fixed bottom-14 sm:bottom-6 left-1/2 -translate-x-1/2 z-30 w-full max-w-xl px-4 space-y-2"
    >
      {/* Dropdown saran autocomplete di atas indikator */}
      {isOpen && !isDisabled && value.trim().length > 0 && (
        <div className="bg-[#0A1628]/95 border border-[#234168] rounded-2xl shadow-2xl backdrop-blur-md overflow-hidden">
          {suggestions.length === 0 && !isLoading ? (
            <div className="px-4 py-3 text-xs text-slate-400 text-center">
              Tidak ada saran cocok — Anda tetap bisa langsung mengirim jawaban.
            </div>
          ) : (
            <ul className="max-h-56 overflow-y-auto divide-y divide-[#234168]/40">
              {suggestions.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <li key={`${item.type}-${item.value}`}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelectSuggestion(item)}
                      className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        isActive ? "bg-[#162E4E]" : "hover:bg-[#10223A]"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {item.type === "CITY" ? (
                          <Building2
                            size={15}
                            className="text-[#1FA87A] shrink-0"
                          />
                        ) : (
                          <Compass
                            size={15}
                            className="text-[#E8B84B] shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <span className="block text-sm font-bold text-white truncate">
                            {item.type === "CITY" ? item.city : item.province}
                          </span>
                          {item.type === "CITY" && (
                            <span className="block text-[11px] text-slate-400 truncate">
                              {item.province}
                            </span>
                          )}
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0 ${
                          item.type === "CITY"
                            ? "bg-[#1FA87A]/15 text-[#1FA87A] border-[#1FA87A]/40"
                            : "bg-[#E8B84B]/15 text-[#E8B84B] border-[#E8B84B]/40"
                        }`}
                      >
                        {item.type === "CITY" ? "Kota" : "Provinsi"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* Indikator 3 Nyawa / Streak & Daftar Jawaban Salah */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0A1628]/90 border border-[#234168] rounded-xl px-3.5 py-2 backdrop-blur-md shadow-xl">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#E8B84B]">
            Streak:
          </span>
          <div className="flex items-center gap-1" title={`${livesLeft} dari ${maxLives} nyawa tersisa`}>
            {Array.from({ length: maxLives }, (_, i) => {
              const alive = i < livesLeft;
              return (
                <Heart
                  key={i}
                  size={16}
                  className={
                    alive
                      ? "text-[#D95F3B] fill-[#D95F3B] transition-all"
                      : "text-slate-600 transition-all"
                  }
                />
              );
            })}
          </div>
          <span className="text-[11px] font-bold text-slate-300 font-mono">
            {livesLeft}/{maxLives}
          </span>
        </div>

        {/* Chip jawaban salah yang sudah dicoba */}
        {wrongGuesses.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {wrongGuesses.map((wg, idx) => (
              <span
                key={`${wg}-${idx}`}
                className="inline-flex items-center gap-1 bg-rose-500/15 border border-rose-500/40 text-rose-300 text-[11px] font-bold px-2 py-0.5 rounded-full"
              >
                <XCircle size={11} />
                {wg}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Bar Input Utama */}
      <form
        onSubmit={handleFormSubmit}
        className={`bg-[#0A1628]/95 border p-2.5 rounded-2xl shadow-2xl backdrop-blur-md flex items-center gap-2 transition-colors ${
          outOfLives
            ? "border-rose-500/50"
            : hasGuessed
            ? "border-[#1FA87A]/60"
            : "border-[#234168] focus-within:border-[#E8B84B]"
        }`}
      >
        <div className="pl-2 text-[#E8B84B] shrink-0">
          {outOfLives ? (
            <XCircle size={18} className="text-rose-400" />
          ) : hasGuessed ? (
            <CheckCircle2 size={18} className="text-[#1FA87A]" />
          ) : isLoading ? (
            <Loader2 size={18} className="animate-spin text-[#E8B84B]" />
          ) : (
            <MapPin size={18} />
          )}
        </div>

        <input
          ref={inputRef}
          type="text"
          disabled={isDisabled}
          value={outOfLives ? "" : value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => {
            if (suggestions.length > 0 && !isDisabled) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          placeholder={
            outOfLives
              ? "Nyawa habis — jelajahi Street View hingga waktu habis..."
              : hasGuessed
              ? "Jawaban benar! Menunggu ronde selesai..."
              : "Ketik nama Kota atau Provinsi (misal: Bukittinggi, Jogja)..."
          }
          className="flex-1 bg-[#10223A] border border-[#234168]/70 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-white placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:border-[#E8B84B] disabled:opacity-75"
        />

        <button
          type="submit"
          disabled={isDisabled || !value.trim()}
          className="bg-gradient-to-r from-[#1FA87A] to-[#178E66] hover:from-[#28BC8A] hover:to-[#1FA87A] disabled:opacity-45 text-[#0A1628] font-extrabold text-sm px-5 py-2.5 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer disabled:cursor-not-allowed shrink-0"
        >
          <Send size={15} />
          <span>{outOfLives ? "Habis" : hasGuessed ? "Benar" : "Tebak"}</span>
        </button>
      </form>
    </div>
  );
}
