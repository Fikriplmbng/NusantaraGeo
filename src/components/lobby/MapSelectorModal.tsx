"use client";

import React, { useState } from "react";
import { X, MapPin, Trash2, Check, Sparkles } from "lucide-react";
import type { CustomMapSummary } from "@/types/game";

interface MapSelectorModalProps {
  isOpen: boolean;
  maps: CustomMapSummary[];
  selectedMapId: string;
  onSelect: (map: CustomMapSummary) => void;
  onDeleteMap?: (mapId: string) => void;
  onClose: () => void;
}

export default function MapSelectorModal({
  isOpen,
  maps,
  selectedMapId,
  onSelect,
  onDeleteMap,
  onClose,
}: MapSelectorModalProps) {
  const [filter, setFilter] = useState<"ALL" | "OFFICIAL" | "CUSTOM">("ALL");

  if (!isOpen) return null;

  const filteredMaps = maps.filter((m) => {
    if (filter === "OFFICIAL") return m.isOfficial;
    if (filter === "CUSTOM") return !m.isOfficial;
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#23272A] border border-white/15 rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="bg-[#1B1E21] px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <MapPin size={16} className="text-[#26C6DA]" />
              Pilih Peta NusantaraGeo
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Pilih peta resmi atau peta kustom yang telah disimpan di database.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Tutup modal pilih peta"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-5 pt-3 flex items-center gap-2">
          {(
            [
              { id: "ALL", label: `Semua (${maps.length})` },
              {
                id: "OFFICIAL",
                label: `Official (${maps.filter((m) => m.isOfficial).length})`,
              },
              {
                id: "CUSTOM",
                label: `Custom (${maps.filter((m) => !m.isOfficial).length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded text-xs font-bold transition-colors cursor-pointer ${
                filter === tab.id
                  ? "bg-[#26C6DA] text-slate-950"
                  : "bg-[#2E3338] text-slate-300 hover:bg-[#3A4046]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filteredMaps.length === 0 ? (
            <div className="sm:col-span-2 bg-[#1B1E21] border border-white/10 rounded p-6 text-center text-xs text-slate-400">
              Belum ada peta dalam kategori ini.
            </div>
          ) : (
            filteredMaps.map((map) => {
              const isSelected = map.id === selectedMapId;
              return (
                <div
                  key={map.id}
                  onClick={() => {
                    onSelect(map);
                    onClose();
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelect(map);
                      onClose();
                    }
                  }}
                  className={`rounded-md p-4 border transition-all flex flex-col justify-between gap-2 cursor-pointer ${
                    isSelected
                      ? "bg-[#2B3D44] border-[#26C6DA] shadow-lg shadow-cyan-500/10"
                      : "bg-[#2E3338] border-white/10 hover:border-white/30"
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded flex items-center gap-1 ${
                          map.isOfficial
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-indigo-500 text-white"
                        }`}
                      >
                        {map.isOfficial ? (
                          "OFFICIAL"
                        ) : (
                          <>
                            <Sparkles size={10} /> CUSTOM
                          </>
                        )}
                      </span>
                      <span className="text-[10px] font-mono text-slate-300 bg-black/30 px-1.5 py-0.5 rounded">
                        {map.supportedMode}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <h4 className="text-sm font-extrabold text-white truncate">
                        {map.title}
                      </h4>
                      {isSelected && (
                        <Check size={15} className="text-[#26C6DA] shrink-0" />
                      )}
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-2">
                      {map.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[11px]">
                    <span className="text-amber-300 font-bold flex items-center gap-1">
                      <MapPin size={11} /> {map.drops} drops
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400 truncate max-w-[110px]">
                        {map.authorName}
                      </span>
                      {!map.isOfficial && onDeleteMap && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteMap(map.id);
                          }}
                          className="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 cursor-pointer"
                          title="Hapus peta kustom"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
