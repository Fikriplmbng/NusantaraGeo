"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Crosshair,
  Building2,
  Music,
  Landmark,
  EyeOff,
  MapPin,
  Shuffle,
  Sliders,
  Bookmark,
  Star,
  RotateCcw,
  Check,
  Sparkles,
} from "lucide-react";
import MapSelectorModal from "./MapSelectorModal";
import { INDONESIA_LOCATIONS } from "@/data/indonesia-locations";
import type { CustomMapSummary } from "@/types/game";

interface HostSettingsPanelProps {
  settings: {
    mapId: string;
    gameMode: string;
    cameraControl: "NORMAL" | "NO_MOVE" | "NMPZ";
    roundTimeSec: number;
    totalRounds: number;
    pinpointSubmitMode?: "LOCK" | "ALLOW_CHANGE";
    scoreMode?: string;
    includeProvinceBonus?: boolean;
    hideCompass?: boolean;
    noDuplicateDrops?: boolean;
  };
  isHost: boolean;
  onUpdateSettings: (newSettings: any) => void;
}

const AVAILABLE_MAPS = [
  {
    id: "map-id-jelajah-nusantara",
    title: "Jelajah Nusantara",
    author: "NusantaraGeo Official",
    drops: INDONESIA_LOCATIONS.length,
    rating: "4.9",
    reviews: "1.420",
    badge: "OFFICIAL",
    defaultMode: "PINPOINTING",
    gradient: "from-emerald-900 via-teal-800 to-slate-900",
    description: `${INDONESIA_LOCATIONS.length} titik lokasi dari 38 provinsi, Sabang sampai Merauke.`,
  },
  {
    id: "map-id-anthem-nusantara",
    title: "Lagu Daerah & Kebangsaan",
    author: "NusantaraGeo Audio",
    drops: 25,
    rating: "4.8",
    reviews: "890",
    badge: "OFFICIAL",
    defaultMode: "ANTHEM",
    gradient: "from-blue-900 via-indigo-800 to-slate-900",
    description: "Koleksi instrumen dan lagu tradisional berbagai provinsi.",
  },
  {
    id: "map-id-warisan-budaya",
    title: "Warisan Budaya & Adat",
    author: "NusantaraGeo Culture",
    drops: 30,
    rating: "4.9",
    reviews: "1.105",
    badge: "OFFICIAL",
    defaultMode: "CULTURE",
    gradient: "from-amber-900 via-orange-800 to-slate-900",
    description: "Rumah adat, pakaian tradisional, dan situs sejarah Nusantara.",
  },
];

const LOBBY_MODES = [
  {
    id: "PINPOINTING",
    label: "Pinpointing",
    icon: Crosshair,
    mapId: "map-id-jelajah-nusantara",
    cameraControl: "NORMAL",
  },
  {
    id: "CITY_COUNTRY",
    label: "Kota & Provinsi",
    icon: Building2,
    mapId: "map-id-jelajah-nusantara",
    cameraControl: "NORMAL",
  },
  {
    id: "ANTHEM",
    label: "Lagu & Anthem",
    icon: Music,
    mapId: "map-id-anthem-nusantara",
    cameraControl: "NORMAL",
  },
  {
    id: "CULTURE",
    label: "Budaya Nusantara",
    icon: Landmark,
    mapId: "map-id-warisan-budaya",
    cameraControl: "NORMAL",
  },
  {
    id: "NMPZ_MODE",
    label: "NMPZ Hardcore",
    icon: EyeOff,
    mapId: "map-id-jelajah-nusantara",
    cameraControl: "NMPZ",
  },
];

