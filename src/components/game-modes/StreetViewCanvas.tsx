"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Loader } from "@googlemaps/js-api-loader";
import { Palette, Keyboard, X, Loader2, MapPinOff } from "lucide-react";

interface StreetViewProps {
  lat: number;
  lng: number;
  heading?: number;
  pitch?: number;
  zoom?: number;
  cameraMode: "NORMAL" | "NO_MOVE" | "NMPZ";
  isCompact?: boolean;
  hideCompass?: boolean;
}

let googleMapsPromise: Promise<any> | null = null;

function getGoogleMaps(): Promise<any> {
  if (googleMapsPromise) {
    return googleMapsPromise;
  }

  const loader = new Loader({
    apiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "",
    version: "weekly",
  });
  const promise = (loader as any).load();
  googleMapsPromise = promise;
  return promise;
}

type ColorFixMode = "ANTI_INVERT" | "BLEND_FIX" | "RAW";

const SEARCH_RADII = [500, 2000, 10000, 50000];

const normalizeHeading = (deg: number) => ((deg % 360) + 360) % 360;

const CARDINAL_ID = ["U", "TL", "T", "TG", "S", "BD", "B", "BL"];

const getCardinalLabel = (deg: number) => {
  const normalized = normalizeHeading(deg);
  return CARDINAL_ID[Math.round(normalized / 45) % 8];
};

const getAngleDiff = (a: number, b: number) => {
  const diff = Math.abs(normalizeHeading(a) - normalizeHeading(b));
  return diff > 180 ? 360 - diff : diff;
};

const isTypingTarget = (target: EventTarget | null) => {
  const el = target as HTMLElement | null;
  return Boolean(
    el &&
      (el.tagName === "INPUT" ||
        el.tagName === "TEXTAREA" ||
        el.tagName === "SELECT" ||
        el.isContentEditable)
  );
};

async function findNearestPanorama(
  google: any,
  lat: number,
  lng: number
): Promise<any | null> {
  const service = new google.maps.StreetViewService();

  for (const radius of SEARCH_RADII) {
    const result = await new Promise<any | null>((resolve) => {
      service.getPanorama(
        {
          location: { lat, lng },
          radius,
          preference: google.maps.StreetViewPreference.NEAREST,
          source: google.maps.StreetViewSource.OUTDOOR,
        },
        (data: any, status: string) => {
          if (status === google.maps.StreetViewStatus.OK && data?.location?.pano) {
            resolve(data);
          } else {
            resolve(null);
          }
        }
      );
    });
    if (result) return result;
  }

  return null;
}

