"use client";

import { Trophy, RefreshCw, Clock, Users } from "lucide-react";
import { LeaderboardEntry, MOCK_SUBJECTS } from "@/lib/mockExamEngine";

interface MockLeaderboardProps {
  titleJa: string;
  subtitleJa?: string;
  entries: LeaderboardEntry[];
  currentUid?: string | null;
  loading: boolean;
  error?: string | null;
  isLoggedIn: boolean;
  onLogin: () => void;
  onRefresh: () => void;
}

function fmtSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function MockLeaderboard({
  titleJa,
  subtitleJa,
  entries,
  currentUid,
  loading,
  error,
  isLoggedIn,
  onLogin,
  onRefresh,
}: MockLeaderboardProps) {
  return (
    <section className="bg-slate-900 border border-amber-500/35 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <Trophy size={18} className="text-amber-400" />
            {titleJa}
          </h3>
          {subtitleJa && (
            <p className="text-[11px] text-slate-400 mt-0.5">{subtitleJa}</p>
          )}
        </div>
        {isLoggedIn && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="text-xs font-bold px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 flex items-center gap-1 transition"
          >
            <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
            更新
          </button>
        )}
      </div>

      {!isLoggedIn ? (
        <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-5 text-center space-y-3">
          <Users className="w-8 h-8 text-indigo-400 mx-auto" />
          <p className="text-xs text-slate-300">
            Googleアカウントでログインすると、ハンドルネームでランキングに参加＆みんなの順位を見られます！
          </p>
          <button
            type="button"
            onClick={onLogin}
            className="px-5 py-2.5 rounded-full bg-white hover:bg-slate-100 text-slate-900 font-black text-xs transition"
          >
            Googleでログインしてランキングを見る
          </button>
        </div>
      ) : loading ? (
        <div className="text-center py-6 text-xs text-slate-400">
          ランキングを読み込み中...
        </div>
      ) : error ? (
        <div className="text-center py-5 text-xs text-amber-300 bg-amber-950/30 border border-amber-500/30 rounded-2xl px-4">
          {error}
        </div>
      ) : entries.length === 0 ? (
        <div className="text-center py-6 text-xs text-slate-400 bg-slate-950/50 rounded-2xl border border-slate-800">
          まだ受験者がいません。最初の1位を取ろう！🏆
        </div>
      ) : (
        <div className="space-y-2">
          {entries.slice(0, 20).map((entry, idx) => {
            const rankNum = idx + 1;
            const isMe = currentUid && entry.uid === currentUid;
            const medal =
              rankNum === 1
                ? "🥇"
                : rankNum === 2
                ? "🥈"
                : rankNum === 3
                ? "🥉"
                : `${rankNum}位`;

            return (
              <div
                key={entry.uid}
                className={`rounded-2xl px-3.5 py-3 border flex items-center justify-between gap-3 flex-wrap ${
                  isMe
                    ? "bg-indigo-950/60 border-indigo-400/70"
                    : "bg-slate-950/70 border-slate-800"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 text-center font-black text-sm shrink-0 text-amber-300">
                    {medal}
                  </span>
                  <div className="w-9 h-9 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center text-lg shrink-0">
                    {entry.avatarEmoji || "🎓"}
                  </div>
                  <div className="min-w-0">
                    <div className="font-black text-sm text-white flex items-center gap-1.5 truncate">
                      <span className="truncate">{entry.handleName}</span>
                      {isMe && (
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-indigo-500 text-white shrink-0">
                          あなた
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5 flex-wrap">
                      <span className="flex items-center gap-0.5 font-mono">
                        <Clock size={10} /> {fmtSec(entry.elapsedSeconds)}
                      </span>
                      <span>判定 {entry.rank}</span>
                      <span className="hidden sm:inline text-slate-500">
                        {MOCK_SUBJECTS.map(
                          (s) => `${s.shortJa.slice(0, 1)}${entry.subjectScores[s.id] ?? 0}`
                        ).join(" ")}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-mono font-black text-lg text-amber-300 leading-none">
                    {entry.totalScore}
                    <span className="text-[11px] font-normal text-slate-400">
                      /300
                    </span>
                  </div>
                  <div className="text-[10px] text-cyan-300 font-bold mt-0.5">
                    偏差値 {entry.deviationScore}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
