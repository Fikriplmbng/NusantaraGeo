"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  Plus,
  Trash2,
  Play,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FolderOpen,
} from "lucide-react";
import type { CustomMapSummary } from "@/types/game";

interface CustomSpot {
  city: string;
  province: string;
  lat: string;
  lng: string;
}

export default function MapBuilderPage() {
  const router = useRouter();
  const [mapTitle, setMapTitle] = useState("Peta Nusantara Kustom Saya");
  const [description, setDescription] = useState(
    "Kumpulan titik lokasi pilihan di Indonesia."
  );
  const [authorName, setAuthorName] = useState("Creator");
  const [spots, setSpots] = useState<CustomSpot[]>([
    { city: "Ternate", province: "Maluku Utara", lat: "0.79065", lng: "127.38424" },
    { city: "Yogyakarta", province: "DI Yogyakarta", lat: "-7.79255", lng: "110.36585" },
  ]);

  const [city, setCity] = useState("");
  const [province, setProvince] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");

  const [savedMapId, setSavedMapId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [savedMaps, setSavedMaps] = useState<CustomMapSummary[]>([]);
  const [isLoadingMaps, setIsLoadingMaps] = useState(true);

  const fetchSavedMaps = async () => {
    setIsLoadingMaps(true);
    try {
      const res = await fetch("/api/maps");
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data?.maps)) {
        setSavedMaps(data.maps.filter((m: CustomMapSummary) => !m.isOfficial));
      }
    } catch {
      // Abaikan jika DB belum tersedia saat preview
    } finally {
      setIsLoadingMaps(false);
    }
  };

  useEffect(() => {
    fetchSavedMaps();
    const storedName = localStorage.getItem("nusantarageo_nickname");
    if (storedName && storedName.trim()) {
      setAuthorName(storedName.trim());
    }
  }, []);

  const markDirty = () => {
    setSavedMapId(null);
    setSuccessMsg(null);
  };

  const handleAddSpot = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanCity = city.trim();
    const parsedLat = Number(lat.trim());
    const parsedLng = Number(lng.trim());

    if (!cleanCity || !lat.trim() || !lng.trim()) {
      setErrorMsg("Nama kota, latitude, dan longitude wajib diisi.");
      return;
    }
    if (!Number.isFinite(parsedLat) || parsedLat < -90 || parsedLat > 90) {
      setErrorMsg("Latitude harus berupa angka valid antara -90 hingga 90.");
      return;
    }
    if (!Number.isFinite(parsedLng) || parsedLng < -180 || parsedLng > 180) {
      setErrorMsg("Longitude harus berupa angka valid antara -180 hingga 180.");
      return;
    }

    setSpots((prev) => [
      ...prev,
      {
        city: cleanCity,
        province: province.trim() || "Indonesia",
        lat: String(parsedLat),
        lng: String(parsedLng),
      },
    ]);
    markDirty();
    setCity("");
    setProvince("");
    setLat("");
    setLng("");
  };

  const saveMapToDatabase = async (): Promise<string | null> => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!mapTitle.trim()) {
      setErrorMsg("Nama peta kustom wajib diisi.");
      return null;
    }
    if (spots.length === 0) {
      setErrorMsg("Tambahkan minimal 1 titik lokasi sebelum menyimpan peta.");
      return null;
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/maps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: mapTitle.trim(),
          description: description.trim(),
          authorName: authorName.trim() || "Creator",
          supportedMode: "PINPOINTING",
          locations: spots.map((s) => ({
            city: s.city,
            province: s.province,
            lat: Number(s.lat),
            lng: Number(s.lng),
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || "Gagal menyimpan peta ke database.");
        return null;
      }

      const newId: string = data.map.id;
      setSavedMapId(newId);
      setSuccessMsg(`Peta "${data.map.title}" berhasil disimpan (${data.map.drops} titik).`);
      fetchSavedMaps();
      return newId;
    } catch {
      setErrorMsg("Tidak dapat terhubung ke server API peta.");
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const handlePlayCustom = async () => {
    const mapId = savedMapId || (await saveMapToDatabase());
    if (!mapId) return;

    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    const safeName = encodeURIComponent(authorName.trim() || "Creator");
    router.push(
      `/room/${code}?name=${safeName}&mode=PINPOINTING&mapId=${encodeURIComponent(mapId)}`
    );
  };

  const handlePlayExistingMap = (map: CustomMapSummary) => {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    const safeName = encodeURIComponent(authorName.trim() || "Creator");
    router.push(
      `/room/${code}?name=${safeName}&mode=${encodeURIComponent(map.supportedMode)}&mapId=${encodeURIComponent(map.id)}`
    );
  };

  const handleDeleteExistingMap = async (mapId: string) => {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/maps?id=${encodeURIComponent(mapId)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || "Gagal menghapus peta.");
        return;
      }
      if (savedMapId === mapId) setSavedMapId(null);
      setSavedMaps((prev) => prev.filter((m) => m.id !== mapId));
    } catch {
      setErrorMsg("Gagal menghubungi server saat menghapus peta.");
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="flex items-center gap-2 text-sm font-bold text-slate-300 hover:text-white cursor-pointer"
          >
            <ArrowLeft size={18} /> Kembali ke Home
          </button>
          <h1 className="text-xl font-black italic text-white">
            NUSANTARAGEO <span className="text-indigo-400">MAP BUILDER</span>
          </h1>
        </div>

        {errorMsg && (
          <div className="bg-rose-500/15 border border-rose-500/40 text-rose-200 px-4 py-3 rounded-xl flex items-center gap-2 text-xs font-semibold">
            <AlertCircle size={16} className="text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 px-4 py-3 rounded-xl flex items-center gap-2 text-xs font-semibold">
            <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="bg-[#131A2B] border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase text-slate-400">
                Nama Peta Kustom
              </label>
              <input
                type="text"
                value={mapTitle}
                onChange={(e) => {
                  setMapTitle(e.target.value);
                  markDirty();
                }}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm font-bold text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase text-slate-400">
                Nama Pembuat
              </label>
              <input
                type="text"
                value={authorName}
                onChange={(e) => {
                  setAuthorName(e.target.value);
                  markDirty();
                }}
                placeholder="Nama kreator"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase text-slate-400">
              Deskripsi Singkat
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                markDirty();
              }}
              placeholder="Contoh: Spot ikonik pantai dan kota pelabuhan di Indonesia Timur"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white"
            />
          </div>

          <form
            onSubmit={handleAddSpot}
            className="grid grid-cols-1 sm:grid-cols-5 gap-2 pt-2"
          >
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Nama Kota"
              className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              placeholder="Provinsi"
              className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              placeholder="Latitude (mis: -6.195)"
              className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              placeholder="Longitude (mis: 106.823)"
              className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl px-4 py-2 flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus size={14} /> Tambah
            </button>
          </form>
        </div>

        <div className="bg-[#131A2B] border border-slate-800 rounded-2xl p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold uppercase text-slate-300">
              Daftar Titik Lokasi ({spots.length})
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isSaving || spots.length === 0}
                onClick={() => void saveMapToDatabase()}
                className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-extrabold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                {isSaving ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Save size={14} />
                )}
                {savedMapId ? "Tersimpan" : "Simpan Peta"}
              </button>
              <button
                type="button"
                disabled={isSaving || spots.length === 0}
                onClick={() => void handlePlayCustom()}
                className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <Play size={14} className="fill-slate-950" /> Mainkan Peta Ini
              </button>
            </div>
          </div>

          {spots.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">
              Belum ada titik lokasi. Tambahkan minimal 1 koordinat di atas.
            </p>
          ) : (
            <div className="space-y-2">
              {spots.map((s, idx) => (
                <div
                  key={`${s.city}-${s.lat}-${s.lng}-${idx}`}
                  className="flex items-center justify-between bg-slate-900/90 border border-slate-800 px-4 py-2.5 rounded-xl text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <MapPin size={14} className="text-rose-400 shrink-0" />
                    <strong className="text-white truncate">{s.city}</strong>
                    <span className="text-slate-400 truncate">({s.province})</span>
                    <span className="font-mono text-slate-500 hidden sm:inline">
                      [{s.lat}, {s.lng}]
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSpots((prev) => prev.filter((_, i) => i !== idx));
                      markDirty();
                    }}
                    className="text-slate-500 hover:text-rose-400 cursor-pointer shrink-0"
                    title="Hapus titik"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Daftar Peta Kustom Tersimpan di Database */}
        <div className="bg-[#131A2B] border border-slate-800 rounded-2xl p-6 space-y-3">
          <h2 className="text-sm font-extrabold uppercase text-slate-300 flex items-center gap-2">
            <FolderOpen size={15} className="text-cyan-400" />
            Peta Kustom Tersimpan ({savedMaps.length})
          </h2>

          {isLoadingMaps ? (
            <p className="text-xs text-slate-400 py-3">Memuat daftar peta...</p>
          ) : savedMaps.length === 0 ? (
            <p className="text-xs text-slate-400 py-3">
              Belum ada peta kustom yang tersimpan di database.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {savedMaps.map((m) => (
                <div
                  key={m.id}
                  className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-white truncate">
                        {m.title}
                      </h3>
                      <span className="text-[10px] font-bold uppercase bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded shrink-0">
                        {m.drops} drops
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                      {m.description}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Oleh {m.authorName}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => handlePlayExistingMap(m)}
                      className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs py-1.5 rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Play size={12} className="fill-slate-950" /> Mainkan
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteExistingMap(m.id)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 cursor-pointer"
                      title="Hapus peta kustom"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
