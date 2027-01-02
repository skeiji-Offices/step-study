"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Flame,
  ChevronLeft,
  CheckCircle2,
  XCircle,
  Sparkles,
  Trash2,
  ArrowUpRight,
  RotateCcw,
  Trophy,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { MOCK_SUBJECTS, MockSubjectId } from "@/lib/mockExamEngine";
import {
  incrementRevengeWrong,
  loadRevengeBox,
  markRevengeCleared,
  RevengeItem,
} from "@/lib/revengeBox";

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const SUBJECT_MAP = Object.fromEntries(
  MOCK_SUBJECTS.map((s) => [s.id, s])
) as Record<MockSubjectId, (typeof MOCK_SUBJECTS)[number]>;

type Phase = "list" | "quiz" | "done";

export default function RevengeBoxPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<RevengeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [subjectFilter, setSubjectFilter] = useState<"all" | MockSubjectId>("all");

  // Quiz state
  const [phase, setPhase] = useState<Phase>("list");
  const [queue, setQueue] = useState<RevengeItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [currentChoices, setCurrentChoices] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [sessionCleared, setSessionCleared] = useState(0);
  const [sessionMissed, setSessionMissed] = useState(0);

  useEffect(() => {
    setLoading(true);
    void loadRevengeBox(user?.uid).then((list) => {
      setItems(list);
      setLoading(false);
    });
  }, [user?.uid]);

  const countsBySubject = useMemo(() => {
    const counts: Record<MockSubjectId, number> = {
      english: 0,
      sugaku: 0,
      kokugo: 0,
      rika: 0,
      syakai: 0,
    };
    for (const item of items) {
      if (counts[item.subject] !== undefined) {
        counts[item.subject] += 1;
      }
    }
    return counts;
  }, [items]);

  const filteredItems = useMemo(() => {
    if (subjectFilter === "all") return items;
    return items.filter((i) => i.subject === subjectFilter);
  }, [items, subjectFilter]);

  const startQuiz = (sourceList: RevengeItem[], maxCount = 10) => {
    if (sourceList.length === 0) return;
    // Prioritize higher wrongCount first with slight randomness
    const sorted = [...sourceList].sort(
      (a, b) => b.wrongCount - a.wrongCount || Math.random() - 0.5
    );
    const picked = sorted.slice(0, maxCount);
    setQueue(picked);
    setCurrentIdx(0);
    setCurrentChoices(shuffleArray(picked[0].choices));
    setSelected(null);
    setSessionCleared(0);
    setSessionMissed(0);
    setPhase("quiz");
  };

  const handleSelect = async (choice: string) => {
    if (selected !== null) return;
    const current = queue[currentIdx];
    if (!current) return;
    setSelected(choice);

    const isCorrect = choice === current.answer;
    if (isCorrect) {
      setSessionCleared((c) => c + 1);
      const updated = await markRevengeCleared(current.id, user?.uid);
      setItems(updated);
    } else {
      setSessionMissed((m) => m + 1);
      const updated = await incrementRevengeWrong(current.id, user?.uid);
      setItems(updated);
    }
  };

  const handleNext = () => {
    const nextIdx = currentIdx + 1;
    if (nextIdx >= queue.length) {
      setPhase("done");
      return;
    }
    setCurrentIdx(nextIdx);
    setCurrentChoices(shuffleArray(queue[nextIdx].choices));
    setSelected(null);
  };

  const handleRemoveManual = async (id: string) => {
    const updated = await markRevengeCleared(id, user?.uid);
    setItems(updated);
  };

  const currentQuestion = queue[currentIdx];

  return (
    <main className="min-h-screen bg-[#0B1120] text-slate-100 pb-20">
      <div className="max-w-4xl mx-auto px-4 pt-6 space-y-6">
        {/* Header */}
        <header className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-full bg-slate-900 border border-slate-700 text-slate-200 hover:bg-slate-800 transition"
          >
            <ChevronLeft size={15} />
            教科ポータルへ戻る
          </Link>
          <div className="inline-flex items-center gap-1.5 text-xs font-black px-3.5 py-1.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-400/40">
            <Flame size={14} />
            全教科 苦手リベンジBOX
          </div>
        </header>

        {phase === "list" && (
          <>
            {/* Hero */}
            <motion.section
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gradient-to-br from-rose-950/70 via-slate-900 to-amber-950/40 border border-rose-500/40 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1.5 max-w-xl">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-rose-500/20 text-rose-200 border border-rose-400/30">
                    <Sparkles size={13} />
                    5教科＆統一模試のミスを自動ストック
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black text-white">
                    苦手問題リベンジBOX
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    各教科のクイズや5教科統一模試で間違えた問題が自動でここに集まります。リベンジテストで正解するとBOXから撃破完了！弱点だけを最速で潰せます。
                  </p>
                </div>

                <div className="bg-slate-950/80 border border-rose-500/40 rounded-2xl px-5 py-3 text-center min-w-[130px]">
                  <div className="text-[11px] font-bold text-slate-400">
                    現在のストック
                  </div>
                  <div className="text-3xl font-black font-mono text-rose-300 mt-0.5">
                    {items.length}
                    <span className="text-xs font-normal text-slate-400 ml-1">
                      問
                    </span>
                  </div>
                </div>
              </div>

              {/* Subject filter tabs */}
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSubjectFilter("all")}
                  className={`text-xs font-bold px-3.5 py-1.5 rounded-full border transition ${
                    subjectFilter === "all"
                      ? "bg-white text-slate-950 border-white"
                      : "bg-slate-900/80 text-slate-300 border-slate-700 hover:border-slate-500"
                  }`}
                >
                  全教科 ({items.length})
                </button>
                {MOCK_SUBJECTS.map((subj) => (
                  <button
                    key={subj.id}
                    type="button"
                    onClick={() => setSubjectFilter(subj.id)}
                    className={`text-xs font-bold px-3.5 py-1.5 rounded-full border transition ${
                      subjectFilter === subj.id
                        ? "bg-rose-500 text-white border-rose-400"
                        : "bg-slate-900/80 text-slate-300 border-slate-700 hover:border-slate-500"
                    }`}
                  >
                    {subj.nameJa} ({countsBySubject[subj.id]})
                  </button>
                ))}
              </div>

              {/* Launch Button */}
              {filteredItems.length > 0 && (
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => startQuiz(filteredItems, 10)}
                    className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-slate-950 font-black text-sm shadow-lg transition flex items-center gap-2 active:scale-95"
                  >
                    <Flame size={18} />
                    <span>
                      リベンジテストを開始（最大
                      {Math.min(10, filteredItems.length)}問）
                    </span>
                  </button>
                  {filteredItems.length > 10 && (
                    <button
                      type="button"
                      onClick={() => startQuiz(filteredItems, filteredItems.length)}
                      className="px-4 py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs border border-slate-700 transition"
                    >
                      全{filteredItems.length}問まとめて撃破する
                    </button>
                  )}
                </div>
              )}
            </motion.section>

            {/* List of stocked items */}
            {loading ? (
              <div className="text-center py-12 text-sm text-slate-400">
                読み込み中...
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-10 text-center space-y-4">
                <div className="w-14 h-14 mx-auto rounded-full bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
                  <Trophy size={28} />
                </div>
                <div className="space-y-1">
                  <h2 className="text-lg font-black text-white">
                    {items.length === 0
                      ? "現在、苦手ストックは0問です！"
                      : "この教科の苦手ストックは0問です！"}
                  </h2>
                  <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                    各教科の道場や「5教科 統一模試」で間違えた問題があると、ここに自動で追加されます。まずは模試や各教科のドリルに挑戦しよう！
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 pt-2">
                  <Link
                    href="/mock-test"
                    className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition"
                  >
                    5教科 統一模試に挑戦
                  </Link>
                  <Link
                    href="/"
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition"
                  >
                    教科を選んで学習する
                  </Link>
                </div>
              </div>
            ) : (
              <section className="space-y-3">
                <h2 className="text-sm font-black text-slate-300 px-1">
                  ストック中の苦手問題（{filteredItems.length}問）
                </h2>
                <div className="space-y-2.5">
                  {filteredItems.map((item) => {
                    const subj = SUBJECT_MAP[item.subject];
                    return (
                      <div
                        key={item.id}
                        className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="text-[11px] font-black px-2.5 py-0.5 rounded-full text-slate-950"
                              style={{ backgroundColor: subj?.color || "#94A3B8" }}
                            >
                              {subj?.nameJa || item.subject}
                            </span>
                            <span className="text-[11px] font-bold text-slate-400">
                              {item.tag}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">
                              ミス {item.wrongCount}回
                            </span>
                          </div>
                          <div className="text-sm font-bold text-white leading-snug">
                            {item.promptJa}
                          </div>
                          {item.context && (
                            <div className="text-xs text-slate-400 line-clamp-2">
                              {item.context}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => startQuiz([item], 1)}
                            className="text-xs font-bold px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 border border-rose-400/30 transition"
                          >
                            解く
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveManual(item.id)}
                            title="BOXから外す"
                            className="p-2 rounded-xl text-slate-500 hover:text-slate-200 hover:bg-slate-800 transition"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}

        {phase === "quiz" && currentQuestion && (
          <motion.section
            key={currentQuestion.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="text-xs font-black px-3 py-1 rounded-full text-slate-950"
                  style={{
                    backgroundColor:
                      SUBJECT_MAP[currentQuestion.subject]?.color || "#94A3B8",
                  }}
                >
                  {SUBJECT_MAP[currentQuestion.subject]?.nameJa}
                </span>
                <span className="text-xs font-bold text-slate-400">
                  {currentQuestion.tag}
                </span>
              </div>
              <div className="text-xs font-mono font-bold text-slate-300">
                {currentIdx + 1} / {queue.length}
              </div>
            </div>

            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all"
                style={{
                  width: `${((currentIdx + 1) / queue.length) * 100}%`,
                }}
              />
            </div>

            <div className="space-y-2">
              {currentQuestion.context && (
                <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                  {currentQuestion.context}
                </div>
              )}
              <h2 className="text-lg sm:text-xl font-black text-white leading-snug">
                {currentQuestion.promptJa}
              </h2>
            </div>

            {currentChoices.length >= 2 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentChoices.map((choice) => {
                  const isPicked = selected === choice;
                  const isCorrectChoice = choice === currentQuestion.answer;
                  let style =
                    "bg-slate-950/80 hover:bg-slate-800 border-slate-700 text-slate-100";
                  if (selected !== null) {
                    if (isCorrectChoice) {
                      style =
                        "bg-emerald-500/20 border-emerald-400 text-emerald-200";
                    } else if (isPicked) {
                      style = "bg-rose-500/20 border-rose-400 text-rose-200";
                    } else {
                      style =
                        "bg-slate-950/40 border-slate-800 text-slate-500 opacity-60";
                    }
                  }
                  return (
                    <button
                      key={choice}
                      type="button"
                      disabled={selected !== null}
                      onClick={() => handleSelect(choice)}
                      className={`p-4 rounded-2xl border-2 text-left font-bold text-sm transition flex items-center justify-between gap-2 ${style}`}
                    >
                      <span>{choice}</span>
                      {selected !== null && isCorrectChoice && (
                        <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                      )}
                      {selected !== null && isPicked && !isCorrectChoice && (
                        <XCircle size={18} className="text-rose-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              selected === null && (
                <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-5 space-y-3 text-center">
                  <div className="text-xs text-slate-400 font-bold">
                    頭の中で答えを思い出してから判定しよう！
                  </div>
                  <div className="text-base font-black text-amber-300">
                    正解：{currentQuestion.answer}
                  </div>
                  <div className="flex flex-wrap justify-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => handleSelect(currentQuestion.answer)}
                      className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition"
                    >
                      ✅ 思い出せた！（BOXから撃破）
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelect("__missed__")}
                      className="px-5 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 border border-rose-400/40 font-bold text-xs transition"
                    >
                      ❌ まだあやふや（BOXに残す）
                    </button>
                  </div>
                </div>
              )
            )}

            {selected !== null && (
              <div
                className={`rounded-2xl p-4 border space-y-2 ${
                  selected === currentQuestion.answer
                    ? "bg-emerald-950/50 border-emerald-500/40"
                    : "bg-rose-950/50 border-rose-500/40"
                }`}
              >
                <div className="font-black text-sm flex items-center gap-2">
                  {selected === currentQuestion.answer ? (
                    <span className="text-emerald-300">
                      ✅ リベンジ成功！苦手BOXから撃破しました！
                    </span>
                  ) : (
                    <span className="text-rose-300">
                      ❌ 惜しい！正解は「{currentQuestion.answer}」（BOXに残します）
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  {currentQuestion.explanationJa}
                </p>
                <div className="flex items-center justify-between pt-2">
                  {currentQuestion.sourceHref ? (
                    <a
                      href={currentQuestion.sourceHref}
                      className="text-xs font-bold text-sky-300 hover:text-sky-200 inline-flex items-center gap-1"
                    >
                      この教科をじっくり復習する
                      <ArrowUpRight size={13} />
                    </a>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-950 font-black text-xs transition"
                  >
                    {currentIdx + 1 >= queue.length ? "結果を見る" : "次の問題へ →"}
                  </button>
                </div>
              </div>
            )}
          </motion.section>
        )}

        {phase === "done" && (
          <motion.section
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/50 border border-emerald-500/40 rounded-3xl p-8 text-center space-y-5 shadow-2xl"
          >
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300">
              <Trophy size={32} />
            </div>
            <div className="space-y-1">
              <h2 className="text-2xl font-black text-white">
                リベンジセッション完了！
              </h2>
              <p className="text-sm text-slate-300">
                撃破（BOXクリア）：
                <span className="font-black text-emerald-300 text-lg mx-1">
                  {sessionCleared}問
                </span>
                ／ もう一度挑戦：
                <span className="font-black text-rose-300 text-lg mx-1">
                  {sessionMissed}問
                </span>
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={() => startQuiz(items, 10)}
                  className="px-5 py-3 rounded-2xl bg-gradient-to-r from-rose-500 to-amber-500 text-slate-950 font-black text-sm inline-flex items-center gap-1.5"
                >
                  <RotateCcw size={16} />
                  残り{items.length}問に再挑戦
                </button>
              )}
              <button
                type="button"
                onClick={() => setPhase("list")}
                className="px-5 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-sm"
              >
                BOX一覧へ戻る
              </button>
            </div>
          </motion.section>
        )}
      </div>
    </main>
  );
}