const GLOBAL_PRESETS = [
  {
    name: "Standar Nusantara (60d)",
    desc: "5 ronde, 60 detik per ronde, pergerakan bebas.",
    config: {
      gameMode: "PINPOINTING",
      cameraControl: "NORMAL",
      roundTimeSec: 60,
      totalRounds: 5,
    },
  },
  {
    name: "Speed Blitz (30d)",
    desc: "5 ronde cepat, 30 detik untuk insting kilat.",
    config: {
      gameMode: "PINPOINTING",
      cameraControl: "NORMAL",
      roundTimeSec: 30,
      totalRounds: 5,
    },
  },
  {
    name: "NMPZ Tanpa Gerak",
    desc: "Kamera terkunci total (No Move, Pan, Zoom).",
    config: {
      gameMode: "PINPOINTING",
      cameraControl: "NMPZ",
      roundTimeSec: 45,
      totalRounds: 5,
    },
  },
  {
    name: "Kuis Budaya & Lagu",
    desc: "Mode edukasi tebak warisan budaya Indonesia.",
    config: {
      gameMode: "CULTURE",
      mapId: "map-id-warisan-budaya",
      cameraControl: "NORMAL",
      roundTimeSec: 45,
      totalRounds: 5,
    },
  },
];

export default function HostSettingsPanel({
  settings,
  isHost,
  onUpdateSettings,
}: HostSettingsPanelProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"GLOBAL" | "USER" | "ADVANCED">("ADVANCED");
  const [userPresets, setUserPresets] = useState<any[]>([]);
  const [savedToast, setSavedToast] = useState(false);
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const [dbMaps, setDbMaps] = useState<CustomMapSummary[]>([]);

  // State lokal tambahan untuk pengaturan lanjutan Geotastic
  const [lifebarDuel, setLifebarDuel] = useState(false);
  const [scoreMode, setScoreMode] = useState(settings.scoreMode || "BY_DISTANCE");
  const [includeProvince, setIncludeProvince] = useState(
    settings.includeProvinceBonus ?? true
  );
  const [autoAlignRoad, setAutoAlignRoad] = useState(true);
  const [noDuplicateDrops, setNoDuplicateDrops] = useState(
    settings.noDuplicateDrops ?? true
  );
  const [hideClues, setHideClues] = useState(false);
  const [hideCompass, setHideCompass] = useState(settings.hideCompass ?? false);

  useEffect(() => {
    const raw = localStorage.getItem("nusantarageo_user_presets");
    if (raw) {
      try {
        setUserPresets(JSON.parse(raw));
      } catch {
        setUserPresets([]);
      }
    }

    const loadMaps = async () => {
      try {
        const res = await fetch("/api/maps");
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data?.maps)) {
          setDbMaps(data.maps);
        }
      } catch {
        // Fallback ke AVAILABLE_MAPS lokal jika DB belum aktif
      }
    };
    void loadMaps();
  }, []);

  const mergedMaps: CustomMapSummary[] = (() => {
    const byId = new Map<string, CustomMapSummary>();
    for (const m of AVAILABLE_MAPS) {
      byId.set(m.id, {
        id: m.id,
        title: m.title,
        description: m.description,
        supportedMode: m.defaultMode as CustomMapSummary["supportedMode"],
        authorName: m.author,
        isOfficial: true,
        maxDistanceKm: 2500,
        drops: m.drops,
      });
    }
    for (const m of dbMaps) {
      byId.set(m.id, m);
    }
    return Array.from(byId.values());
  })();

  const selectedSummary =
    mergedMaps.find((m) => m.id === settings.mapId) || mergedMaps[0];
  const officialVisual = AVAILABLE_MAPS.find((m) => m.id === selectedSummary.id);

  const currentMap = {
    id: selectedSummary.id,
    title: selectedSummary.title,
    author: selectedSummary.authorName,
    drops: selectedSummary.drops,
    rating: officialVisual?.rating || "5.0",
    reviews: officialVisual?.reviews || (selectedSummary.isOfficial ? "—" : "Custom"),
    badge: selectedSummary.isOfficial ? "OFFICIAL" : "CUSTOM",
    defaultMode: selectedSummary.supportedMode,
    gradient:
      officialVisual?.gradient || "from-indigo-900 via-purple-900 to-slate-900",
    description: selectedSummary.description,
  };

  const activeModeTileId =
    settings.gameMode === "PINPOINTING" && settings.cameraControl === "NMPZ"
      ? "NMPZ_MODE"
      : settings.gameMode;

  const handleSelectModeTile = (tile: (typeof LOBBY_MODES)[number]) => {
    if (!isHost) return;
    const resolvedGameMode =
      tile.id === "NMPZ_MODE" ? "PINPOINTING" : tile.id;
    onUpdateSettings({
      gameMode: resolvedGameMode,
      mapId: tile.mapId,
      cameraControl: tile.cameraControl,
    });
  };

  const handleSelectMap = (map: CustomMapSummary) => {
    if (!isHost) return;
    onUpdateSettings({
      mapId: map.id,
      gameMode: map.supportedMode,
    });
  };

  const handleDeleteMap = async (mapId: string) => {
    try {
      const res = await fetch(`/api/maps?id=${encodeURIComponent(mapId)}`, {
        method: "DELETE",
      });
      if (!res.ok) return;
      setDbMaps((prev) => prev.filter((m) => m.id !== mapId));
      if (settings.mapId === mapId) {
        onUpdateSettings({
          mapId: "map-id-jelajah-nusantara",
          gameMode: "PINPOINTING",
        });
      }
    } catch {
      // Abaikan error jaringan sementara
    }
  };

  const handleOpenMapModal = () => {
    if (!isHost) return;
    setIsMapModalOpen(true);
  };

  const handleRandomMap = () => {
    if (!isHost || mergedMaps.length === 0) return;
    const randomMap =
      mergedMaps[Math.floor(Math.random() * mergedMaps.length)];
    onUpdateSettings({
      mapId: randomMap.id,
      gameMode: randomMap.supportedMode,
    });
  };

  const handleSavePreset = () => {
    const newPreset = {
      name: `Preset #${userPresets.length + 1} (${settings.gameMode})`,
      desc: `${settings.totalRounds} ronde • ${
        settings.roundTimeSec === 0 ? "Tanpa batas" : `${settings.roundTimeSec}d`
      } • ${settings.cameraControl}`,
      config: { ...settings },
    };
    const updated = [newPreset, ...userPresets].slice(0, 6);
    setUserPresets(updated);
    localStorage.setItem("nusantarageo_user_presets", JSON.stringify(updated));
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  return (
    <div className="bg-[#10223A]/95 border border-[#234168] rounded-2xl shadow-2xl overflow-hidden text-slate-200">
      {/* TOP SUB-TABS */}
      <div className="grid grid-cols-3 bg-[#0A1628] border-b border-[#234168] text-xs font-extrabold tracking-wider uppercase">
        <button
          type="button"
          onClick={() => setActiveTab("GLOBAL")}
          className={`py-3.5 px-4 flex items-center justify-center gap-2 transition-colors border-b-2 ${
            activeTab === "GLOBAL"
              ? "bg-[#162E4E] text-[#E8B84B] border-[#E8B84B]"
              : "text-slate-400 border-transparent hover:text-slate-200"
          }`}
        >
          <Sparkles size={14} />
          <span className="truncate">Preset Resmi</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("USER")}
          className={`py-3.5 px-4 flex items-center justify-center gap-2 transition-colors border-b-2 ${
            activeTab === "USER"
              ? "bg-[#162E4E] text-[#E8B84B] border-[#E8B84B]"
              : "text-slate-400 border-transparent hover:text-slate-200"
          }`}
        >
          <Bookmark size={14} />
          <span className="truncate">Preset Saya</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("ADVANCED")}
          className={`py-3.5 px-4 flex items-center justify-center gap-2 transition-colors border-b-2 ${
            activeTab === "ADVANCED"
              ? "bg-[#162E4E] text-[#E8B84B] border-[#E8B84B]"
              : "text-slate-400 border-transparent hover:text-slate-200"
          }`}
        >
          <Sliders size={14} />
          <span className="truncate">Pengaturan</span>
        </button>
      </div>

      {/* TAB 1: GLOBAL PRESETS */}
      {activeTab === "GLOBAL" && (
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Preset Resmi NusantaraGeo</h2>
            {!isHost && (
              <span className="text-xs text-amber-400 font-semibold">
                Hanya Host yang dapat mengubah preset
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {GLOBAL_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                disabled={!isHost}
                onClick={() => {
                  onUpdateSettings(preset.config);
                  setActiveTab("ADVANCED");
                }}
                className="text-left bg-[#2E3338] hover:bg-[#363C42] disabled:opacity-60 border border-white/10 p-4 rounded transition-colors"
              >
                <div className="font-bold text-white text-sm">{preset.name}</div>
                <p className="text-xs text-slate-400 mt-1">{preset.desc}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: USER PRESETS */}
      {activeTab === "USER" && (
        <div className="p-6 space-y-4">
          <h2 className="text-lg font-bold text-white">Preset Tersimpan Anda</h2>
          {userPresets.length === 0 ? (
            <div className="bg-[#1B1E21] border border-white/10 rounded p-8 text-center text-sm text-slate-400">
              Belum ada preset tersimpan. Atur konfigurasi di tab{" "}
              <strong className="text-white">ADVANCED OPTIONS</strong> lalu klik{" "}
              <strong className="text-white">SAVE AS PRESET</strong>.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {userPresets.map((preset, i) => (
                <button
                  key={i}
                  type="button"
                  disabled={!isHost}
                  onClick={() => {
                    onUpdateSettings(preset.config);
                    setActiveTab("ADVANCED");
                  }}
                  className="text-left bg-[#2E3338] hover:bg-[#363C42] border border-white/10 p-4 rounded transition-colors"
                >
                  <div className="font-bold text-cyan-400 text-sm">{preset.name}</div>
                  <p className="text-xs text-slate-400 mt-1">{preset.desc}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ADVANCED OPTIONS (Tampilan Utama Referensi Geotastic) */}
      {activeTab === "ADVANCED" && (
        <div className="p-5 sm:p-6 space-y-5">
          {/* Header Row */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold text-white tracking-tight">
                Pengaturan Lanjutan
              </h2>
              {!isHost && (
                <p className="text-xs text-amber-400 mt-0.5">
                  Mode penonton pengaturan — menunggu Host memulai permainan
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleSavePreset}
              className="flex items-center gap-2 bg-[#363B40] hover:bg-[#434950] text-slate-100 text-xs font-bold uppercase tracking-wider px-3.5 py-2 rounded border border-white/15 transition-colors cursor-pointer"
            >
              {savedToast ? (
                <>
                  <Check size={14} className="text-emerald-400" />
                  <span>PRESET TERSIMPAN</span>
                </>
              ) : (
                <>
                  <Bookmark size={14} />
                  <span>SAVE AS PRESET</span>
                </>
              )}
            </button>
          </div>

          {/* 5 KARTU MODE HORIZONTAL (Gaya Geotastic) */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {LOBBY_MODES.map((tile) => {
              const Icon = tile.icon;
              const isSelected = activeModeTileId === tile.id;
              return (
                <button
                  key={tile.id}
                  type="button"
                  disabled={!isHost}
                  onClick={() => handleSelectModeTile(tile)}
                  className={`rounded-xl p-3.5 flex flex-col items-center justify-center gap-2.5 transition-all border ${
                    isSelected
                      ? "bg-[#D95F3B] border-[#E8B84B]/70 text-white shadow-lg shadow-[#D95F3B]/25 scale-[1.02]"
                      : "bg-[#162E4E] hover:bg-[#1E3D66] border-[#234168] text-slate-200"
                  } ${!isHost ? "cursor-default" : "cursor-pointer"}`}
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      isSelected
                        ? "bg-white text-[#D95F3B]"
                        : "bg-white/90 text-[#0A1628]"
                    }`}
                  >
                    <Icon size={20} strokeWidth={2.5} />
                  </div>
                  <span className="text-xs font-extrabold tracking-wide text-center leading-tight">
                    {tile.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* SEKSI PEMILIHAN PETA (Kiri: Tombol Aksi Map | Kanan: Kartu Visual Map) */}
          <div className="bg-[#1B1E21]/80 border border-white/10 rounded-md p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
              {/* Kolom Kiri Kontrol Map */}
              <div className="md:col-span-5 flex flex-col justify-between space-y-2.5">
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={handleOpenMapModal}
                  className="w-full bg-[#1FA87A] hover:bg-[#28BC8A] disabled:opacity-60 text-[#0A1628] font-extrabold text-xs uppercase tracking-wider py-2.5 px-3 rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <MapPin size={15} />
                  GANTI PETA...
                </button>

                <button
                  type="button"
                  disabled={!isHost}
                  onClick={handleRandomMap}
                  className="w-full bg-[#2B3035] hover:bg-[#353B42] disabled:opacity-60 text-slate-200 font-bold text-xs uppercase tracking-wider py-2 px-3 rounded border border-white/15 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Shuffle size={14} />
                  RANDOM MAP
                </button>

                <div className="pt-1 text-center">
                  <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    <span className="h-px bg-white/10 flex-1" />
                    <span>MAP CUSTOMIZATION</span>
                    <span className="h-px bg-white/10 flex-1" />
                  </div>
                  <p className="text-xs font-extrabold text-amber-400 mt-1.5 flex items-center justify-center gap-1">
                    <MapPin size={13} /> {currentMap.drops} DROP LOCATIONS
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => router.push("/map-builder")}
                  className="w-full bg-[#2B3035] hover:bg-[#353B42] text-slate-200 font-bold text-xs uppercase tracking-wider py-2 px-3 rounded border border-white/15 transition-colors cursor-pointer"
                >
                  CUSTOMIZE MAP
                </button>
              </div>

              {/* Kolom Kanan Kartu Banner Map */}
              <div
                className={`md:col-span-7 rounded-md bg-gradient-to-br ${currentMap.gradient} border border-white/15 p-4 flex flex-col justify-between relative overflow-hidden min-h-[168px]`}
              >
                <div className="flex items-center justify-between">
                  <span className="bg-emerald-500 text-slate-950 text-[10px] font-black uppercase px-2 py-0.5 rounded">
                    {currentMap.badge}
                  </span>
                  <span className="text-[11px] font-mono text-white/75 bg-black/30 px-2 py-0.5 rounded">
                    {currentMap.defaultMode}
                  </span>
                </div>

                <div className="my-auto pt-4">
                  <h3 className="text-xl font-extrabold text-white drop-shadow">
                    {currentMap.title}
                  </h3>
                  <p className="text-xs text-slate-200/90 mt-0.5">
                    {currentMap.description}
                  </p>
                  <p className="text-[11px] text-slate-300/75 mt-1">
                    Map oleh <strong className="text-white">{currentMap.author}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-3 text-xs pt-2 border-t border-white/10">
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {[...Array(5)].map((_, idx) => (
                      <Star key={idx} size={12} className="fill-amber-400" />
                    ))}
                    <span className="text-slate-200 ml-1 font-semibold">
                      ({currentMap.reviews})
                    </span>
                  </div>
                  <span className="text-amber-300 font-bold flex items-center gap-1">
                    <MapPin size={12} /> {currentMap.drops} drops
                  </span>
                </div>
              </div>
            </div>

            {/* Bar Tombol Apply Preferred Settings */}
            <button
              type="button"
              disabled={!isHost}
              onClick={() =>
                onUpdateSettings({
                  roundTimeSec: 60,
                  totalRounds: 5,
                  cameraControl: "NORMAL",
                })
              }
              className="w-full bg-[#2B3035] hover:bg-[#353B42] disabled:opacity-60 text-slate-300 text-[11px] font-bold uppercase tracking-wider py-2 rounded border border-white/10 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw size={13} />
              APPLY PREFERRED GAME SETTINGS OF THIS MAP
            </button>
          </div>

          {/* 3 KOLOM PENGATURAN LANJUTAN (Scoring | Gameplay | Map Settings) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-1 text-xs">
            {/* KOLOM 1: SCORING SETTINGS */}
            <div className="space-y-3 border-r-0 md:border-r border-white/10 md:pr-4">
              <h4 className="text-sm font-bold text-white border-l-2 border-slate-400 pl-2.5">
                Scoring Settings
              </h4>

              <label className="flex items-center justify-between cursor-pointer pt-1">
                <span className="text-slate-300">Lifebar duel</span>
                <input
                  type="checkbox"
                  disabled={!isHost}
                  checked={lifebarDuel}
                  onChange={(e) => setLifebarDuel(e.target.checked)}
                  className="accent-emerald-500 w-4 h-4"
                />
              </label>

              <div>
                <span className="block text-[11px] text-slate-400 mb-1">
                  Score mode
                </span>
                <select
                  disabled={!isHost}
                  value={scoreMode}
                  onChange={(e) => {
                    setScoreMode(e.target.value);
                    onUpdateSettings({ scoreMode: e.target.value });
                  }}
                  className="w-full bg-[#32373D] border border-white/15 rounded px-2.5 py-2 text-white font-semibold focus:outline-none"
                >
                  <option value="BY_DISTANCE">By distance (Haversine)</option>
                  <option value="TIME_BONUS">Speed & Distance</option>
                  <option value="STRICT">Strict Pinpoint</option>
                </select>
              </div>

              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-slate-300">Include province score</span>
                <input
                  type="checkbox"
                  disabled={!isHost}
                  checked={includeProvince}
                  onChange={(e) => {
                    setIncludeProvince(e.target.checked);
                    onUpdateSettings({ includeProvinceBonus: e.target.checked });
                  }}
                  className="accent-emerald-500 w-4 h-4"
                />
              </label>

              <div className="bg-[#1B1E21] p-2.5 rounded border border-white/10 space-y-1.5 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-400">Full score radius</span>
                  <span className="font-bold text-white">150 m</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Max score distance</span>
                  <span className="font-bold text-white">2500 km</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Correct province score</span>
                  <span className="font-bold text-emerald-400">
                    {includeProvince ? "500 points" : "0 points"}
                  </span>
                </div>
              </div>
            </div>

            {/* KOLOM 2: GAMEPLAY SETTINGS */}
            <div className="space-y-3 border-r-0 md:border-r border-white/10 md:pr-4">
              <h4 className="text-sm font-bold text-white border-l-2 border-slate-400 pl-2.5">
                Gameplay Settings
              </h4>

              <div>
                <span className="block text-[11px] text-slate-400 mb-1">
                  Total rounds
                </span>
                <select
                  disabled={!isHost}
                  value={settings.totalRounds}
                  onChange={(e) =>
                    onUpdateSettings({ totalRounds: Number(e.target.value) })
                  }
                  className="w-full bg-[#32373D] border border-white/15 rounded px-2.5 py-2 text-white font-semibold focus:outline-none"
                >
                  <option value={3}>3 Rounds (Quick)</option>
                  <option value={5}>5 Rounds (Standard)</option>
                  <option value={8}>8 Rounds (Extended)</option>
                  <option value={10}>10 Rounds (Marathon)</option>
                </select>
              </div>

              <div>
                <span className="block text-[11px] text-slate-400 mb-1">
                  Round timer
                </span>
                <select
                  disabled={!isHost}
                  value={settings.roundTimeSec}
                  onChange={(e) =>
                    onUpdateSettings({ roundTimeSec: Number(e.target.value) })
                  }
                  className="w-full bg-[#32373D] border border-white/15 rounded px-2.5 py-2 text-white font-semibold focus:outline-none"
                >
                  <option value={30}>30 Seconds</option>
                  <option value={60}>60 Seconds</option>
                  <option value={90}>90 Seconds</option>
                  <option value={120}>120 Seconds</option>
                  <option value={0}>No Time Limit</option>
                </select>
              </div>

              <div>
                <span className="block text-[11px] text-slate-400 mb-1">
                  Mode submit Pinpoint
                </span>
                <select
                  disabled={!isHost}
                  value={settings.pinpointSubmitMode || "LOCK"}
                  onChange={(e) =>
                    onUpdateSettings({
                      pinpointSubmitMode: e.target.value as
                        | "LOCK"
                        | "ALLOW_CHANGE",
                    })
                  }
                  className="w-full bg-[#32373D] border border-white/15 rounded px-2.5 py-2 text-white font-semibold focus:outline-none"
                >
                  <option value="LOCK">Kunci otomatis saat submit (Default)</option>
                  <option value="ALLOW_CHANGE">Boleh ganti pin setelah submit</option>
                </select>
              </div>

              <label className="flex items-center justify-between cursor-pointer pt-1">
                <span className="text-slate-300">Auto align drops to road</span>
                <input
                  type="checkbox"
                  disabled={!isHost}
                  checked={autoAlignRoad}
                  onChange={(e) => setAutoAlignRoad(e.target.checked)}
                  className="accent-emerald-500 w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-slate-300">Each drop picked once</span>
                <input
                  type="checkbox"
                  disabled={!isHost}
                  checked={noDuplicateDrops}
                  onChange={(e) => {
                    setNoDuplicateDrops(e.target.checked);
                    onUpdateSettings({ noDuplicateDrops: e.target.checked });
                  }}
                  className="accent-emerald-500 w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-slate-300">Hide clues after start</span>
                <input
                  type="checkbox"
                  disabled={!isHost}
                  checked={hideClues}
                  onChange={(e) => setHideClues(e.target.checked)}
                  className="accent-emerald-500 w-4 h-4"
                />
              </label>
            </div>

            {/* KOLOM 3: MAP SETTINGS */}
            <div className="space-y-3">
              <h4 className="text-sm font-bold text-white border-l-2 border-slate-400 pl-2.5">
                Map Settings
              </h4>

              <div>
                <span className="block text-[11px] text-slate-400 mb-1">
                  Map mode
                </span>
                <select
                  disabled={!isHost}
                  value={settings.gameMode}
                  onChange={(e) =>
                    onUpdateSettings({ gameMode: e.target.value })
                  }
                  className="w-full bg-[#32373D] border border-white/15 rounded px-2.5 py-2 text-white font-semibold focus:outline-none"
                >
                  <option value="PINPOINTING">Street View 360°</option>
                  <option value="CITY_COUNTRY">Kota & Provinsi</option>
                  <option value="ANTHEM">Anthem & Lagu Daerah</option>
                  <option value="CULTURE">Warisan Budaya</option>
                </select>
              </div>

              <div>
                <span className="block text-[11px] text-slate-400 mb-1">
                  Movement Mode
                </span>
                <select
                  disabled={!isHost}
                  value={settings.cameraControl}
                  onChange={(e) =>
                    onUpdateSettings({ cameraControl: e.target.value })
                  }
                  className="w-full bg-[#32373D] border border-white/15 rounded px-2.5 py-2 text-white font-semibold focus:outline-none"
                >
                  <option value="NORMAL">Free movement</option>
                  <option value="NO_MOVE">No Move (Pan & Zoom)</option>
                  <option value="NMPZ">NMPZ (Locked Camera)</option>
                </select>
              </div>

              <div>
                <span className="block text-[11px] text-slate-400 mb-1">
                  Guess Map Style
                </span>
                <select
                  disabled={!isHost}
                  defaultValue="GOOGLE_ROAD"
                  className="w-full bg-[#32373D] border border-white/15 rounded px-2.5 py-2 text-white font-semibold focus:outline-none"
                >
                  <option value="GOOGLE_ROAD">Default (Google Road)</option>
                  <option value="CLEAN_TERRAIN">Clean Nusantara</option>
                </select>
              </div>

              <label className="flex items-center justify-between cursor-pointer pt-1">
                <span className="text-slate-300">Hide compass</span>
                <input
                  type="checkbox"
                  disabled={!isHost}
                  checked={hideCompass}
                  onChange={(e) => {
                    setHideCompass(e.target.checked);
                    onUpdateSettings({ hideCompass: e.target.checked });
                  }}
                  className="accent-emerald-500 w-4 h-4"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      <MapSelectorModal
        isOpen={isMapModalOpen}
        maps={mergedMaps}
        selectedMapId={settings.mapId}
        onSelect={handleSelectMap}
        onDeleteMap={handleDeleteMap}
        onClose={() => setIsMapModalOpen(false)}
      />
    </div>
  );
}
