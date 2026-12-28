"use client";

import React, { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { getSocket } from "@/lib/socket-client";
import HostSettingsPanel from "@/components/lobby/HostSettingsPanel";
import PlayerList from "@/components/lobby/PlayerList";
import StreetViewCanvas from "@/components/game-modes/StreetViewCanvas";
// import LeafletMiniMap from "@/components/game-modes/LeafletMiniMap";
import dynamic from "next/dynamic";
import AnthemPlayer from "@/components/game-modes/AnthemPlayer";
import CultureViewer from "@/components/game-modes/CultureViewer";
import CityCountryInput from "@/components/game-modes/CityCountryInput";
import GameHUD from "@/components/shared/GameHUD";
import RoundSummaryModal from "@/components/shared/RoundSummaryModal";
import {
  ArrowLeft,
  Home,
  User,
  AlertCircle,
  X,
  Users,
  Crown,
  LogOut,
  CheckCircle2,
  Clock,
  ArrowLeftRight,
} from "lucide-react";
import {
  isAnthemQuestion,
  isCultureQuestion,
  isLocationQuestion,
  type RoomErrorPayload,
  type RoomSettings,
  type RoomState,
  type TimerTickPayload,
} from "@/types/game";

const LeafletMiniMap = dynamic(
  () => import("@/components/game-modes/LeafletMiniMap"),
  { ssr: false }
);

const MODE_TITLES: Record<string, string> = {
  PINPOINTING: "Pinpointing 360°",
  CITY_COUNTRY: "Kota & Provinsi",
  ANTHEM: "Lagu & Anthem",
  CULTURE: "Budaya Nusantara",
};

export default function RoomPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();

  const rawRoomCode = (params.roomCode as string) || "ROOM";
  const roomCode = rawRoomCode.trim().toUpperCase();
  const nickname = searchParams.get("name") || "Explorer";
  const initialMode = searchParams.get("mode") || "PINPOINTING";
  const initialMapId = searchParams.get("mapId") || undefined;

  const [room, setRoom] = useState<RoomState | null>(null);
  const [socketId, setSocketId] = useState<string>("");
  const [timeLeft, setTimeLeft] = useState<number>(60);
  const [selectedGuess, setSelectedGuess] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [cityAnswer, setCityAnswer] = useState("");
  const [roomError, setRoomError] = useState<string | null>(null);
  const [isSwapped, setIsSwapped] = useState(false);
  const [showRoomMenu, setShowRoomMenu] = useState(false);
  const activeRoundKeyRef = useRef<string>("");
  const activeRoundNumRef = useRef<number>(1);
  const roomStatusRef = useRef<string>("WAITING");
  const lastTickRef = useRef<{ round: number; timeLeft: number }>({
    round: 0,
    timeLeft: Number.MAX_SAFE_INTEGER,
  });

  useEffect(() => {
    const socket = getSocket();

    const onConnect = () => {
      setSocketId(socket.id || "");
      socket.emit("join_room", {
        roomCode,
        nickname,
        initialMode,
        initialMapId,
      });
    };

    const onRoomState = (updatedRoom: RoomState) => {
      setRoom(updatedRoom);
      activeRoundNumRef.current = updatedRoom.currentRound;
      roomStatusRef.current = updatedRoom.status;

      if (updatedRoom.status === "IN_PROGRESS") {
        const roundKey = `${updatedRoom.roomCode}:${updatedRoom.currentRound}`;
        if (activeRoundKeyRef.current !== roundKey) {
          activeRoundKeyRef.current = roundKey;
          lastTickRef.current = {
            round: updatedRoom.currentRound,
            timeLeft: updatedRoom.timeLeft,
          };
          setTimeLeft(updatedRoom.timeLeft);
          setSelectedGuess(null);
          setCityAnswer("");
          setRoomError(null);
          setIsSwapped(false);
        } else {
          // Cegah glitch lompat mundur pada timer saat room_state masuk di tengah ronde yang sama
          const nextSec = updatedRoom.roundEndsAt
            ? Math.max(0, Math.ceil((updatedRoom.roundEndsAt - Date.now()) / 1000))
            : updatedRoom.timeLeft;
          if (nextSec <= lastTickRef.current.timeLeft) {
            lastTickRef.current = {
              round: updatedRoom.currentRound,
              timeLeft: nextSec,
            };
            setTimeLeft(nextSec);
          }
        }
      } else {
        activeRoundKeyRef.current = "";
        setTimeLeft(updatedRoom.timeLeft);
        setIsSwapped(false);
      }
    };

    const onTimerTick = (payload: number | TimerTickPayload) => {
      if (roomStatusRef.current !== "IN_PROGRESS") return;
      const incomingRound =
        typeof payload === "number" ? activeRoundNumRef.current : payload.round;
      const incomingTime = typeof payload === "number" ? payload : payload.timeLeft;

      if (incomingRound !== activeRoundNumRef.current) return;
      if (
        lastTickRef.current.round === incomingRound &&
        incomingTime > lastTickRef.current.timeLeft
      ) {
        return;
      }

      lastTickRef.current = { round: incomingRound, timeLeft: incomingTime };
      setTimeLeft(incomingTime);
    };

    const onRoomError = (err: RoomErrorPayload) => {
      setRoomError(err?.message || "Terjadi kesalahan pada room.");
    };

    if (socket.connected) {
      onConnect();
    } else {
      socket.on("connect", onConnect);
    }

    socket.on("room_state", onRoomState);
    socket.on("timer_tick", onTimerTick);
    socket.on("room_error", onRoomError);

    return () => {
      socket.off("connect", onConnect);
      socket.off("room_state", onRoomState);
      socket.off("timer_tick", onTimerTick);
      socket.off("room_error", onRoomError);
    };
  }, [roomCode, nickname, initialMode, initialMapId]);

  const currentPlayerState = room?.players.find((p) => p.id === socketId);

  // Shortcut Space (submit guess), Tab (swap Street View <-> MiniMap), Esc (panel room)
  useEffect(() => {
    if (!room) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      // Esc: buka/tutup panel daftar pemain & menu keluar room (prioritas di belakang modal warna)
      if (e.key === "Escape") {
        if (e.defaultPrevented) return;
        e.preventDefault();
        setShowRoomMenu((prev) => !prev);
        return;
      }

      if (room.status !== "IN_PROGRESS") return;

      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      // Tab: tukar tampilan Street View dengan Mini-Map pada mode PINPOINTING
      if (e.key === "Tab" && room.settings.gameMode === "PINPOINTING") {
        e.preventDefault();
        setIsSwapped((prev) => !prev);
        return;
      }

      if (isTyping || e.repeat) return;

      const allowPinChange =
        room.settings.gameMode === "PINPOINTING" &&
        room.settings.pinpointSubmitMode === "ALLOW_CHANGE";
      if (currentPlayerState?.hasGuessed && !allowPinChange) return;

      if (e.code !== "Space" && e.key !== " ") return;

      if (room.settings.gameMode === "PINPOINTING" && selectedGuess) {
        e.preventDefault();
        getSocket().emit("submit_guess", {
          roomCode,
          payload: { lat: selectedGuess.lat, lng: selectedGuess.lng },
        });
      } else if (
        room.settings.gameMode === "CITY_COUNTRY" &&
        cityAnswer.trim()
      ) {
        e.preventDefault();
        getSocket().emit("submit_guess", {
          roomCode,
          payload: { answer: cityAnswer.trim() },
        });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [room, roomCode, selectedGuess, cityAnswer, currentPlayerState?.hasGuessed]);

  if (!room) {
    return (
      <div className="min-h-screen bg-[#14171A] text-white flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold text-slate-300">
            Menghubungkan ke lobi #{roomCode}...
          </p>
        </div>
      </div>
    );
  }

  const isHost = room.hostId === socketId;
  const currentPlayer = room.players.find((p) => p.id === socketId);
  const currentQuestion = room.questions?.[room.currentRound - 1];

  const handleUpdateSettings = (newSettings: Partial<RoomSettings>) => {
    getSocket().emit("update_settings", { roomCode, newSettings });
  };

  const handleStartGame = () => {
    getSocket().emit("start_game", { roomCode });
  };

  const handleAddLocalPlayer = (name: string) => {
    getSocket().emit("add_local_player", { roomCode, nickname: name });
  };

  const handleRemoveLocalPlayer = (playerId: string) => {
    getSocket().emit("remove_local_player", { roomCode, playerId });
  };

  const handleSelectPin = (lat: number, lng: number) => {
    const isLocked =
      Boolean(currentPlayer?.hasGuessed) &&
      (room.settings.pinpointSubmitMode || "LOCK") === "LOCK";
    if (isLocked) return;

    setSelectedGuess({ lat, lng });
    getSocket().emit("update_draft_guess", {
      roomCode,
      payload: { lat, lng },
    });
  };

  const handleCityAnswerChange = (val: string) => {
    setCityAnswer(val);
    getSocket().emit("update_draft_guess", {
      roomCode,
      payload: { answer: val },
    });
  };

  const handleConfirmPinpoint = () => {
    if (!selectedGuess) return;
    getSocket().emit("submit_guess", {
      roomCode,
      payload: { lat: selectedGuess.lat, lng: selectedGuess.lng },
    });
  };

  const handleSubmitTextGuess = (answerText: string) => {
    if (!answerText.trim()) return;
    getSocket().emit("submit_guess", {
      roomCode,
      payload: { answer: answerText.trim() },
    });
  };

  const handleNextRound = () => {
    getSocket().emit("next_round", { roomCode });
  };

  // ==========================================
  // 1. TAMPILAN LOBBY (Gaya Geotastic)
  // ==========================================
  if (room.status === "WAITING") {
    const modeLabel =
      MODE_TITLES[room.settings.gameMode] || room.settings.gameMode;

    return (
      <div className="min-h-screen flex flex-col text-slate-100 atlas-bg relative overflow-x-hidden">
        {/* TOP BAR LOBBY */}
        <header className="bg-[#0A1628]/90 backdrop-blur-md border-b border-[#234168]/80 px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.push("/")}
              className="p-2 rounded-lg hover:bg-[#162E4E] text-slate-300 hover:text-[#E8B84B] transition-colors cursor-pointer"
              title="Kembali"
            >
              <ArrowLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="p-2 rounded-lg hover:bg-[#162E4E] text-slate-300 hover:text-[#E8B84B] transition-colors cursor-pointer"
              title="Halaman Utama"
            >
              <Home size={18} />
            </button>
            <span className="hidden sm:inline text-xs font-extrabold uppercase tracking-widest text-[#E8B84B] pl-2 border-l border-[#234168]">
              Lobi Ekspedisi
            </span>
          </div>

          <h1 className="text-base sm:text-lg font-extrabold tracking-wide text-white">
            {modeLabel}
          </h1>

          <div className="flex items-center gap-2 bg-[#10223A] border border-[#234168] px-3 py-1.5 rounded-full text-xs font-bold text-slate-200">
            <User size={14} className="text-[#E8B84B]" />
            <span>{nickname}</span>
          </div>
        </header>

        {/* KONTEN UTAMA 2 KOLOM (Kiri: Advanced Settings | Kanan: Players) */}
        <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 space-y-4">
          {roomError && (
            <div className="bg-rose-500/15 border border-rose-500/40 text-rose-200 px-4 py-3 rounded-lg flex items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-2">
                <AlertCircle size={16} className="text-rose-400 shrink-0" />
                <span>{roomError}</span>
              </div>
              <button
                type="button"
                onClick={() => setRoomError(null)}
                className="text-rose-300 hover:text-white cursor-pointer"
                aria-label="Tutup pesan error"
              >
                <X size={16} />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-8">
              <HostSettingsPanel
                settings={room.settings}
                isHost={isHost}
                onUpdateSettings={handleUpdateSettings}
              />
            </div>

            <div className="lg:col-span-4">
              <PlayerList
                players={room.players}
                hostId={room.hostId}
                currentSocketId={socketId}
                roomCode={roomCode}
                isHost={isHost}
                onStartGame={handleStartGame}
                onAddLocalPlayer={handleAddLocalPlayer}
                onRemoveLocalPlayer={handleRemoveLocalPlayer}
              />
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ==========================================
  // 2. TAMPILAN PERMAINAN AKTIF & HASIL RONDE
  // ==========================================
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 text-white">
      <GameHUD
        roomCode={roomCode}
        currentRound={room.currentRound}
        totalRounds={room.settings.totalRounds}
        timeLeft={timeLeft}
        cameraControl={room.settings.cameraControl}
        totalScore={currentPlayer?.score || 0}
      />

      {roomError && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 bg-rose-950/95 border border-rose-500/50 text-rose-100 px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 text-xs font-bold">
          <AlertCircle size={15} className="text-rose-400 shrink-0" />
          <span>{roomError}</span>
          <button
            type="button"
            onClick={() => setRoomError(null)}
            className="text-rose-300 hover:text-white ml-1 cursor-pointer"
            aria-label="Tutup pesan error"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* MODE PINPOINTING */}
      {room.settings.gameMode === "PINPOINTING" &&
        isLocationQuestion(currentQuestion) && (
          <>
            <div
              className={
                isSwapped
                  ? "fixed bottom-5 right-5 z-30 w-[350px] h-[245px] max-w-[90vw] rounded-xl overflow-hidden border-2 border-cyan-400/75 shadow-2xl flex flex-col bg-slate-950 transition-all duration-200"
                  : "fixed inset-0 z-0 transition-all duration-200"
              }
            >
              {isSwapped && (
                <div className="flex items-center justify-between bg-slate-900/95 border-b border-slate-700 px-3 py-1.5 text-xs shrink-0">
                  <span className="font-bold text-slate-200">Street View</span>
                  <button
                    type="button"
                    onClick={() => setIsSwapped(false)}
                    className="flex items-center gap-1 text-[11px] font-bold text-cyan-400 hover:text-cyan-300 cursor-pointer"
                  >
                    <ArrowLeftRight size={12} /> Perluas (Tab)
                  </button>
                </div>
              )}
              <div className="flex-1 relative w-full h-full">
                <StreetViewCanvas
                  lat={currentQuestion.lat}
                  lng={currentQuestion.lng}
                  heading={currentQuestion.heading || 0}
                  pitch={currentQuestion.pitch || 0}
                  zoom={currentQuestion.zoom || 1}
                  cameraMode={room.settings.cameraControl}
                  isCompact={isSwapped}
                  hideCompass={Boolean(room.settings.hideCompass)}
                />
              </div>
            </div>

            <LeafletMiniMap
              selectedGuess={selectedGuess}
              onSelectGuess={handleSelectPin}
              onConfirmGuess={handleConfirmPinpoint}
              hasGuessed={Boolean(currentPlayer?.hasGuessed)}
              submitMode={room.settings.pinpointSubmitMode || "LOCK"}
              isFullView={isSwapped}
              onToggleSwap={() => setIsSwapped((prev) => !prev)}
            />
          </>
        )}

      {/* MODE KOTA & PROVINSI */}
      {room.settings.gameMode === "CITY_COUNTRY" &&
        isLocationQuestion(currentQuestion) && (
          <>
            <StreetViewCanvas
              lat={currentQuestion.lat}
              lng={currentQuestion.lng}
              heading={currentQuestion.heading || 0}
              pitch={currentQuestion.pitch || 0}
              zoom={currentQuestion.zoom || 1}
              cameraMode={room.settings.cameraControl}
              hideCompass={Boolean(room.settings.hideCompass)}
            />

            <CityCountryInput
              value={cityAnswer}
              onChange={handleCityAnswerChange}
              onSubmit={handleSubmitTextGuess}
              hasGuessed={Boolean(currentPlayer?.hasGuessed)}
              wrongGuesses={currentPlayer?.wrongGuesses || []}
              maxLives={currentPlayer?.maxLives || 3}
            />
          </>
        )}

      {/* MODE ANTHEM */}
      {room.settings.gameMode === "ANTHEM" &&
        isAnthemQuestion(currentQuestion) && (
          <AnthemPlayer
            question={currentQuestion}
            hasGuessed={Boolean(currentPlayer?.hasGuessed)}
            onSubmitAnswer={handleSubmitTextGuess}
          />
        )}

      {/* MODE CULTURE */}
      {room.settings.gameMode === "CULTURE" &&
        isCultureQuestion(currentQuestion) && (
          <CultureViewer
            question={currentQuestion}
            hasGuessed={Boolean(currentPlayer?.hasGuessed)}
            onSubmitAnswer={handleSubmitTextGuess}
          />
        )}

      {/* PANEL KIRI ROOM MENU (Shortcut: Escape) */}
      {showRoomMenu && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex"
          onClick={() => setShowRoomMenu(false)}
        >
          <aside
            className="w-80 max-w-[90vw] h-full bg-[#151A26] border-r border-slate-700/80 shadow-2xl flex flex-col justify-between p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4 overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h2 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                    <Users size={16} className="text-cyan-400" />
                    Pemain di Room
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
                    #{roomCode} • Ronde {room.currentRound}/{room.settings.totalRounds}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRoomMenu(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                  aria-label="Tutup panel room"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-2">
                {[...room.players]
                  .sort((a, b) => b.score - a.score)
                  .map((p, idx) => (
                    <div
                      key={p.id}
                      className="bg-slate-900/90 border border-slate-800 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 ${
                            idx === 0
                              ? "bg-amber-400 text-slate-950"
                              : "bg-slate-800 text-slate-300"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate flex items-center gap-1">
                            <span className="truncate">{p.nickname}</span>
                            {p.id === room.hostId && (
                              <Crown size={11} className="text-amber-400 shrink-0" />
                            )}
                            {p.id === socketId && (
                              <span className="text-[10px] text-emerald-400">(Anda)</span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                            {p.hasGuessed ? (
                              <>
                                <CheckCircle2 size={10} className="text-emerald-400" />
                                <span className="text-emerald-400">Sudah menebak</span>
                              </>
                            ) : (
                              <>
                                <Clock size={10} className="text-amber-400" />
                                <span>Menebak...</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-black text-cyan-400 shrink-0">
                        {p.score.toLocaleString("id-ID")}
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 space-y-2">
              <button
                type="button"
                onClick={() => setShowRoomMenu(false)}
                className="w-full bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs py-2.5 rounded-xl transition-colors cursor-pointer"
              >
                Lanjutkan Bermain (Esc)
              </button>
              <button
                type="button"
                onClick={() => router.push("/")}
                className="w-full bg-rose-600/90 hover:bg-rose-500 text-white font-extrabold text-xs py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LogOut size={14} />
                <span>Keluar dari Room</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* LAYAR PENUH RINGKASAN RONDE & AKHIR GAME */}
      {(room.status === "ROUND_SUMMARY" || room.status === "FINISHED") && (
        <RoundSummaryModal
          isFinished={room.status === "FINISHED"}
          isHost={isHost}
          players={room.players}
          question={currentQuestion}
          allQuestions={room.questions}
          gameMode={room.settings.gameMode}
          currentRound={room.currentRound}
          totalRounds={room.settings.totalRounds}
          onNextRound={handleNextRound}
          onPlayAgain={handleStartGame}
          onBackHome={() => router.push("/")}
        />
      )}
    </div>
  );
}
