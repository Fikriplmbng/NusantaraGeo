"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSocket } from "@/lib/socket-client";
import {
  Globe2,
  Flame,
  Calendar,
  Users,
  Zap,
  ArrowRight,
  Crosshair,
  Building2,
  Music,
  Landmark,
  PlusCircle,
  Search,
  Sparkles,
  User,
  Compass,
  MapPin,
} from "lucide-react";

interface OpenRoom {
  roomCode: string;
  hostName: string;
  playerCount: number;
  gameMode: string;
}

const MODE_TILES = [
  {
    id: "PINPOINTING",
    title: "Pinpointing 360°",
    subtitle: "Eksplorasi Street View",
    bgClass:
      "bg-gradient-to-br from-[#D95F3B] to-[#B44626] hover:from-[#E46F4C] hover:to-[#C65230] shadow-[#D95F3B]/25",
    icon: Crosshair,
  },
  {
    id: "CITY_COUNTRY",
    title: "Kota & Provinsi",
    subtitle: "Tebak Wilayah Cepat",
    bgClass:
      "bg-gradient-to-br from-[#1FA87A] to-[#157E5B] hover:from-[#28BC8A] hover:to-[#1B926A] shadow-[#1FA87A]/25",
    icon: Building2,
  },
  {
    id: "ANTHEM",
    title: "Lagu & Anthem",
    subtitle: "Tebak Audio Daerah",
    bgClass:
      "bg-gradient-to-br from-[#1E6B8A] to-[#154D66] hover:from-[#2680A3] hover:to-[#1C6180] shadow-[#1E6B8A]/25",
    icon: Music,
  },
  {
    id: "CULTURE",
    title: "Budaya Nusantara",
    subtitle: "Tebak Warisan & Adat",
    bgClass:
      "bg-gradient-to-br from-[#C89632] to-[#9E721D] hover:from-[#E8B84B] hover:to-[#B88624] shadow-[#E8B84B]/20",
    icon: Landmark,
  },
  {
    id: "CUSTOM_MAP",
    title: "Buat Peta Kustom",
    subtitle: "Editor Titik Lokasi",
    bgClass:
      "bg-gradient-to-br from-[#354E8A] to-[#243866] hover:from-[#4260A8] hover:to-[#2E467D] shadow-[#354E8A]/25",
    icon: PlusCircle,
  },
];

const WEEK_DAYS = ["S", "S", "R", "K", "J", "S", "M"];