export default function StreetViewCanvas({
  lat,
  lng,
  heading = 0,
  pitch = 0,
  zoom = 1,
  cameraMode,
  isCompact = false,
  hideCompass = false,
}: StreetViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const panoramaRef = useRef<any>(null);
  const povListenerRef = useRef<any>(null);
  const googleRef = useRef<any>(null);
  const requestIdRef = useRef(0);
  const initialViewRef = useRef<{
    panoId?: string;
    lat: number;
    lng: number;
    heading: number;
    pitch: number;
    zoom: number;
  }>({ lat, lng, heading, pitch, zoom });
  const cameraModeRef = useRef(cameraMode);

  const [colorFix, setColorFix] = useState<ColorFixMode>("ANTI_INVERT");
  const [showColorModal, setShowColorModal] = useState(false);
  const [isLoadingPano, setIsLoadingPano] = useState(true);
  const [panoNotFound, setPanoNotFound] = useState(false);
  const [currentHeading, setCurrentHeading] = useState<number>(
    normalizeHeading(heading)
  );
  const [isMountedClient, setIsMountedClient] = useState(false);

  useEffect(() => {
    setIsMountedClient(true);
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("nusantarageo_color_fix");
    if (saved === "ANTI_INVERT" || saved === "BLEND_FIX" || saved === "RAW") {
      setColorFix(saved);
    }
  }, []);

  const handleChangeColorFix = (mode: ColorFixMode) => {
    setColorFix(mode);
    localStorage.setItem("nusantarageo_color_fix", mode);
  };

  useEffect(() => {
    cameraModeRef.current = cameraMode;
  }, [cameraMode]);

  // Trigger resize Street View saat ukuran berubah (mis. swap dengan Tab)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (panoramaRef.current && googleRef.current?.maps?.event) {
        googleRef.current.maps.event.trigger(panoramaRef.current, "resize");
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [isCompact]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Shortcut tersembunyi Alt+C untuk membuka/menutup popup filter warna
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "c") {
        e.preventDefault();
        setShowColorModal((prev) => !prev);
        return;
      }

      if (e.key === "Escape" && showColorModal) {
        e.preventDefault();
        setShowColorModal(false);
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey || isTypingTarget(e.target)) {
        return;
      }

      const panorama = panoramaRef.current;
      const mode = cameraModeRef.current;
      if (!panorama || mode === "NMPZ") return;

      const key = e.key.toLowerCase();
      const pov = panorama.getPov?.();
      if (!pov) return;

      const currentHeading = Number(pov.heading) || 0;
      const currentPitch = Number(pov.pitch) || 0;

      // N: Hadap ke Utara (heading = 0)
      if (key === "n") {
        e.preventDefault();
        panorama.setPov({ heading: 0, pitch: currentPitch });
        return;
      }

      // Z: Kembali ke posisi & arah kamera awal ronde
      if (key === "z") {
        e.preventDefault();
        const start = initialViewRef.current;
        if (mode === "NORMAL") {
          if (start.panoId) {
            panorama.setPano(start.panoId);
          } else {
            panorama.setPosition({ lat: start.lat, lng: start.lng });
          }
        }
        panorama.setPov({ heading: start.heading, pitch: start.pitch });
        panorama.setZoom(start.zoom);
        return;
      }

      const tryMoveAlongLink = (angleOffset: number, maxCone: number): boolean => {
        if (mode !== "NORMAL") return false;
        const links = panorama.getLinks?.() as
          | Array<{ heading?: number; pano?: string }>
          | undefined;
        if (!links || links.length === 0) return false;

        const targetHeading = normalizeHeading(currentHeading + angleOffset);
        let bestLink: { heading?: number; pano?: string } | null = null;
        let bestDiff = maxCone;

        for (const link of links) {
          if (!link?.pano || typeof link.heading !== "number") continue;
          const diff = getAngleDiff(link.heading, targetHeading);
          if (diff <= bestDiff) {
            bestDiff = diff;
            bestLink = link;
          }
        }

        if (bestLink?.pano) {
          panorama.setPano(bestLink.pano);
          panorama.setPov({ heading: currentHeading, pitch: currentPitch });
          return true;
        }
        return false;
      };

      // W: Maju, S: Mundur, A: Kiri, D: Kanan
      if (key === "w") {
        e.preventDefault();
        tryMoveAlongLink(0, 70);
      } else if (key === "s") {
        e.preventDefault();
        tryMoveAlongLink(180, 70);
      } else if (key === "a") {
        e.preventDefault();
        const moved = tryMoveAlongLink(-90, 55);
        if (!moved) {
          panorama.setPov({
            heading: normalizeHeading(currentHeading - 25),
            pitch: currentPitch,
          });
        }
      } else if (key === "d") {
        e.preventDefault();
        const moved = tryMoveAlongLink(90, 55);
        if (!moved) {
          panorama.setPov({
            heading: normalizeHeading(currentHeading + 25),
            pitch: currentPitch,
          });
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showColorModal]);

  useEffect(() => {
    let isMounted = true;
    const reqId = ++requestIdRef.current;

    const loadPanorama = async () => {
      setIsLoadingPano(true);
      setPanoNotFound(false);

      const google = await getGoogleMaps();
      if (!isMounted || reqId !== requestIdRef.current || !mapRef.current) return;
      googleRef.current = google;

      const isNMPZ = cameraMode === "NMPZ";
      const isNoMove = cameraMode === "NO_MOVE" || isNMPZ;

      const data = await findNearestPanorama(google, lat, lng);
      if (!isMounted || reqId !== requestIdRef.current || !mapRef.current) return;

      if (!data?.location?.pano) {
        setIsLoadingPano(false);
        setPanoNotFound(true);
        if (panoramaRef.current) {
          panoramaRef.current.setVisible(false);
        }
        return;
      }

      const panoId: string = data.location.pano;
      const resolvedLat =
        typeof data.location.latLng?.lat === "function"
          ? data.location.latLng.lat()
          : lat;
      const resolvedLng =
        typeof data.location.latLng?.lng === "function"
          ? data.location.latLng.lng()
          : lng;

      initialViewRef.current = {
        panoId,
        lat: resolvedLat,
        lng: resolvedLng,
        heading,
        pitch,
        zoom,
      };

      const panoramaOptions = {
        pano: panoId,
        pov: { heading, pitch },
        zoom,
        addressControl: false,
        showRoadLabels: false,
        fullscreenControl: false,
        motionTracking: false,
        motionTrackingControl: false,
        linksControl: !isNoMove,
        clickToGo: !isNoMove,
        // Matikan kompas bawaan Street View agar tidak ikut ter-invert oleh filter anti-inversi
        panControl: false,
        zoomControl: !isNMPZ,
        scrollwheel: !isNMPZ,
        disableDoubleClickZoom: isNMPZ,
        visible: true,
      };

      if (!panoramaRef.current) {
        panoramaRef.current = new google.maps.StreetViewPanorama(
          mapRef.current,
          panoramaOptions
        );
        povListenerRef.current = panoramaRef.current.addListener(
          "pov_changed",
          () => {
            const pov = panoramaRef.current?.getPov?.();
            if (pov && typeof pov.heading === "number") {
              setCurrentHeading(normalizeHeading(pov.heading));
            }
          }
        );
      } else {
        panoramaRef.current.setOptions(panoramaOptions);
        panoramaRef.current.setPano(panoId);
        panoramaRef.current.setPov({ heading, pitch });
        panoramaRef.current.setZoom(zoom);
        panoramaRef.current.setVisible(true);
      }

      setCurrentHeading(normalizeHeading(heading));
      setIsLoadingPano(false);
      setPanoNotFound(false);
    };

    void loadPanorama();

    const observer = new MutationObserver(() => {
      const dismissBtn = document.querySelector(".dismissButton") as HTMLButtonElement;
      if (dismissBtn) dismissBtn.click();
    });

    if (mapRef.current) {
      observer.observe(mapRef.current, { childList: true, subtree: true });
    }

    return () => {
      isMounted = false;
      observer.disconnect();
    };
  }, [lat, lng, heading, pitch, zoom, cameraMode]);

  useEffect(() => {
    return () => {
      if (povListenerRef.current?.remove) {
        povListenerRef.current.remove();
        povListenerRef.current = null;
      }
    };
  }, []);

  const handleResetNorth = () => {
    const panorama = panoramaRef.current;
    if (!panorama || cameraMode === "NMPZ") return;
    const pov = panorama.getPov?.();
    const currentPitch = Number(pov?.pitch) || 0;
    panorama.setPov({ heading: 0, pitch: currentPitch });
    setCurrentHeading(0);
  };

  return (
    <div className="w-full h-full relative bg-slate-950 overflow-hidden">
      {/* Kontainer WebGL terisolasi dengan penangkal inversi warna */}
      <div
        style={{
          filter:
            colorFix === "ANTI_INVERT"
              ? "invert(100%)"
              : colorFix === "BLEND_FIX"
              ? "hue-rotate(180deg)"
              : "none",
          mixBlendMode: colorFix === "BLEND_FIX" ? "difference" : "normal",
        }}
        className="w-full h-full"
      >
        <div ref={mapRef} className="w-full h-full" />
      </div>

      {/* Overlay loading agar panorama ronde sebelumnya tidak pernah tertinggal */}
      {isLoadingPano && (
        <div className="absolute inset-0 z-10 bg-slate-950 flex flex-col items-center justify-center gap-2 text-slate-300">
          <Loader2 size={24} className="animate-spin text-cyan-400" />
          <span className="text-xs font-semibold">Memuat Street View...</span>
        </div>
      )}

      {/* Fallback jika area tidak memiliki cakupan Street View dalam 50 km */}
      {panoNotFound && (
        <div className="absolute inset-0 z-10 bg-slate-950 flex flex-col items-center justify-center gap-2 text-slate-300 p-4 text-center">
          <MapPinOff size={28} className="text-rose-400" />
          <span className="text-xs font-bold text-white">
            Street View tidak tersedia di sekitar titik ini
          </span>
          <span className="text-[11px] text-slate-400">
            Coba tebak berdasarkan petunjuk wilayah atau lanjutkan ronde.
          </span>
        </div>
      )}

      {/* Modal popup filter warna tersembunyi (buka dengan Alt+C) */}
      {showColorModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowColorModal(false)}
        >
          <div
            className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Palette size={16} className="text-cyan-400" />
                Pengaturan Filter Warna Street View
              </h3>
              <button
                type="button"
                onClick={() => setShowColorModal(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Tutup pengaturan warna"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Gunakan mode ini jika warna panorama terlihat terbalik akibat
              Force Dark Mode pada browser.
            </p>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleChangeColorFix("ANTI_INVERT")}
                className={`px-3 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  colorFix === "ANTI_INVERT"
                    ? "bg-cyan-500 text-slate-950"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                Normal 1
              </button>
              <button
                type="button"
                onClick={() => handleChangeColorFix("BLEND_FIX")}
                className={`px-3 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  colorFix === "BLEND_FIX"
                    ? "bg-cyan-500 text-slate-950"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                Normal 2
              </button>
              <button
                type="button"
                onClick={() => handleChangeColorFix("RAW")}
                className={`px-3 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  colorFix === "RAW"
                    ? "bg-cyan-500 text-slate-950"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                Asli
              </button>
            </div>

            <div className="text-[11px] text-slate-500 text-center pt-1">
              Tekan <kbd className="bg-slate-800 border border-slate-700 px-1.5 py-0.5 rounded font-mono text-slate-300">Alt+C</kbd> atau <kbd className="bg-slate-800 border border-slate-700 px-1.5 py-0.5 rounded font-mono text-slate-300">Esc</kbd> untuk menutup
            </div>
          </div>
        </div>
      )}

      {/* Kompas Interaktif Archipelago Atlas — selalu terlihat di atas Street View & Full Map */}
      {isMountedClient &&
        !hideCompass &&
        createPortal(
          <button
            type="button"
            onClick={handleResetNorth}
            disabled={cameraMode === "NMPZ"}
            style={{ filter: "none", colorScheme: "normal" }}
            title={
              cameraMode === "NMPZ"
                ? "Kompas arah pandang (terkunci di mode NMPZ)"
                : "Klik untuk menghadap ke Utara (Shortcut: N)"
            }
            className={`fixed top-20 right-4 z-30 flex items-center gap-2.5 bg-[#0A1628]/95 border border-[#234168] backdrop-blur-md rounded-2xl p-2 pr-3.5 shadow-2xl transition-all ${
              cameraMode === "NMPZ"
                ? "cursor-default opacity-95"
                : "hover:border-[#E8B84B] hover:scale-[1.03] cursor-pointer"
            }`}
          >
            <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
              {/* Penanda arah hadap kamera di bagian atas */}
              <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-b-[6px] border-b-[#E8B84B] absolute -top-0.5 z-10" />

              {/* Piringan kompas yang berputar mengikuti sudut pandang */}
              <svg
                viewBox="0 0 64 64"
                className="w-14 h-14 transition-transform duration-75"
                style={{ transform: `rotate(${-currentHeading}deg)` }}
              >
                <circle
                  cx="32"
                  cy="32"
                  r="29"
                  fill="#10223A"
                  stroke="#234168"
                  strokeWidth="2"
                />
                {/* Label mata angin Indonesia (jarak rapi, tidak menumpuk jarum) */}
                <text
                  x="32"
                  y="14"
                  textAnchor="middle"
                  fill="#E8B84B"
                  fontSize="9"
                  fontWeight="800"
                >
                  U
                </text>
                <text
                  x="53"
                  y="35"
                  textAnchor="middle"
                  fill="#CBD5E1"
                  fontSize="8"
                  fontWeight="700"
                >
                  T
                </text>
                <text
                  x="32"
                  y="56"
                  textAnchor="middle"
                  fill="#94A3B8"
                  fontSize="8"
                  fontWeight="700"
                >
                  S
                </text>
                <text
                  x="11"
                  y="35"
                  textAnchor="middle"
                  fill="#CBD5E1"
                  fontSize="8"
                  fontWeight="700"
                >
                  B
                </text>

                {/* Jarum Utara (Terracotta) & Selatan (Abu Laut) */}
                <polygon points="32,17 36,32 28,32" fill="#D95F3B" />
                <polygon points="32,47 36,32 28,32" fill="#475569" />
                <circle cx="32" cy="32" r="3" fill="#E8B84B" />
              </svg>
            </div>

            <div className="text-left leading-tight">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#E8B84B]">
                Kompas
              </span>
              <span className="text-sm font-extrabold font-mono text-white">
                {Math.round(currentHeading)}°{" "}
                <span className="text-[#1FA87A]">
                  {getCardinalLabel(currentHeading)}
                </span>
              </span>
              <span className="block text-[10px] text-slate-400">
                {cameraMode === "NMPZ" ? "Terkunci" : "Klik: Utara"}
              </span>
            </div>
          </button>,
          document.body
        )}

      {/* Petunjuk Shortcut Keyboard (hanya ditampilkan saat mode layar penuh) */}
      {!isCompact && (
        <div className="fixed bottom-5 left-4 z-20 hidden sm:flex items-center gap-2 bg-slate-900/85 px-3 py-1.5 rounded-xl border border-slate-700/80 text-[11px] text-slate-300 shadow-lg backdrop-blur-md pointer-events-none">
          <Keyboard size={13} className="text-cyan-400 shrink-0" />
          <span className={cameraMode === "NMPZ" ? "opacity-40" : ""}>
            <kbd className="bg-slate-800 border border-slate-600 px-1.5 py-0.5 rounded font-mono text-[10px] text-white">
              WASD
            </kbd>{" "}
            {cameraMode === "NO_MOVE" ? "Putar" : "Gerak"}
          </span>
          <span className="text-slate-600">•</span>
          <span className={cameraMode === "NMPZ" ? "opacity-40" : ""}>
            <kbd className="bg-slate-800 border border-slate-600 px-1.5 py-0.5 rounded font-mono text-[10px] text-white">
              N
            </kbd>{" "}
            Utara
          </span>
          <span className="text-slate-600">•</span>
          <span className={cameraMode === "NMPZ" ? "opacity-40" : ""}>
            <kbd className="bg-slate-800 border border-slate-600 px-1.5 py-0.5 rounded font-mono text-[10px] text-white">
              Z
            </kbd>{" "}
            Awal
          </span>
          <span className="text-slate-600">•</span>
          <span>
            <kbd className="bg-slate-800 border border-slate-600 px-1.5 py-0.5 rounded font-mono text-[10px] text-white">
              Tab
            </kbd>{" "}
            Tukar
          </span>
          <span className="text-slate-600">•</span>
          <span>
            <kbd className="bg-slate-800 border border-slate-600 px-1.5 py-0.5 rounded font-mono text-[10px] text-white">
              Space
            </kbd>{" "}
            Tebak
          </span>
          <span className="text-slate-600">•</span>
          <span>
            <kbd className="bg-slate-800 border border-slate-600 px-1.5 py-0.5 rounded font-mono text-[10px] text-white">
              Esc
            </kbd>{" "}
            Menu
          </span>
        </div>
      )}
    </div>
  );
}
