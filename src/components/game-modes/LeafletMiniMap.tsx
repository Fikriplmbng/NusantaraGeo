"use client";

import React, { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import {
  Lock,
  Unlock,
  Maximize2,
  Minimize2,
  MapPin,
  ArrowLeftRight,
} from "lucide-react";

interface LeafletMiniMapProps {
  selectedGuess: { lat: number; lng: number } | null;
  onSelectGuess: (lat: number, lng: number) => void;
  onConfirmGuess: () => void;
  hasGuessed: boolean;
  submitMode?: "LOCK" | "ALLOW_CHANGE";
  isFullView?: boolean;
  onToggleSwap?: () => void;
}

export default function LeafletMiniMap({
  selectedGuess,
  onSelectGuess,
  onConfirmGuess,
  hasGuessed,
  submitMode = "LOCK",
  isFullView = false,
  onToggleSwap,
}: LeafletMiniMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const leafletRef = useRef<any>(null);
  const onSelectGuessRef = useRef(onSelectGuess);
  const isLockedRef = useRef(hasGuessed && submitMode === "LOCK");

  const [isExpanded, setIsExpanded] = useState(false);
  const [isPinned, setIsPinned] = useState(false);

  useEffect(() => {
    onSelectGuessRef.current = onSelectGuess;
  }, [onSelectGuess]);

  useEffect(() => {
    isLockedRef.current = hasGuessed && submitMode === "LOCK";
  }, [hasGuessed, submitMode]);

  useEffect(() => {
    let isMounted = true;

    const initLeaflet = async () => {
      if (!mapContainerRef.current || mapInstanceRef.current) return;

      const L = (await import("leaflet")).default;
      if (!isMounted || !mapContainerRef.current) return;
      leafletRef.current = L;

      const map = L.map(mapContainerRef.current, {
        center: [-2.5, 118.0],
        zoom: 5,
        zoomControl: false,
        attributionControl: false,
      });

      L.control.zoom({ position: "bottomleft" }).addTo(map);

      // Menggunakan Official Google Road Tiles
      L.tileLayer("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
        maxZoom: 19,
      }).addTo(map);

      map.on("click", (e: any) => {
        if (isLockedRef.current) return;
        onSelectGuessRef.current(e.latlng.lat, e.latlng.lng);
      });

      mapInstanceRef.current = map;
    };

    void initLeaflet();

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Perbarui pin tebakan pemain saat koordinat dipilih
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapInstanceRef.current;
    if (!L || !map) return;

    if (!selectedGuess) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      return;
    }

    const pinIcon = L.divIcon({
      className: "custom-guess-pin",
      html: `<div style="width:18px;height:18px;background:#ef4444;border:3px solid #ffffff;border-radius:9999px;box-shadow:0 2px 8px rgba(0,0,0,0.5);"></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });

    if (markerRef.current) {
      markerRef.current.setLatLng([selectedGuess.lat, selectedGuess.lng]);
    } else {
      markerRef.current = L.marker([selectedGuess.lat, selectedGuess.lng], {
        icon: pinIcon,
      }).addTo(map);
    }
  }, [selectedGuess]);

  // Trigger invalidateSize setiap kali ukuran berubah atau mode full/mini ditukar (Tab)
  useEffect(() => {
    const t1 = setTimeout(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    }, 60);
    const t2 = setTimeout(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    }, 280);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isExpanded, isPinned, isFullView]);

  const expanded = isExpanded || isPinned;

  // SATU pohon DOM persisten agar node <div ref={mapContainerRef} /> tidak pernah di-unmount saat swap Tab
  return (
    <div
      onMouseEnter={() => {
        if (!isFullView) setIsExpanded(true);
      }}
      onMouseLeave={() => {
        if (!isFullView && !isPinned) setIsExpanded(false);
      }}
      className={
        isFullView
          ? "fixed inset-0 z-10 w-screen h-screen flex flex-col bg-slate-900"
          : `fixed bottom-5 right-5 z-30 flex flex-col transition-all duration-200 ${
              expanded ? "w-[540px] max-w-[92vw] h-[420px]" : "w-[350px] h-[245px]"
            }`
      }
    >
      {/* Toolbar Atas (hanya pada mode mini-map) */}
      {!isFullView && (
        <div className="flex items-center justify-between bg-slate-900/95 border border-slate-700 border-b-0 rounded-t-xl px-3 py-1.5 text-xs shrink-0">
          <span className="font-bold text-slate-300 flex items-center gap-1.5">
            <MapPin size={13} className="text-rose-400" />
            Peta Tebakan
          </span>
          <div className="flex items-center gap-1">
            {onToggleSwap && (
              <button
                type="button"
                onClick={onToggleSwap}
                className="p-1 rounded hover:bg-slate-800 text-slate-300 cursor-pointer"
                title="Perluas Peta / Tukar dengan Street View (Tab)"
              >
                <ArrowLeftRight size={13} className="text-cyan-400" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsPinned(!isPinned)}
              className="p-1 rounded hover:bg-slate-800 text-slate-300 cursor-pointer"
              title={isPinned ? "Lepas kunci ukuran" : "Kunci ukuran peta"}
            >
              {isPinned ? (
                <Lock size={13} className="text-cyan-400" />
              ) : (
                <Unlock size={13} />
              )}
            </button>
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1 rounded hover:bg-slate-800 text-slate-300 cursor-pointer"
              title="Perbesar / Perkecil"
            >
              {expanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button>
          </div>
        </div>
      )}

      {/* Kontainer Leaflet persisten (selalu berada di posisi DOM yang sama) */}
      <div
        className={
          isFullView
            ? "flex-1 relative w-full h-full bg-slate-900 overflow-hidden"
            : "flex-1 relative bg-slate-800 border-x border-slate-700 overflow-hidden"
        }
      >
        <div ref={mapContainerRef} className="w-full h-full z-10" />
      </div>

      {/* Tombol kembali ke Street View saat mode Full Map */}
      {isFullView && onToggleSwap && (
        <div className="fixed top-20 left-4 z-30">
          <button
            type="button"
            onClick={onToggleSwap}
            className="bg-slate-900/95 hover:bg-slate-800 border border-slate-700 text-slate-100 text-xs font-bold px-3.5 py-2 rounded-xl shadow-lg backdrop-blur-md flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeftRight size={14} className="text-cyan-400" />
            <span>Kembali ke Street View (Tab)</span>
          </button>
        </div>
      )}

      {/* Tombol Konfirmasi Tebakan */}
      <div
        className={
          isFullView
            ? "fixed bottom-6 left-1/2 -translate-x-1/2 z-30 w-full max-w-md px-4"
            : "shrink-0 flex flex-col"
        }
      >
        <button
          type="button"
          disabled={
            !selectedGuess || (hasGuessed && submitMode === "LOCK")
          }
          onClick={onConfirmGuess}
          className={`w-full font-black text-xs uppercase tracking-wider transition-colors shadow-lg ${
            isFullView ? "py-3 rounded-xl border" : "py-2.5 rounded-b-xl"
          } ${
            hasGuessed && submitMode === "LOCK"
              ? "bg-emerald-600 border-emerald-400 text-white cursor-default"
              : selectedGuess
              ? "bg-emerald-500 hover:bg-emerald-400 border-emerald-300 text-slate-950 cursor-pointer"
              : isFullView
              ? "bg-slate-900/95 border-slate-700 text-slate-300 cursor-not-allowed"
              : "bg-slate-800 text-slate-400 border border-t-0 border-slate-700 cursor-not-allowed"
          }`}
        >
          {hasGuessed && submitMode === "LOCK"
            ? "Tebakan Terkunci"
            : hasGuessed && submitMode === "ALLOW_CHANGE"
            ? "Perbarui Tebakan (Space)"
            : selectedGuess
            ? "Kunci Lokasi Tebakan (Space)"
            : "Klik Titik di Peta untuk Menebak"}
        </button>
      </div>
    </div>
  );
}
