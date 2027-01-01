"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Award,
  Clock,
  Flag,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Sparkles,
  FileCheck2,
  TrendingUp,
  ArrowUpRight,
  AlertCircle,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import {
  evaluateMockExam,
  generateMockExam,
  loadMockHistory,
  MOCK_FORMAT_OPTIONS,
  MOCK_GRADE_OPTIONS,
  MOCK_SUBJECTS,
  MockExamRecord,
  MockFormatId,
  MockGradeLevel,
  MockQuestion,
  MockSubjectId,
  saveMockRecord,
} from "@/lib/mockExamEngine";
import FiveSubjectRadar from "@/components/FiveSubjectRadar";

type Phase = "lobby" | "exam" | "report";

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function MockTestPage() {
  const { user, userData } = useAuth();

  const [phase, setPhase] = useState<Phase>("lobby");
  const [gradeLevel, setGradeLevel] = useState<MockGradeLevel>("all");
  const [formatId, setFormatId] = useState<MockFormatId>("mini300");

  // Exam state
  const [questions, setQuestions] = useState<MockQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [activeSubject, setActiveSubject] = useState<MockSubjectId>("english");
  const [subjectQuestionIdx, setSubjectQuestionIdx] = useState<number>(0);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [confirmFinish, setConfirmFinish] = useState(false);

  // Report & history
  const [latestResult, setLatestResult] = useState<MockExamRecord | null>(null);
  const [history, setHistory] = useState<MockExamRecord[]>([]);
  const [reviewOnlyWrong, setReviewOnlyWrong] = useState(true);
  const [reviewSubjectFilter, setReviewSubjectFilter] = useState<
    "all" | MockSubjectId
  >("all");

  useEffect(() => {
    void loadMockHistory(user?.uid).then(setHistory);
  }, [user?.uid]);

  useEffect(() => {
    if (phase !== "exam") return;
    const t = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  const questionsBySubject = useMemo(() => {
    const map: Record<MockSubjectId, MockQuestion[]> = {
      english: [],
      sugaku: [],
      kokugo: [],
      rika: [],
      syakai: [],
    };
    for (const q of questions) map[q.subject].push(q);
    return map;
  }, [questions]);

  const startExam = () => {
    const generated = generateMockExam(gradeLevel, formatId);
    setQuestions(generated);
    setAnswers({});
    setFlagged({});
    setActiveSubject("english");
    setSubjectQuestionIdx(0);
    setElapsedSec(0);
    setConfirmFinish(false);
    setLatestResult(null);
    setPhase("exam");
  };

  const finishExam = async () => {
    const record = evaluateMockExam(
      questions,
      answers,
      gradeLevel,
      formatId,
      elapsedSec
    );
    setLatestResult(record);
    setConfirmFinish(false);
    setReviewOnlyWrong(true);
    setReviewSubjectFilter("all");
    setPhase("report");
    const updated = await saveMockRecord(record, user?.uid);
    setHistory(updated);
  };

  const answeredCount = Object.keys(answers).length;
  const bestScore = history.length
    ? Math.max(...history.map((h) => h.totalScore))
    : null;

  // =========================================================================
  // PHASE 1: LOBBY
  // =========================================================================
  if (phase === "lobby") {
    return (
      <main className="min-h-screen bg-[#0B1120] text-slate-100 p-4 pb-20">
        <div className="max-w-3xl mx-auto space-y-6">
          <header className="flex items-center justify-between gap-2">
            <a
              href="/"
              className="bg-slate-900 hover:bg-slate-800 text-slate-200 px-4 py-2 rounded-full border border-slate-700 text-xs font-bold transition"
            >
              ← 教科ポータルへ戻る
            </a>
            {userData?.handleName && (
              <span className="text-xs font-bold text-indigo-300">
                受験者：{userData.handleName}
              </span>
            )}
          </header>

          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-br from-indigo-950/80 via-slate-900 to-amber-950/30 border border-indigo-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-4"
          >
            <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30">
              <Award size={14} />
              英語・数学・国語・理科・社会（各60点 × 5教科）
            </span>
            <h1 className="text-2xl sm:text-4xl font-black text-white">
              5教科 300点満点 実力模試
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              5教科をまとめて受験し、<strong>300点満点の合計スコア・5教科レーダーチャート・判定ランク・推定偏差値</strong>をその場で診断！毎回ランダムに問題が作られるので何度でも実力試しができます。
            </p>

            {bestScore !== null && (
              <div className="inline-flex items-center gap-2 bg-slate-950/80 border border-amber-400/40 rounded-2xl px-4 py-2 text-xs">
                <TrendingUp size={15} className="text-amber-400" />
                <span className="text-slate-300">あなたの自己ベスト：</span>
                <strong className="text-lg font-black text-amber-300 font-mono">
                  {bestScore} / 300点
                </strong>
                <span className="text-slate-400">（受験 {history.length}回）</span>
              </div>
            )}
          </motion.section>

          {/* Config Card */}
          <section className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6 shadow-xl">
            <div className="space-y-2.5">
              <h2 className="text-sm font-black text-white">
                1. 出題レベルを選ぼう
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {MOCK_GRADE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGradeLevel(opt.id)}
                    className={`text-left p-3.5 rounded-2xl border-2 transition ${
                      gradeLevel === opt.id
                        ? "bg-indigo-500/20 border-indigo-400 text-white"
                        : "bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600"
                    }`}
                  >
                    <div className="font-black text-sm">{opt.label}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {opt.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <h2 className="text-sm font-black text-white">
                2. 模試コースを選ぼう（どちらも300点満点）
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {MOCK_FORMAT_OPTIONS.map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setFormatId(fmt.id)}
                    className={`text-left p-4 rounded-2xl border-2 transition ${
                      formatId === fmt.id
                        ? "bg-amber-500/20 border-amber-400 text-white"
                        : "bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600"
                    }`}
                  >
                    <div className="font-black text-sm flex items-center justify-between">
                      <span>{fmt.titleJa}</span>
                      <span className="text-[11px] font-mono text-amber-300">
                        約{fmt.guideMinutes}分
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      {fmt.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={startExam}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 font-black text-base shadow-xl flex items-center justify-center gap-2 transition hover:scale-[1.01] active:scale-95"
            >
              <Sparkles size={18} />
              5教科 300点満点 模試をスタート！
            </button>
          </section>

          {/* Past Records */}
          {history.length > 0 && (
            <section className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-3">
              <h2 className="text-sm font-black text-slate-200 flex items-center gap-2">
                <FileCheck2 size={16} className="text-indigo-400" />
                過去の模試成績（直近5回）
              </h2>
              <div className="space-y-2">
                {history.slice(0, 5).map((rec) => {
                  const dt = new Date(rec.dateIso).toLocaleDateString("ja-JP", {
                    month: "numeric",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  });
                  const gLabel =
                    MOCK_GRADE_OPTIONS.find((g) => g.id === rec.gradeLevel)
                      ?.label ?? rec.gradeLevel;
                  return (
                    <div
                      key={rec.id}
                      className="bg-slate-950/70 border border-slate-800 rounded-2xl px-4 py-3 flex items-center justify-between flex-wrap gap-2"
                    >
                      <div>
                        <div className="text-xs font-bold text-white">
                          {gLabel}（{rec.formatId === "full300" ? "60問" : "30問"}）
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {dt} ・ 所要 {formatTime(rec.elapsedSeconds)} ・ 推定偏差値{" "}
                          {rec.deviationScore}
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                          判定 {rec.rank}
                        </span>
                        <span className="font-mono font-black text-lg text-amber-300">
                          {rec.totalScore}
                          <span className="text-xs text-slate-400 font-normal">
                            /300
                          </span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </main>
    );
  }

  // =========================================================================
  // PHASE 2: EXAM ROOM
  // =========================================================================
  if (phase === "exam") {
    const subjQuestions = questionsBySubject[activeSubject];
    const current = subjQuestions[subjectQuestionIdx];
    const subjMeta = MOCK_SUBJECTS.find((s) => s.id === activeSubject)!;

    const goNext = () => {
      if (subjectQuestionIdx + 1 < subjQuestions.length) {
        setSubjectQuestionIdx((i) => i + 1);
      } else {
        const sIdx = MOCK_SUBJECTS.findIndex((s) => s.id === activeSubject);
        if (sIdx + 1 < MOCK_SUBJECTS.length) {
          setActiveSubject(MOCK_SUBJECTS[sIdx + 1].id);
          setSubjectQuestionIdx(0);
        } else {
          setConfirmFinish(true);
        }
      }
    };

    const goPrev = () => {
      if (subjectQuestionIdx > 0) {
        setSubjectQuestionIdx((i) => i - 1);
      } else {
        const sIdx = MOCK_SUBJECTS.findIndex((s) => s.id === activeSubject);
        if (sIdx > 0) {
          const prevSubj = MOCK_SUBJECTS[sIdx - 1].id;
          setActiveSubject(prevSubj);
          setSubjectQuestionIdx(
            Math.max(0, questionsBySubject[prevSubj].length - 1)
          );
        }
      }
    };

    return (
      <main className="min-h-screen bg-[#0B1120] text-slate-100 p-4 pb-24">
        <div className="max-w-3xl mx-auto space-y-4">
          {/* Exam Header */}
          <header className="flex items-center justify-between gap-2 flex-wrap bg-slate-900 border border-slate-800 rounded-2xl px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono font-black text-cyan-300 flex items-center gap-1">
                <Clock size={14} /> {formatTime(elapsedSec)}
              </span>
              <span className="text-xs font-bold text-slate-300">
                回答済{" "}
                <strong className="text-white font-mono">
                  {answeredCount} / {questions.length}
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPhase("lobby")}
                className="text-xs font-bold px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400"
              >
                中断
              </button>
              <button
                type="button"
                onClick={() => setConfirmFinish(true)}
                className="text-xs font-black px-4 py-1.5 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 transition"
              >
                採点して提出
              </button>
            </div>
          </header>

          {/* 5 Subject Tabs */}
          <div className="grid grid-cols-5 gap-1.5">
            {MOCK_SUBJECTS.map((s) => {
              const list = questionsBySubject[s.id];
              const done = list.filter((q) => !!answers[q.id]).length;
              const isAct = activeSubject === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setActiveSubject(s.id);
                    setSubjectQuestionIdx(0);
                  }}
                  className={`py-2 px-1 rounded-xl border text-center transition ${
                    isAct
                      ? "bg-slate-800 border-indigo-400 text-white shadow"
                      : "bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <div className="text-xs font-black">{s.nameJa}</div>
                  <div className="text-[10px] font-mono mt-0.5 text-slate-400">
                    {done}/{list.length}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Question Dots for Active Subject */}
          <div className="flex flex-wrap gap-1.5 justify-center">
            {subjQuestions.map((q, i) => {
              const isAnswered = !!answers[q.id];
              const isFlagged = !!flagged[q.id];
              const isCur = i === subjectQuestionIdx;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setSubjectQuestionIdx(i)}
                  className={`w-8 h-8 rounded-lg font-mono text-xs font-bold border relative transition ${
                    isCur
                      ? "bg-indigo-600 border-indigo-300 text-white scale-105"
                      : isAnswered
                      ? "bg-emerald-950/60 border-emerald-500/60 text-emerald-200"
                      : "bg-slate-900 border-slate-700 text-slate-400"
                  }`}
                >
                  {i + 1}
                  {isFlagged && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Question Card */}
          {current && (
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-5"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span
                    className="text-xs font-black px-3 py-1 rounded-full text-slate-950"
                    style={{ backgroundColor: subjMeta.color }}
                  >
                    {subjMeta.nameJa} 第{subjectQuestionIdx + 1}問（配点{" "}
                    {current.points}点）
                  </span>
                  <span className="text-[11px] font-bold text-slate-400">
                    {current.tag}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setFlagged((f) => ({ ...f, [current.id]: !f[current.id] }))
                  }
                  className={`text-xs font-bold px-3 py-1 rounded-full border flex items-center gap-1 transition ${
                    flagged[current.id]
                      ? "bg-amber-500/20 border-amber-400 text-amber-300"
                      : "bg-slate-800 border-slate-700 text-slate-400 hover:text-white"
                  }`}
                >
                  <Flag size={12} />
                  {flagged[current.id] ? "見直し中" : "見直しチェック"}
                </button>
              </div>

              <h2 className="text-base sm:text-lg font-black text-white leading-relaxed">
                {current.promptJa}
              </h2>

              {current.context && (
                <div className="bg-slate-950 border border-slate-700 rounded-2xl p-4 text-sm sm:text-base text-slate-100 whitespace-pre-line font-medium leading-relaxed">
                  {current.context}
                </div>
              )}

              <div className="grid grid-cols-1 gap-2.5">
                {current.choices.map((ch, idx) => {
                  const chosen = answers[current.id] === ch;
                  return (
                    <button
                      key={ch}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [current.id]: ch }))
                      }
                      className={`text-left px-4 py-3.5 rounded-2xl border-2 font-bold text-sm sm:text-base flex items-center gap-3 transition ${
                        chosen
                          ? "bg-indigo-600/30 border-indigo-400 text-white"
                          : "bg-slate-950/70 border-slate-700 text-slate-200 hover:border-slate-500"
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full text-xs font-black flex items-center justify-center shrink-0 ${
                          chosen
                            ? "bg-indigo-400 text-slate-950"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {["ア", "イ", "ウ", "エ"][idx] ?? idx + 1}
                      </span>
                      <span>{ch}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={goPrev}
                  className="px-4 py-2.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1"
                >
                  <ChevronLeft size={15} />
                  前の問題
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  className="btn-primary py-2.5 px-6 text-xs flex items-center gap-1"
                >
                  <span>次の問題</span>
                  <ChevronRight size={15} />
                </button>
              </div>
            </motion.div>
          )}
        </div>

        {/* Confirm Submit Modal */}
        {confirmFinish && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-6 space-y-4 shadow-2xl">
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <FileCheck2 className="text-amber-400" />
                解答を提出して採点しますか？
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                現在の回答数：
                <strong className="text-white font-mono">
                  {answeredCount} / {questions.length} 問
                </strong>
                {answeredCount < questions.length && (
                  <span className="block mt-1.5 text-amber-300 font-bold flex items-center gap-1">
                    <AlertCircle size={13} />
                    未回答の問題が {questions.length - answeredCount} 問あります（未回答は0点になります）。
                  </span>
                )}
              </p>
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmFinish(false)}
                  className="flex-1 py-3 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
                >
                  見直しに戻る
                </button>
                <button
                  type="button"
                  onClick={finishExam}
                  className="flex-1 py-3 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black"
                >
                  採点する！
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    );
  }

  // =========================================================================
  // PHASE 3: SCORE REPORT
  // =========================================================================
  if (!latestResult) return null;

  const weakestSubj = [...MOCK_SUBJECTS].sort(
    (a, b) =>
      (latestResult.subjectScores[a.id] ?? 0) -
      (latestResult.subjectScores[b.id] ?? 0)
  )[0];
  const prevRecord = history.find((h) => h.id !== latestResult.id);
  const diffFromPrev = prevRecord
    ? latestResult.totalScore - prevRecord.totalScore
    : null;

  const reviewQuestions = questions.filter((q) => {
    if (reviewSubjectFilter !== "all" && q.subject !== reviewSubjectFilter) {
      return false;
    }
    if (reviewOnlyWrong && answers[q.id] === q.answer) return false;
    return true;
  });

  return (
    <main className="min-h-screen bg-[#0B1120] text-slate-100 p-4 pb-24">
      <div className="max-w-3xl mx-auto space-y-6">
        <header className="flex items-center justify-between gap-2">
          <a
            href="/"
            className="bg-slate-900 hover:bg-slate-800 text-slate-200 px-4 py-2 rounded-full border border-slate-700 text-xs font-bold"
          >
            ← 教科ポータルへ
          </a>
          <button
            type="button"
            onClick={() => setPhase("lobby")}
            className="text-xs font-bold px-4 py-2 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5"
          >
            <RotateCcw size={13} />
            別の模試を受ける
          </button>
        </header>

        {/* Official-Style Score Card */}
        <motion.section
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-gradient-to-br from-slate-900 via-indigo-950/60 to-slate-900 border border-indigo-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6"
        >
          <div className="flex items-center justify-between flex-wrap gap-3 border-b border-slate-800 pb-4">
            <div>
              <div className="text-xs font-bold text-indigo-300">
                STEP STUDY 5教科 実力模試 成績表
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-white mt-0.5">
                {userData?.handleName || "受験者"} さんの診断結果
              </h1>
            </div>
            <span className="text-xs font-mono text-slate-400">
              所要時間 {formatTime(latestResult.elapsedSeconds)}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <div className="space-y-4 text-center md:text-left">
              <div>
                <div className="text-xs font-bold text-slate-400">
                  5教科 総合得点
                </div>
                <div className="flex items-baseline justify-center md:justify-start gap-2 mt-1">
                  <span className="text-5xl sm:text-6xl font-black text-amber-300 font-mono">
                    {latestResult.totalScore}
                  </span>
                  <span className="text-lg font-bold text-slate-400">
                    / 300 点
                  </span>
                </div>
                {diffFromPrev !== null && (
                  <div
                    className={`text-xs font-black mt-1 ${
                      diffFromPrev >= 0 ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    前回比：{diffFromPrev >= 0 ? `+${diffFromPrev}` : diffFromPrev}
                    点
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3.5 text-center">
                  <div className="text-[11px] text-slate-400 font-bold">
                    総合ランク
                  </div>
                  <div className="text-3xl font-black text-indigo-300 mt-0.5">
                    {latestResult.rank}
                  </div>
                </div>
                <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3.5 text-center">
                  <div className="text-[11px] text-slate-400 font-bold">
                    推定偏差値
                  </div>
                  <div className="text-3xl font-black text-cyan-300 font-mono mt-0.5">
                    {latestResult.deviationScore}
                  </div>
                </div>
              </div>

              {/* Per-subject bars */}
              <div className="space-y-2 pt-1">
                {MOCK_SUBJECTS.map((s) => {
                  const sc = latestResult.subjectScores[s.id] ?? 0;
                  return (
                    <div key={s.id} className="space-y-1">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-slate-200">{s.nameJa}</span>
                        <span className="font-mono text-white">{sc} / 60点</span>
                      </div>
                      <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${(sc / 60) * 100}%`,
                            backgroundColor: s.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 5-subject Radar Chart */}
            <div className="bg-slate-950/60 border border-slate-800 rounded-3xl p-4">
              <div className="text-center text-xs font-bold text-slate-400 mb-1">
                5教科バランス・レーダーチャート
              </div>
              <FiveSubjectRadar subjectScores={latestResult.subjectScores} />
            </div>
          </div>

          {/* Weakest Subject Quick Action */}
          <div className="bg-slate-950/80 border border-amber-500/40 rounded-2xl p-4 flex items-center justify-between flex-wrap gap-3">
            <div>
              <div className="text-xs font-bold text-amber-300">
                一番伸びしろが大きい教科：{weakestSubj.nameJa}（
                {latestResult.subjectScores[weakestSubj.id]}/60点）
              </div>
              <div className="text-xs text-slate-300 mt-0.5">
                苦手単元をピンポイントで復習すれば、次回の模試で一気に点数が伸びます！
              </div>
            </div>
            <a
              href={weakestSubj.practiceHref}
              className="px-4 py-2.5 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1 transition"
            >
              <span>{weakestSubj.nameJa}を今すぐ特訓</span>
              <ArrowUpRight size={14} />
            </a>
          </div>
        </motion.section>

        {/* Detailed Question-by-Question Review */}
        <section className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h2 className="text-base font-black text-white">解答・解説レビュー</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setReviewOnlyWrong(true)}
                className={`text-xs font-bold px-3 py-1.5 rounded-full border ${
                  reviewOnlyWrong
                    ? "bg-rose-500/20 border-rose-400 text-rose-200"
                    : "bg-slate-800 border-slate-700 text-slate-400"
                }`}
              >
                間違えた問題のみ
              </button>
              <button
                type="button"
                onClick={() => setReviewOnlyWrong(false)}
                className={`text-xs font-bold px-3 py-1.5 rounded-full border ${
                  !reviewOnlyWrong
                    ? "bg-indigo-500/20 border-indigo-400 text-indigo-200"
                    : "bg-slate-800 border-slate-700 text-slate-400"
                }`}
              >
                全問題
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setReviewSubjectFilter("all")}
              className={`px-3 py-1 rounded-full text-xs font-bold border ${
                reviewSubjectFilter === "all"
                  ? "bg-white text-slate-950 border-white"
                  : "bg-slate-800 text-slate-300 border-slate-700"
              }`}
            >
              すべて
            </button>
            {MOCK_SUBJECTS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setReviewSubjectFilter(s.id)}
                className={`px-3 py-1 rounded-full text-xs font-bold border ${
                  reviewSubjectFilter === s.id
                    ? "bg-indigo-500/30 text-white border-indigo-400"
                    : "bg-slate-800 text-slate-400 border-slate-700"
                }`}
              >
                {s.nameJa}
              </button>
            ))}
          </div>

          {reviewQuestions.length === 0 ? (
            <div className="text-center py-8 text-sm font-bold text-emerald-400">
              🎉 間違いなし！パーフェクトです！
            </div>
          ) : (
            <div className="space-y-3">
              {reviewQuestions.map((q) => {
                const userAns = answers[q.id];
                const isOk = userAns === q.answer;
                const sm = MOCK_SUBJECTS.find((s) => s.id === q.subject)!;
                return (
                  <div
                    key={q.id}
                    className={`rounded-2xl p-4 border space-y-2 ${
                      isOk
                        ? "bg-emerald-950/20 border-emerald-500/30"
                        : "bg-rose-950/25 border-rose-500/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-300">
                        【{sm.nameJa}】{q.tag}
                      </span>
                      {isOk ? (
                        <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 size={14} /> 正解 (+{q.points}点)
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-rose-400 flex items-center gap-1">
                          <XCircle size={14} /> 不正解
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-bold text-white">
                      {q.promptJa}
                    </div>
                    {q.context && (
                      <div className="text-xs text-slate-300 bg-slate-950/70 rounded-xl px-3 py-2 whitespace-pre-line">
                        {q.context}
                      </div>
                    )}
                    <div className="text-xs flex flex-wrap gap-4 pt-0.5">
                      <span className="text-slate-400">
                        あなたの解答：
                        <strong
                          className={
                            isOk ? "text-emerald-300" : "text-rose-300"
                          }
                        >
                          {userAns ?? "未回答"}
                        </strong>
                      </span>
                      <span className="text-slate-400">
                        正解：
                        <strong className="text-emerald-300">{q.answer}</strong>
                      </span>
                    </div>
                    <div className="text-xs text-amber-200/90 bg-slate-950/60 rounded-xl px-3 py-2 border border-slate-800">
                      解説：{q.explanationJa}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
