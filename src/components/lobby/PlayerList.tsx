"use client";

import React, { useState } from "react";
import { UserPlus, Trash2, Crown, Play, Copy, Check } from "lucide-react";

interface Player {
  id: string;
  nickname: string;
  score: number;
  isLocal?: boolean;
}

interface PlayerListProps {
  players: Player[];
  hostId: string;
  currentSocketId: string;
  roomCode: string;
  isHost: boolean;
  onStartGame: () => void;
  onAddLocalPlayer?: (name: string) => void;
  onRemoveLocalPlayer?: (playerId: string) => void;
}

export default function PlayerList({
  players,
  hostId,
  currentSocketId,
  roomCode,
  isHost,
  onStartGame,
  onAddLocalPlayer,
  onRemoveLocalPlayer,
}: PlayerListProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyInvite = () => {
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAddPlayerClick = () => {
    if (onAddLocalPlayer) {
      onAddLocalPlayer(`Player ${players.length + 1}`);
    } else {
      handleCopyInvite();
    }
  };

  return (
    <div className="bg-[#23272A]/95 border border-white/10 rounded-md shadow-2xl p-5 flex flex-col justify-between h-full min-h-[540px] text-slate-200">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white tracking-tight">Players</h2>
          <button
            type="button"
            onClick={handleCopyInvite}
            className="flex items-center gap-1.5 bg-[#32373D] hover:bg-[#3E444B] text-xs font-mono font-bold text-cyan-400 px-2.5 py-1.5 rounded border border-white/15 transition-colors cursor-pointer"
            title="Salin Kode Room"
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            <span>#{roomCode}</span>
          </button>
        </div>

        {/* Tombol + ADD ADDITIONAL PLAYER (Gaya Geotastic) */}
        <button
          type="button"
          onClick={handleAddPlayerClick}
          disabled={!isHost}
          className="w-full bg-[#2B3035] hover:bg-[#363C42] disabled:opacity-50 text-white font-bold text-xs uppercase tracking-wider py-2.5 px-4 rounded border border-white/25 flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <UserPlus size={15} />
          <span>ADD ADDITIONAL PLAYER</span>
        </button>

        <p className="text-[11px] leading-relaxed text-slate-400">
          Bagikan kode room <strong className="text-slate-200">#{roomCode}</strong> kepada teman untuk bermain multiplayer secara langsung, atau tambahkan pemain lokal untuk bermain bergantian di perangkat ini.
        </p>

        {/* Daftar Slot Pemain */}
        <div className="space-y-2.5 pt-1 max-h-[320px] overflow-y-auto pr-1">
          {players.map((p, index) => {
            const isRoomHost = p.id === hostId;
            const isMe = p.id === currentSocketId;

            return (
              <div
                key={p.id}
                className="bg-[#363B40] border border-white/15 rounded px-3.5 py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <span>Player {index + 1}</span>
                    {isRoomHost && (
                      <span className="inline-flex items-center gap-0.5 text-amber-400">
                        <Crown size={11} /> HOST
                      </span>
                    )}
                    {isMe && (
                      <span className="text-emerald-400 font-extrabold">(Anda)</span>
                    )}
                  </div>
                  <div className="text-sm font-bold text-white truncate mt-0.5">
                    {p.nickname}
                  </div>
                </div>

                {isHost && p.isLocal && onRemoveLocalPlayer && (
                  <button
                    type="button"
                    onClick={() => onRemoveLocalPlayer(p.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                    title="Hapus pemain lokal"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Tombol CTA Bawah START GAME (Cyan Solid ala Geotastic) */}
      <div className="pt-6">
        {isHost ? (
          <button
            type="button"
            onClick={onStartGame}
            className="w-full bg-[#26C6DA] hover:bg-[#00ACC1] text-slate-950 font-black text-sm uppercase tracking-wider py-3.5 px-6 rounded shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 transition-all hover:scale-[1.01] cursor-pointer"
          >
            <Play size={17} className="fill-slate-950" />
            <span>START GAME</span>
          </button>
        ) : (
          <div className="w-full bg-[#2B3035] border border-white/10 text-slate-300 text-xs font-bold uppercase tracking-wider py-3.5 px-4 rounded text-center">
            Menunggu Host Memulai...
          </div>
        )}
      </div>
    </div>
  );
}