export default function HomePage() {
  const router = useRouter();
  const [nickname, setNickname] = useState("Explorer");
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [searchLobby, setSearchLobby] = useState("");
  const [onlineCount, setOnlineCount] = useState(1);
  const [openRooms, setOpenRooms] = useState<OpenRoom[]>([]);
  const [dailyCountdown, setDailyCountdown] = useState("12j 45m");

  // Muat nickname tersimpan dari localStorage
  useEffect(() => {
    const savedName = localStorage.getItem("nusantarageo_nickname");
    if (savedName) setNickname(savedName);
  }, []);

  const handleNicknameChange = (val: string) => {
    setNickname(val);
    localStorage.setItem("nusantarageo_nickname", val);
  };

  // Sinkronisasi daftar room terbuka & pemain online dari Socket.io
  useEffect(() => {
    const socket = getSocket();
    socket.emit("get_lobby_overview");

    socket.on("lobby_overview", (data: { onlinePlayers: number; openRooms: OpenRoom[] }) => {
      setOnlineCount(data.onlinePlayers || 1);
      setOpenRooms(data.openRooms || []);
    });

    const interval = setInterval(() => {
      socket.emit("get_lobby_overview");
    }, 5000);

    return () => {
      socket.off("lobby_overview");
      clearInterval(interval);
    };
  }, []);

  // Hitung mundur menuju reset Daily Challenge tengah malam
  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      const midnight = new Date();
      midnight.setHours(24, 0, 0, 0);
      const diffMs = midnight.getTime() - now.getTime();
      const hrs = Math.floor(diffMs / (1000 * 60 * 60));
      const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      setDailyCountdown(`${hrs}j ${mins}m tersisa`);
    };
    updateCountdown();
    const timer = setInterval(updateCountdown, 60000);
    return () => clearInterval(timer);
  }, []);

  const createAndEnterRoom = (mode: string = "PINPOINTING") => {
    if (mode === "CUSTOM_MAP") {
      router.push("/map-builder");
      return;
    }
    const randomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const cleanName = nickname.trim() || "Explorer";
    router.push(
      `/room/${randomCode}?name=${encodeURIComponent(cleanName)}&mode=${encodeURIComponent(mode)}`
    );
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomCodeInput.trim()) return;
    const cleanName = nickname.trim() || "Explorer";
    router.push(
      `/room/${roomCodeInput.trim().toUpperCase()}?name=${encodeURIComponent(cleanName)}`
    );
  };

  // Hari aktif dalam seminggu (0 = Senin ... 6 = Minggu)
  const todayIdx = (new Date().getDay() + 6) % 7;

  const filteredRooms = openRooms.filter(
    (r) =>
      r.roomCode.toLowerCase().includes(searchLobby.toLowerCase()) ||
      r.hostName.toLowerCase().includes(searchLobby.toLowerCase())
  );

  return (
    <div className="min-h-screen atlas-bg text-slate-100 flex flex-col relative overflow-x-hidden selection:bg-[#E8B84B] selection:text-[#0A1628]">
      {/* 1. TOP NAVIGATION BAR */}
      <header className="relative z-20 border-b border-[#234168]/80 bg-[#0A1628]/90 backdrop-blur-md px-6 py-3.5">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-4">
          {/* Logo & Menu Kiri */}
          <div className="flex items-center gap-8">
            <div
              onClick={() => router.push("/")}
              className="flex items-center gap-2.5 cursor-pointer group"
            >
              <div className="bg-gradient-to-br from-[#E8B84B] to-[#D95F3B] p-2 rounded-xl shadow-lg shadow-[#E8B84B]/20 group-hover:scale-105 transition-transform">
                <Compass size={22} className="text-[#0A1628]" strokeWidth={2.5} />
              </div>
              <span className="text-xl font-extrabold tracking-tight text-white">
                Nusantara<span className="text-[#E8B84B]">Geo</span>
              </span>
            </div>

            <nav className="hidden md:flex items-center gap-6 text-xs font-bold uppercase tracking-widest text-slate-300">
              <button
                onClick={() => createAndEnterRoom("PINPOINTING")}
                className="hover:text-[#E8B84B] transition-colors"
              >
                Pemain Tunggal
              </button>
              <button
                onClick={() => createAndEnterRoom("PINPOINTING")}
                className="hover:text-[#E8B84B] transition-colors"
              >
                Multiplayer
              </button>
              <button
                onClick={() => router.push("/map-builder")}
                className="hover:text-[#1FA87A] transition-colors"
              >
                Editor Peta
              </button>
            </nav>
          </div>

          {/* Input Nickname Langsung di Header Kanan */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-[#10223A] border border-[#234168] rounded-full px-3.5 py-1.5 focus-within:border-[#E8B84B] transition-colors">
              <User size={15} className="text-[#E8B84B]" />
              <span className="text-[11px] font-bold uppercase text-slate-400 hidden sm:inline">
                Nama:
              </span>
              <input
                type="text"
                value={nickname}
                onChange={(e) => handleNicknameChange(e.target.value)}
                placeholder="Nama Anda..."
                maxLength={18}
                className="bg-transparent text-sm font-bold text-white w-28 sm:w-36 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </header>

      {/* 2. KONTEN UTAMA (3 KOLOM + DECK TILE BAWAH) */}
      <main className="relative z-10 flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 flex flex-col justify-between gap-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center my-auto">
          {/* ZONA KIRI: STREAK & DAILY CHALLENGE (Gaya GeoGuessr) */}
          <aside className="lg:col-span-3 space-y-4">
            {/* Kartu Streak Mingguan */}
            <div className="bg-[#131A2B]/90 backdrop-blur-md border border-slate-800 rounded-2xl p-4 shadow-xl">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md bg-slate-800 text-slate-300">
                  Jejak Penjelajah
                </span>
                <div className="flex items-center gap-1 text-amber-400 font-extrabold text-sm">
                  <Flame size={18} className="fill-amber-400" />
                  <span>Aktif</span>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center">
                {WEEK_DAYS.map((day, idx) => {
                  const isToday = idx === todayIdx;
                  return (
                    <div
                      key={idx}
                      className={`py-2 rounded-lg text-xs font-bold border ${
                        isToday
                          ? "bg-amber-500/20 border-amber-400 text-amber-300 shadow-inner"
                          : "bg-slate-900/70 border-slate-800 text-slate-500"
                      }`}
                    >
                      {day}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Kartu Daily Nusantara Challenge */}
            <div
              onClick={() => createAndEnterRoom("PINPOINTING")}
              className="group cursor-pointer bg-gradient-to-br from-indigo-900/80 via-[#131A2B] to-slate-900 border border-indigo-500/30 hover:border-indigo-400 rounded-2xl p-5 shadow-xl transition-all hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-indigo-300 mb-1">
                    <Calendar size={13} /> Daily Challenge
                  </span>
                  <h3 className="text-lg font-extrabold italic text-white group-hover:text-indigo-300 transition-colors">
                    Jelajah 5 Kota RI
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">{dailyCountdown}</p>
                </div>
                <div className="bg-indigo-600/30 p-3 rounded-xl text-indigo-300 group-hover:scale-110 transition-transform">
                  <Compass size={26} />
                </div>
              </div>
            </div>

            {/* Kartu Ensiklopedia Nusantara */}
            <div
              onClick={() => createAndEnterRoom("CULTURE")}
              className="group cursor-pointer bg-gradient-to-br from-amber-900/40 via-[#131A2B] to-slate-900 border border-amber-500/25 hover:border-amber-400 rounded-2xl p-5 shadow-xl transition-all hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-400 mb-1">
                    <Sparkles size={13} /> Mode Edukasi
                  </span>
                  <h3 className="text-base font-extrabold italic text-white">
                    Wawasan Budaya & Lagu
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Uji pengetahuan 38 provinsi Indonesia
                  </p>
                </div>
                <div className="bg-amber-500/20 p-2.5 rounded-xl text-amber-300">
                  <Landmark size={24} />
                </div>
              </div>
            </div>
          </aside>

          {/* ZONA TENGAH: HERO GLOBE + QUICK PLAY & JOIN BAR */}
          <section className="lg:col-span-6 flex flex-col items-center text-center space-y-6 py-2">
            {/* Pill Status Live Pemain */}
            <div className="inline-flex items-center gap-3 bg-[#10223A]/90 border border-[#234168] px-4 py-1.5 rounded-full text-xs font-semibold shadow-lg">
              <span className="flex items-center gap-1.5 text-[#D95F3B] font-bold">
                <span className="w-2 h-2 rounded-full bg-[#D95F3B] animate-ping" />
                LIVE
              </span>
              <span className="text-[#234168]">|</span>
              <span className="text-slate-200 flex items-center gap-1.5">
                <Users size={14} className="text-[#1FA87A]" />
                <strong>{onlineCount}</strong> penjelajah online
              </span>
              <span className="text-[#234168]">|</span>
              <span className="text-slate-400">{openRooms.length} room aktif</span>
            </div>

            {/* Ilustrasi Visual Kompas & Pin Tengah (Archipelago Atlas) */}
            <div className="relative flex flex-col items-center justify-center my-2">
              <div className="absolute w-56 h-56 rounded-full bg-[#E8B84B]/15 blur-3xl" />
              <div className="relative z-10 flex flex-col items-center">
                {/* Pin Penjelajah Melayang */}
                <div className="bg-gradient-to-b from-[#E8B84B] to-[#D95F3B] p-3.5 rounded-2xl shadow-2xl shadow-[#D95F3B]/35 border-2 border-[#E8B84B]/50 -mb-4 z-20 animate-bounce">
                  <MapPin size={30} className="text-[#0A1628]" strokeWidth={2.5} />
                </div>
                {/* Bola Dunia Bercahaya */}
                <div className="w-40 h-40 rounded-full bg-gradient-to-br from-[#E8B84B] via-[#1FA87A] to-[#1E6B8A] p-1 shadow-[0_0_50px_rgba(31,168,122,0.3)] flex items-center justify-center">
                  <div className="w-full h-full rounded-full bg-[#0A1628]/90 backdrop-blur-sm flex items-center justify-center border border-[#E8B84B]/30">
                    <Globe2 size={82} className="text-[#E8B84B] opacity-90" />
                  </div>
                </div>
              </div>
              <h1 className="mt-5 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Jelajahi Sudut <span className="text-[#E8B84B]">Nusantara</span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 max-w-md mt-1">
                Atlas interaktif Indonesia — tebak Street View 360°, lagu daerah, dan warisan budaya bersama teman secara real-time.
              </p>
            </div>

            {/* Action Bar Utama */}
            <div className="w-full max-w-xl space-y-3">
              <button
                onClick={() => createAndEnterRoom("PINPOINTING")}
                className="w-full bg-gradient-to-r from-[#E8B84B] to-[#D9A234] hover:from-[#F2C763] hover:to-[#E8B84B] text-[#0A1628] font-extrabold text-base sm:text-lg py-4 px-6 rounded-xl shadow-xl shadow-[#E8B84B]/20 flex items-center justify-center gap-3 transition-all hover:scale-[1.02] cursor-pointer"
              >
                <Zap size={22} className="fill-[#0A1628]" />
                MAIN CEPAT — BUAT ROOM BARU
              </button>

              <form onSubmit={handleJoinRoom} className="flex gap-2">
                <input
                  type="text"
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value)}
                  placeholder="Masukkan Kode Room (Contoh: AB12CD)..."
                  className="flex-1 bg-[#10223A]/95 border border-[#234168] rounded-xl px-4 py-3 text-sm font-bold text-white uppercase tracking-wider placeholder:normal-case placeholder:font-normal focus:outline-none focus:border-[#E8B84B]"
                />
                <button
                  type="submit"
                  className="bg-[#162E4E] hover:bg-[#1D3B63] border border-[#2A4C78] text-white font-bold px-6 py-3 rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
                >
                  GABUNG <ArrowRight size={18} />
                </button>
              </form>
            </div>
          </section>

          {/* ZONA KANAN: SIDEBAR ROOM PUBLIK & KOMUNITAS (Gaya GeoGuessr) */}
          <aside className="lg:col-span-3 bg-[#131A2B]/90 backdrop-blur-md border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col h-[360px]">
            <div className="relative mb-3">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchLobby}
                onChange={(e) => setSearchLobby(e.target.value)}
                placeholder="Cari kode room / host..."
                className="w-full bg-slate-900/90 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-slate-600"
              />
            </div>

            <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                Room Menunggu Pemain
              </span>
              <span className="text-[11px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full font-bold">
                {filteredRooms.length}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {filteredRooms.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-4 text-slate-500 space-y-2">
                  <Users size={28} className="opacity-40" />
                  <p className="text-xs">
                    Belum ada room publik yang terbuka. Klik{" "}
                    <strong className="text-slate-300">Quick Play</strong> untuk membuat room!
                  </p>
                </div>
              ) : (
                filteredRooms.map((r) => (
                  <div
                    key={r.roomCode}
                    className="bg-slate-900/80 border border-slate-800 hover:border-slate-700 p-3 rounded-xl flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-cyan-400">
                          #{r.roomCode}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                          {r.gameMode}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 truncate mt-0.5">
                        Host: {r.hostName} • {r.playerCount} pemain
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        router.push(
                          `/room/${r.roomCode}?name=${encodeURIComponent(
                            nickname.trim() || "Explorer"
                          )}`
                        )
                      }
                      className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg shrink-0 transition-colors cursor-pointer"
                    >
                      Join
                    </button>
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>

        {/* 3. ZONA BAWAH: 5 KARTU MODE PERMAINAN */}
        <section className="pt-2">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {MODE_TILES.map((tile) => {
              const IconComponent = tile.icon;
              return (
                <button
                  key={tile.id}
                  onClick={() => createAndEnterRoom(tile.id)}
                  className={`${tile.bgClass} group relative rounded-2xl p-5 text-center flex flex-col items-center justify-between min-h-[168px] shadow-xl transition-all duration-200 hover:-translate-y-1.5 cursor-pointer border border-white/15`}
                >
                  <div className="my-auto bg-white/15 p-4 rounded-2xl backdrop-blur-sm group-hover:scale-110 transition-transform">
                    <IconComponent size={36} className="text-white" />
                  </div>
                  <div className="mt-3">
                    <h3 className="font-extrabold italic text-base sm:text-lg text-white leading-tight">
                      {tile.title}
                    </h3>
                    <p className="text-[11px] font-medium text-white/80 mt-0.5">
                      {tile.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      {/* 4. FOOTER HAK CIPTA */}
      <footer className="relative z-10 border-t border-[#234168]/70 bg-[#0A1628]/85 backdrop-blur-md px-6 py-4 mt-4">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Compass size={14} className="text-[#E8B84B]" />
            <span>
              © {new Date().getFullYear()}{" "}
              <strong className="text-slate-200">NusantaraGeo</strong> — Hak Cipta milik{" "}
              <strong className="text-[#E8B84B]">Muhammad Fikri Palembang</strong>
            </span>
          </div>
          <span className="text-[11px] text-slate-500">
            Versi 1.0 • Tema Archipelago Atlas
          </span>
        </div>
      </footer>
    </div>
  );
}
