"use client";

import React, { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import type { PlayerRoundRecord } from "@/types/game";

export interface SummaryMapActualPoint {
  round: number;
  lat: number;
  lng: number;
  label: string;
}

export interface SummaryMapPlayer {
  id: string;
  nickname: string;
  color: string;
  guessLat?: number | null;
  guessLng?: number | null;
  distanceKm?: number | null;
  roundHistory?: PlayerRoundRecord[];
}

interface RoundSummaryMapProps {
  actualPoints: SummaryMapActualPoint[];
  players: SummaryMapPlayer[];
  showAllRounds?: boolean;
}

export default function RoundSummaryMap({
  actualPoints,
  players,
  showAllRounds = false,
}: RoundSummaryMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);

  useEffect(() => {
    let isMounted = true;

    const renderSummaryMap = async () => {
      if (!containerRef.current || actualPoints.length === 0) return;
      const L = (await import("leaflet")).default;
      if (!isMounted || !containerRef.current) return;

      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }

      const first = actualPoints[0];
      const map = L.map(containerRef.current, {
        center: [first.lat, first.lng],
        zoom: 5,
        zoomControl: false,
        attributionControl: false,
      });

      L.control.zoom({ position: "bottomright" }).addTo(map);

      L.tileLayer("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
        maxZoom: 19,
      }).addTo(map);

      const boundsPoints: [number, number][] = [];
      const actualByRound = new Map<number, SummaryMapActualPoint>();

      // Pin Lokasi Asli untuk tiap ronde (Hijau Emerald)
      actualPoints.forEach((pt) => {
        actualByRound.set(pt.round, pt);
        boundsPoints.push([pt.lat, pt.lng]);

        const badgeContent = showAllRounds
          ? `<div style="width:24px;height:24px;background:#10b981;border:2.5px solid #ffffff;border-radius:9999px;box-shadow:0 2px 12px rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;color:#052e16;font-weight:900;font-size:11px;">${pt.round}</div>`
          : `<div style="width:24px;height:24px;background:#10b981;border:3px solid #ffffff;border-radius:9999px;box-shadow:0 2px 12px rgba(0,0,0,0.65);"></div>`;

        const actualIcon = L.divIcon({
          className: "actual-location-pin",
          html: badgeContent,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        const gmapsUrl = `https://www.google.com/maps/search/?api=1&query=${pt.lat},${pt.lng}`;
        L.marker([pt.lat, pt.lng], { icon: actualIcon, zIndexOffset: 500 })
          .addTo(map)
          .bindPopup(
            `<strong>Ronde ${pt.round} — Lokasi Sebenarnya:</strong><br/>${pt.label}<br/><a href="${gmapsUrl}" target="_blank" rel="noopener noreferrer" style="color:#0284c7;font-weight:700;text-decoration:underline;display:inline-block;margin-top:4px;">Buka di Google Maps ↗</a>`
          );
      });

      // Pin & Garis Putus-Putus Tebakan Setiap Pemain (dengan warna unik per pemain)
      players.forEach((p) => {
        if (showAllRounds && Array.isArray(p.roundHistory)) {
          p.roundHistory.forEach((rec) => {
            if (
              typeof rec.guessLat !== "number" ||
              typeof rec.guessLng !== "number"
            ) {
              return;
            }
            boundsPoints.push([rec.guessLat, rec.guessLng]);

            const guessIcon = L.divIcon({
              className: "player-guess-pin",
              html: `<div style="width:20px;height:20px;background:${p.color};border:2px solid #ffffff;border-radius:9999px;box-shadow:0 2px 10px rgba(0,0,0,0.6);display:flex;align-items:center;justify-content:center;color:#ffffff;font-weight:800;font-size:9px;">${rec.round}</div>`,
              iconSize: [20, 20],
              iconAnchor: [10, 10],
            });

            L.marker([rec.guessLat, rec.guessLng], { icon: guessIcon })
              .addTo(map)
              .bindPopup(
                `<strong style="color:${p.color}">${p.nickname}</strong> (Ronde ${rec.round})<br/>Skor: ${rec.score.toLocaleString("id-ID")} pts${
                  rec.distanceKm != null
                    ? `<br/>Jarak: ${rec.distanceKm.toFixed(2)} km`
                    : ""
                }`
              );

            const target = actualByRound.get(rec.round);
            if (target) {
              L.polyline(
                [
                  [target.lat, target.lng],
                  [rec.guessLat, rec.guessLng],
                ],
                {
                  color: p.color,
                  weight: 2.5,
                  opacity: 0.8,
                  dashArray: "7, 7",
                }
              ).addTo(map);
            }
          });
        } else if (
          typeof p.guessLat === "number" &&
          typeof p.guessLng === "number"
        ) {
          boundsPoints.push([p.guessLat, p.guessLng]);

          const guessIcon = L.divIcon({
            className: "player-guess-pin",
            html: `<div style="width:18px;height:18px;background:${p.color};border:3px solid #ffffff;border-radius:9999px;box-shadow:0 2px 10px rgba(0,0,0,0.55);"></div>`,
            iconSize: [18, 18],
            iconAnchor: [9, 9],
          });

          L.marker([p.guessLat, p.guessLng], { icon: guessIcon })
            .addTo(map)
            .bindPopup(
              `<strong style="color:${p.color}">${p.nickname}</strong> (${
                p.distanceKm != null ? `${p.distanceKm.toFixed(1)} km` : "-"
              })`
            );

          L.polyline(
            [
              [first.lat, first.lng],
              [p.guessLat, p.guessLng],
            ],
            {
              color: p.color,
              weight: 3,
              opacity: 0.9,
              dashArray: "8, 8",
            }
          ).addTo(map);
        }
      });

      if (boundsPoints.length > 1) {
        map.fitBounds(boundsPoints, { padding: [70, 70], maxZoom: 11 });
      } else {
        map.setView([first.lat, first.lng], 6);
      }

      setTimeout(() => {
        if (isMounted && mapRef.current) {
          mapRef.current.invalidateSize();
        }
      }, 150);

      mapRef.current = map;
    };

    void renderSummaryMap();

    return () => {
      isMounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [actualPoints, players, showAllRounds]);

  return (
    <div className="w-full h-full bg-slate-900">
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}
