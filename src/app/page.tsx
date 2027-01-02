"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  GraduationCap,
  Sparkles,
  BookOpen,
  Compass,
  Headphones,
  History,
  FlaskConical,
  Calculator,
  ScrollText,
  ChevronRight,
  Pencil,
  LogOut,
  ShieldCheck,
  Flame,
  CalendarDays,
  Award,
} from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import HandleNameModal from "@/components/HandleNameModal";
import { loadRevengeBox } from "@/lib/revengeBox";

export default function PortalHomePage() {
  const { user, userData, loading, error, login, logout, updateProfile } =
    useAuth();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [dismissedFirstPrompt, setDismissedFirstPrompt] = useState(false);
  const [revengeCount, setRevengeCount] = useState<number>(0);

  useEffect(() => {
    void loadRevengeBox(user?.uid).then((list) => setRevengeCount(list.length));
  }, [user?.uid]);

  const combinedCalendar = useMemo(() => {
    const set = new Set<string>();
    for (const d of userData?.studyCalendar ?? []) set.add(d);
    for (const d of userData?.socialStats?.studyCalendar ?? []) set.add(d);
    for (const d of userData?.sugakuStats?.studyCalendar ?? []) set.add(d);
    for (const d of userData?.kokugoStats?.studyCalendar ?? []) set.add(d);
    for (const d of userData?.rikaStats?.studyCalendar ?? []) set.add(d);
    return set;
  }, [userData]);

  const maxStreak = Math.max(
    userData?.streakCount ?? 0,
    userData?.socialStats?.streakCount ?? 0,
    userData?.sugakuStats?.streakCount ?? 0,
    userData?.kokugoStats?.streakCount ?? 0,
    userData?.rikaStats?.streakCount ?? 0
  );
  const totalExp =
    (userData?.exp ?? 0) +
    (userData?.socialStats?.exp ?? 0) +
    (userData?.sugakuStats?.exp ?? 0) +
    (userData?.kokugoStats?.exp ?? 0) +
    (userData?.rikaStats?.exp ?? 0);
  const unifiedLevel = Math.floor(totalExp / 100) + 1;

  const needsHandleSetup = !!userData && !userData.handleName;
  const showHandleModal =
    isProfileOpen || (needsHandleSetup && !dismissedFirstPrompt);
  const shownName = userData?.handleName || "プレイヤー";
  const shownEmoji = userData?.avatarEmoji || "";

  const renderCalendar = () => {
    const today = new Date();
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d
        .toLocaleDateString("ja-JP", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        })
        .replace(/\//g, "-");
      const isStudied = combinedCalendar.has(dateStr);
      const isToday = i === 0;
      days.push(
        <div
          key={dateStr}
          className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
            isStudied
              ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/30"
              : "bg-slate-800 text-slate-500"
          } ${isToday && !isStudied ? "ring-2 ring-amber-400" : ""}`}
        >
          {d.getDate()}
        </div>
      );
    }
    return days;
  };

  return (
    <main className="min-h-screen bg-[#0B1120] text-slate-100 relative overflow-hidden pb-20">
      {/* Background Glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-24 w-96 h-96 bg-indigo-600/15 rounded-full blur-[120px]" />
        <div className="absolute top-1/3 -right-24 w-96 h-96 bg-emerald-500/10 rounded-full blur-[120px]" />
      </div>

      <HandleNameModal
        isOpen={showHandleModal}
        isFirstTime={needsHandleSetup && !isProfileOpen}
        currentHandleName={userData?.handleName || ""}
        currentAvatarEmoji={shownEmoji}
        googlePhotoURL={user?.photoURL}
        onSave={updateProfile}
        onClose={() => {
          setIsProfileOpen(false);
          setDismissedFirstPrompt(true);
        }}
      />

      <div className="relative z-10 max-w-4xl mx-auto px-4 pt-5 space-y-6">
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-3 bg-slate-900/90 backdrop-blur border border-slate-800 rounded-full px-5 py-2.5 shadow-xl">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-emerald-500 flex items-center justify-center shadow-lg">
              <GraduationCap size={20} className="text-white" />
            </div>
            <div>
              <div className="font-black text-base sm:text-lg leading-none text-white">
                Step Study
              </div>
              <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                study.hirogeru.net
              </div>
            </div>
          </div>

          {loading ? (
            <div className="text-xs text-slate-400 px-3">確認中...</div>
          ) : user ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsProfileOpen(true)}
                className="flex items-center gap-2.5 rounded-full pl-3 pr-1.5 py-1 hover:bg-slate-800 transition group text-right"
                title="全教科共通プロフィールを変更"
              >
                <div className="hidden sm:block">
                  <div className="font-bold text-slate-100 text-sm leading-none flex items-center justify-end gap-1">
                    <span>{shownName}</span>
                    <Pencil
                      size={11}
                      className="text-slate-400 group-hover:text-indigo-400"
                    />
                  </div>
                  <div className="text-[11px] text-indigo-300 font-bold mt-1">
                    総合 Lv.{unifiedLevel}
                  </div>
                </div>
                {shownEmoji ? (
                  <div className="w-9 h-9 rounded-full border-2 border-indigo-400 bg-slate-950 flex items-center justify-center text-lg">
                    {shownEmoji}
                  </div>
                ) : user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt="User"
                    className="w-9 h-9 rounded-full border-2 border-indigo-400 object-cover"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full border-2 border-indigo-400 bg-slate-800 flex items-center justify-center text-xs font-bold">
                    {shownName.slice(0, 1)}
                  </div>
                )}
              </button>
              <button
                type="button"
                onClick={logout}
                className="p-2 rounded-full text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
                title="ログアウト（全教科共通）"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={login}
              className="bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs sm:text-sm px-4 py-2 rounded-full shadow flex items-center gap-2 transition active:scale-95"
            >
              <GoogleIcon className="w-4 h-4" />
              <span>Googleでログイン</span>
            </button>
          )}
        </header>

        {/* Hero / SSO Banner */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/70 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-400/30">
                <Sparkles size={13} />
                小学生〜中学3年生・科学ベースの教科別学習ポータル
              </div>
              <h1 className="text-2xl sm:text-4xl font-black text-white leading-tight">
                {user
                  ? `おかえり、${shownName}！`
                  : "1回のログインで、全教科をステップアップ。"}
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                シーン記憶・思い出すテスト・インターバル復習で、英語も社会もムリなく定着。Googleアカウントでログインすれば、どの教科の学習記録も自動で保存されます。
              </p>
            </div>

            {!user && !loading && (
              <div className="w-full sm:w-auto">
                <button
                  type="button"
                  onClick={login}
                  className="w-full sm:w-auto bg-white hover:bg-slate-100 text-slate-900 font-black py-3.5 px-6 rounded-2xl shadow-xl flex items-center justify-center gap-3 transition hover:scale-[1.02] active:scale-95"
                >
                  <GoogleIcon className="w-5 h-5" />
                  <span>Googleアカウントで始める</span>
                </button>
              </div>
            )}
          </div>

          {error && (
            <div className="text-xs font-bold text-rose-300 bg-rose-950/60 border border-rose-500/40 rounded-xl px-4 py-2.5">
              {error}
            </div>
          )}

          {/* Logged-in Unified Stats */}
          {user && userData && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
              <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-rose-500/15 text-rose-400">
                  <Flame size={22} />
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 font-bold">
                    最長連続学習
                  </div>
                  <div className="text-xl font-black text-white">
                    {maxStreak}
                    <span className="text-xs font-normal text-slate-400 ml-1">
                      日
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-400">
                  <ShieldCheck size={22} />
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 font-bold">
                    全教科の合計 EXP
                  </div>
                  <div className="text-xl font-black text-emerald-300">
                    {totalExp}
                    <span className="text-xs font-normal text-slate-400 ml-1">
                      EXP (Lv.{unifiedLevel})
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                  <CalendarDays size={13} />
                  直近7日間の学習（全教科合算）
                </div>
                <div className="flex justify-between items-center gap-1">
                  {renderCalendar()}
                </div>
              </div>
            </div>
          )}
        </motion.section>

        {/* 5-Subject 300-Point Mock Exam Highlight Banner */}
        <Link
          href="/mock-test"
          className="block bg-gradient-to-r from-amber-500/20 via-indigo-950/90 to-rose-950/60 hover:from-amber-500/30 border-2 border-amber-400/60 rounded-3xl p-5 sm:p-6 shadow-2xl transition group"
        >
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="space-y-1.5 max-w-xl">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-xs font-black px-3 py-1 rounded-full bg-amber-400 text-slate-950">
                  <Award size={13} />
                  5教科 300点満点
                </span>
                <span className="text-xs font-bold text-amber-200">
                  1,070問超＋数学無限生成 ・ レーダーチャート＆推定偏差値つき
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white">
                5教科 統一模試 ＆ 友達対戦（300点満点）
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                「今週の統一模試」や「友達対戦コード」でみんな同じ問題に挑戦＆ハンドルネームでランキング勝負！公民・世界地理・理科24単元・国語新語彙も反映済みです。
              </p>
            </div>
            <div className="flex items-center gap-3 ml-auto">
              {userData?.mockBestScore !== null &&
                userData?.mockBestScore !== undefined && (
                  <div className="text-right bg-slate-950/70 border border-amber-400/40 rounded-2xl px-3.5 py-2">
                    <div className="text-[10px] font-bold text-slate-400">
                      自己ベスト
                    </div>
                    <div className="font-mono font-black text-lg text-amber-300 leading-none mt-0.5">
                      {userData.mockBestScore}
                      <span className="text-xs text-slate-400 font-normal">
                        /300
                      </span>
                    </div>
                  </div>
                )}
              <div className="px-4 py-3 rounded-2xl bg-amber-400 group-hover:bg-amber-300 text-slate-950 font-black text-sm flex items-center gap-1 transition">
                <span>模試を受ける</span>
                <ChevronRight
                  size={18}
                  className="group-hover:translate-x-1 transition-transform"
                />
              </div>
            </div>
          </div>
        </Link>

        {/* Cross-Subject Revenge Box Banner */}
        <Link
          href="/revenge"
          className="block bg-gradient-to-r from-rose-950/80 via-slate-900 to-orange-950/50 hover:from-rose-900/80 border border-rose-500/50 rounded-3xl p-4 sm:p-5 shadow-xl transition group"
        >
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-rose-300 shrink-0">
                <Flame size={22} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-black text-base sm:text-lg text-white">
                    全教科 苦手問題リベンジBOX
                  </span>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-500 text-white">
                    NEW
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  各教科や統一模試で間違えた問題を自動ストック！正解して撃破すれば弱点だけを最速で克服できます。
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 ml-auto">
              <div className="bg-slate-950/80 border border-rose-500/40 rounded-xl px-3 py-1.5 text-center">
                <div className="text-[10px] text-slate-400 font-bold">
                  ストック中
                </div>
                <div className="font-mono font-black text-base text-rose-300 leading-none mt-0.5">
                  {revengeCount}
                  <span className="text-[11px] font-normal text-slate-400 ml-0.5">
                    問
                  </span>
                </div>
              </div>
              <div className="px-3.5 py-2.5 rounded-xl bg-rose-500 group-hover:bg-rose-400 text-white font-black text-xs flex items-center gap-1 transition">
                <span>リベンジする</span>
                <ChevronRight
                  size={15}
                  className="group-hover:translate-x-0.5 transition-transform"
                />
              </div>
            </div>
          </div>
        </Link>

        {/* Active Subject Apps */}
        <section className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-lg font-black text-white">
              学習する教科を選ぼう
            </h2>
            <span className="text-xs font-bold text-emerald-300">
              主要5教科 すべて公開中！
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* English App Card */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-orange-950/40 border border-orange-500/40 rounded-3xl p-6 flex flex-col justify-between space-y-5 shadow-xl">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-orange-500/20 text-orange-300 border border-orange-400/30">
                    <BookOpen size={13} />
                    英語 / /english
                  </span>
                  {userData && (
                    <span className="text-xs font-black text-orange-300 font-mono">
                      Lv.{userData.level} ・ {userData.exp} EXP
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-2xl font-black text-white">
                    Step English
                  </h3>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                    小学生〜中学3年生の全1,529語・153シーンを収録。イラスト×シーン記憶、まとめテスト、ネイティブ音声のビート・リスニング道場で英語の耳と語彙を鍛えます。
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  <a
                    href="/english/scene-study"
                    className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-indigo-500/15 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-400/30 transition"
                  >
                    ✨ シーン学習 × まとめテスト
                  </a>
                  <a
                    href="/english/listening"
                    className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-400/30 flex items-center gap-1 transition"
                  >
                    <Headphones size={12} />
                    ビート・リスニング道場
                  </a>
                </div>
              </div>

              <a
                href="/english"
                className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-slate-950 font-black text-sm flex items-center justify-between shadow-lg transition group"
              >
                <span>Step English を開く</span>
                <ChevronRight
                  size={18}
                  className="group-hover:translate-x-1 transition-transform"
                />
              </a>
            </div>

            {/* Social Studies App Card */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/50 border border-emerald-500/40 rounded-3xl p-6 flex flex-col justify-between space-y-5 shadow-xl">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                    <Compass size={13} />
                    社会（地理・歴史・公民） / /syakai
                  </span>
                  {userData?.socialStats && (
                    <span className="text-xs font-black text-emerald-300 font-mono">
                      Lv.{userData.socialStats.level} ・{" "}
                      {userData.socialStats.completedScenesCount}/40シーン
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-2xl font-black text-white">
                    Step Syakai
                  </h3>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                    日本地理＋世界地理＋日本史＋公民の全40シーン（320用語）を因果ストーリーで暗記！SVG雨温図＆時差計算ドリル、日本47都道府県＆世界の白地図タップ道場、歴史年表道場までフル装備！
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  <a
                    href="/syakai/study?subject=civics"
                    className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-indigo-500/20 hover:bg-indigo-500/35 text-indigo-200 border border-indigo-400/40 transition"
                  >
                    ⚖️ 公民（8シーン）
                  </a>
                  <a
                    href="/syakai/world"
                    className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-cyan-500/15 hover:bg-cyan-500/30 text-cyan-200 border border-cyan-400/30 transition"
                  >
                    🌍 雨温図＆時差ドリル
                  </a>
                  <a
                    href="/syakai/map"
                    className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-400/30 transition"
                  >
                    🗾 白地図タップ道場
                  </a>
                  <a
                    href="/syakai/timeline"
                    className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-amber-500/15 hover:bg-amber-500/30 text-amber-300 border border-amber-400/30 flex items-center gap-1 transition"
                  >
                    <History size={12} />
                    歴史年表道場
                  </a>
                </div>
              </div>

              <a
                href="/syakai"
                className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-sm flex items-center justify-between shadow-lg transition group"
              >
                <span>Step Syakai を開く</span>
                <ChevronRight
                  size={18}
                  className="group-hover:translate-x-1 transition-transform"
                />
              </a>
            </div>

            {/* Math App Card */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-violet-950/50 border border-violet-500/40 rounded-3xl p-6 flex flex-col justify-between space-y-5 shadow-xl">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-violet-500/20 text-violet-300 border border-violet-400/30">
                    <Calculator size={13} />
                    数学・算数 / /sugaku
                  </span>
                  {userData?.sugakuStats && (
                    <span className="text-xs font-black text-violet-300 font-mono">
                      Lv.{userData.sugakuStats.level} ・{" "}
                      {userData.sugakuStats.masteredUnitsCount}/16単元定着
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-2xl font-black text-white">
                    Step Sugaku
                  </h3>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                    全16単元の無限生成ドリルに加え、文章題・立式だけ特訓道場、図形の合同・相似証明パズル、触って動かす関数グラフ実験室、苦手単元リベンジ＆60秒スピード道場まで完備！
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  <a
                    href="/sugaku/word-problems"
                    className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-fuchsia-500/20 hover:bg-fuchsia-500/35 text-fuchsia-200 border border-fuchsia-400/40 transition"
                  >
                    ✍️ 文章題・立式特訓
                  </a>
                  <a
                    href="/sugaku/proof"
                    className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-cyan-500/15 hover:bg-cyan-500/30 text-cyan-200 border border-cyan-400/30 transition"
                  >
                    📐 図形の証明パズル
                  </a>
                  <a
                    href="/sugaku/graph"
                    className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-violet-500/15 hover:bg-violet-500/30 text-violet-300 border border-violet-400/30 transition"
                  >
                    📈 関数グラフ道場
                  </a>
                  <a
                    href="/sugaku/speed"
                    className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-amber-500/15 hover:bg-amber-500/30 text-amber-300 border border-amber-400/30 transition"
                  >
                    ⚡ 60秒スピード道場
                  </a>
                </div>
              </div>

              <a
                href="/sugaku"
                className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-violet-500 to-cyan-400 hover:from-violet-400 hover:to-cyan-300 text-slate-950 font-black text-sm flex items-center justify-between shadow-lg transition group"
              >
                <span>Step Sugaku を開く</span>
                <ChevronRight
                  size={18}
                  className="group-hover:translate-x-1 transition-transform"
                />
              </a>
            </div>

            {/* Kokugo App Card */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-rose-950/45 border border-rose-500/40 rounded-3xl p-6 flex flex-col justify-between space-y-5 shadow-xl">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-400/30">
                    <ScrollText size={13} />
                    国語 / /kokugo
                  </span>
                  {userData?.kokugoStats && (
                    <span className="text-xs font-black text-rose-300 font-mono">
                      Lv.{userData.kokugoStats.level} ・{" "}
                      {userData.kokugoStats.completedCount}/312語定着
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-2xl font-black text-white">
                    Step Kokugo
                  </h3>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                    難読漢字・使い分け・慣用句・四字熟語・故事成語・古文単語312語に加え、現代文＆古文ミニ長文＋漢文返り点パズル、漢字パーツ＆手書き練習、文節タップ文法道場まで総収録！
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  <a
                    href="/kokugo/reading"
                    className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-indigo-500/20 hover:bg-indigo-500/35 text-indigo-200 border border-indigo-400/40 transition"
                  >
                    📜 ミニ長文・古文・漢文
                  </a>
                  <a
                    href="/kokugo/kanji-write"
                    className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500/30 text-rose-200 border border-rose-400/30 transition"
                  >
                    🖌️ 漢字パーツ＆手書き
                  </a>
                  <a
                    href="/kokugo/grammar"
                    className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/30 transition"
                  >
                    ✂️ 文節タップ文法
                  </a>
                  <a
                    href="/kokugo/study"
                    className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-amber-500/15 hover:bg-amber-500/30 text-amber-300 border border-amber-400/30 transition"
                  >
                    📖 語彙312語ラボ
                  </a>
                </div>
              </div>

              <a
                href="/kokugo"
                className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-rose-500 to-amber-400 hover:from-rose-400 hover:to-amber-300 text-slate-950 font-black text-sm flex items-center justify-between shadow-lg transition group"
              >
                <span>Step Kokugo を開く</span>
                <ChevronRight
                  size={18}
                  className="group-hover:translate-x-1 transition-transform"
                />
              </a>
            </div>

            {/* Rika App Card */}
            <div className="md:col-span-2 bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/50 border border-cyan-500/40 rounded-3xl p-6 flex flex-col justify-between space-y-5 shadow-xl">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                    <FlaskConical size={13} />
                    理科（生物・化学・物理・地学） / /rika
                  </span>
                  {userData?.rikaStats && (
                    <span className="text-xs font-black text-cyan-300 font-mono">
                      Lv.{userData.rikaStats.level} ・{" "}
                      {userData.rikaStats.completedCount}/24単元完了
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-2xl font-black text-white">
                    Step Rika
                  </h3>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                    生物・化学・物理・地学の全24単元（204問）を図解SVGで攻略！凸レンズ・回路・飽和水蒸気量・気体判別を触って試せる「バーチャル実験室」と、原子粒モデルで解く「化学反応式バランスパズル」も新搭載！
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  <a
                    href="/rika/lab"
                    className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-200 border border-emerald-400/40 transition"
                  >
                    🧪 バーチャル実験室（4種）
                  </a>
                  <a
                    href="/rika/puzzle"
                    className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-violet-500/20 hover:bg-violet-500/35 text-violet-200 border border-violet-400/40 transition"
                  >
                    ⚛️ 化学反応式パズル（16問）
                  </a>
                  <a
                    href="/rika/study"
                    className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-cyan-500/15 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-400/30 transition"
                  >
                    🔬 4分野図解ラボ（24単元）
                  </a>
                  <a
                    href="/rika/formula"
                    className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-amber-500/15 hover:bg-amber-500/30 text-amber-300 border border-amber-400/30 transition"
                  >
                    ⚗️ 化学式・理科計算道場
                  </a>
                </div>
              </div>

              <a
                href="/rika"
                className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-slate-950 font-black text-sm flex items-center justify-between shadow-lg transition group"
              >
                <span>Step Rika を開く</span>
                <ChevronRight
                  size={18}
                  className="group-hover:translate-x-1 transition-transform"
                />
              </a>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function GoogleIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}
