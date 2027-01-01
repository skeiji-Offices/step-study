import rawBank from "@/data/mockExamBank.json";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { generateMockMathQuestion } from "./mockMathGen";
import {
  createSeededRng,
  getCurrentWeekInfo,
  normalizeRoomCode,
} from "./seededRng";

export type MockSubjectId = "english" | "sugaku" | "kokugo" | "rika" | "syakai";
export type MockGradeLevel = "all" | "elem" | "jh1" | "jh2" | "jh3";
export type MockFormatId = "mini300" | "full300";
export type MockExamMode = "unified_weekly" | "friend_code" | "random";

export interface MockQuestion {
  id: string;
  subject: MockSubjectId;
  grade: "elem" | "jh1" | "jh2" | "jh3";
  tag: string;
  promptJa: string;
  context: string;
  choices: string[];
  answer: string;
  explanationJa: string;
  points: number;
}

export interface MockSubjectMeta {
  id: MockSubjectId;
  nameJa: string;
  shortJa: string;
  color: string;
  href: string;
  practiceHref: string;
}

export const MOCK_SUBJECTS: MockSubjectMeta[] = [
  {
    id: "english",
    nameJa: "英語",
    shortJa: "英語",
    color: "#F97316",
    href: "/english",
    practiceHref: "/english/scene-study",
  },
  {
    id: "sugaku",
    nameJa: "数学",
    shortJa: "数学",
    color: "#8B5CF6",
    href: "/sugaku",
    practiceHref: "/sugaku/drill",
  },
  {
    id: "kokugo",
    nameJa: "国語",
    shortJa: "国語",
    color: "#F43F5E",
    href: "/kokugo",
    practiceHref: "/kokugo/study",
  },
  {
    id: "rika",
    nameJa: "理科",
    shortJa: "理科",
    color: "#06B6D4",
    href: "/rika",
    practiceHref: "/rika/study",
  },
  {
    id: "syakai",
    nameJa: "社会",
    shortJa: "社会",
    color: "#10B981",
    href: "/syakai",
    practiceHref: "/syakai/study",
  },
];

export const MOCK_GRADE_OPTIONS: Array<{
  id: MockGradeLevel;
  label: string;
  desc: string;
}> = [
  { id: "all", label: "全範囲（総合実力テスト）", desc: "小学生〜中3までバランス出題" },
  { id: "elem", label: "小学生レベル", desc: "算数・基礎英語・身近な国理社" },
  { id: "jh1", label: "中学1年レベル", desc: "小〜中1の範囲を中心に出題" },
  { id: "jh2", label: "中学2年レベル", desc: "中1〜中2の範囲を中心に出題" },
  { id: "jh3", label: "中学3年・高校入試対策", desc: "中2〜中3の応用範囲を中心に出題" },
];

export const MOCK_FORMAT_OPTIONS: Array<{
  id: MockFormatId;
  titleJa: string;
  perSubject: number;
  pointsPerQ: number;
  totalQuestions: number;
  guideMinutes: number;
  desc: string;
}> = [
  {
    id: "mini300",
    titleJa: "実力ミニ模試（300点満点）",
    perSubject: 6,
    pointsPerQ: 10,
    totalQuestions: 30,
    guideMinutes: 10,
    desc: "各教科 6問×10点 ＝ 60点 × 5教科（全30問・目安10分）",
  },
  {
    id: "full300",
    titleJa: "本格5教科模試（300点満点）",
    perSubject: 12,
    pointsPerQ: 5,
    totalQuestions: 60,
    guideMinutes: 20,
    desc: "各教科 12問×5点 ＝ 60点 × 5教科（全60問・目安20分）",
  },
];

interface RawBankItem {
  id: string;
  subject: Exclude<MockSubjectId, "sugaku">;
  grade: "elem" | "jh1" | "jh2" | "jh3";
  tag: string;
  promptJa: string;
  context: string;
  answer: string;
  distractors: [string, string, string];
  explanationJa: string;
}

const BANK = rawBank as Record<Exclude<MockSubjectId, "sugaku">, RawBankItem[]>;

function shuffleWith<T>(arr: T[], rng: () => number): T[] {
  const c = [...arr];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

function allowedGradesFor(
  level: MockGradeLevel
): Array<"elem" | "jh1" | "jh2" | "jh3"> {
  if (level === "elem") return ["elem"];
  if (level === "jh1") return ["elem", "jh1"];
  if (level === "jh2") return ["jh1", "jh2"];
  if (level === "jh3") return ["jh2", "jh3"];
  return ["elem", "jh1", "jh2", "jh3"];
}

export function buildLeaderboardBoardId(
  mode: MockExamMode,
  gradeLevel: MockGradeLevel,
  formatId: MockFormatId,
  rawRoomCode?: string
): string | null {
  if (mode === "unified_weekly") {
    const { weekKey } = getCurrentWeekInfo();
    return `weekly_${weekKey}_${gradeLevel}_${formatId}`;
  }
  if (mode === "friend_code") {
    const code = normalizeRoomCode(rawRoomCode || "");
    if (!code) return null;
    return `room_${code}_${gradeLevel}_${formatId}`;
  }
  return null;
}

export function generateMockExam(
  gradeLevel: MockGradeLevel,
  formatId: MockFormatId,
  seedKey?: string | null
): MockQuestion[] {
  const fmt =
    MOCK_FORMAT_OPTIONS.find((f) => f.id === formatId) ?? MOCK_FORMAT_OPTIONS[0];
  const grades = allowedGradesFor(gradeLevel);
  const rng = seedKey ? createSeededRng(`step-study-v1:${seedKey}`) : Math.random;
  const questions: MockQuestion[] = [];

  for (const subj of MOCK_SUBJECTS) {
    if (subj.id === "sugaku") {
      for (let i = 0; i < fmt.perSubject; i++) {
        const g = grades[i % grades.length];
        const m = generateMockMathQuestion(g, i, rng);
        questions.push({
          id: m.id,
          subject: "sugaku",
          grade: m.grade,
          tag: m.tag,
          promptJa: m.promptJa,
          context: m.context,
          choices: shuffleWith([m.answer, ...m.distractors], rng),
          answer: m.answer,
          explanationJa: m.explanationJa,
          points: fmt.pointsPerQ,
        });
      }
      continue;
    }

    const allPool = BANK[subj.id];
    const preferred = allPool.filter((q) => grades.includes(q.grade));
    const source = preferred.length >= fmt.perSubject ? preferred : allPool;
    const picked = shuffleWith(source, rng).slice(0, fmt.perSubject);
    for (const item of picked) {
      questions.push({
        id: item.id,
        subject: subj.id,
        grade: item.grade,
        tag: item.tag,
        promptJa: item.promptJa,
        context: item.context,
        choices: shuffleWith([item.answer, ...item.distractors], rng),
        answer: item.answer,
        explanationJa: item.explanationJa,
        points: fmt.pointsPerQ,
      });
    }
  }

  return questions;
}

export interface MockExamRecord {
  id: string;
  dateIso: string;
  mode: MockExamMode;
  boardId?: string | null;
  roomCode?: string;
  gradeLevel: MockGradeLevel;
  formatId: MockFormatId;
  totalScore: number; // out of 300
  maxScore: number; // 300
  subjectScores: Record<MockSubjectId, number>; // each out of 60
  rank: "S" | "A" | "B" | "C" | "D";
  deviationScore: number;
  elapsedSeconds: number;
}

export interface LeaderboardEntry {
  uid: string;
  handleName: string;
  avatarEmoji: string;
  totalScore: number;
  subjectScores: Record<MockSubjectId, number>;
  rank: "S" | "A" | "B" | "C" | "D";
  deviationScore: number;
  elapsedSeconds: number;
  attempts: number;
}

export function evaluateMockExam(
  questions: MockQuestion[],
  answers: Record<string, string>,
  opts: {
    mode: MockExamMode;
    boardId: string | null;
    roomCode?: string;
    gradeLevel: MockGradeLevel;
    formatId: MockFormatId;
    elapsedSeconds: number;
  }
): MockExamRecord {
  const subjectScores: Record<MockSubjectId, number> = {
    english: 0,
    sugaku: 0,
    kokugo: 0,
    rika: 0,
    syakai: 0,
  };

  let totalScore = 0;
  for (const q of questions) {
    if (answers[q.id] === q.answer) {
      subjectScores[q.subject] += q.points;
      totalScore += q.points;
    }
  }

  const rank: MockExamRecord["rank"] =
    totalScore >= 270
      ? "S"
      : totalScore >= 225
      ? "A"
      : totalScore >= 180
      ? "B"
      : totalScore >= 120
      ? "C"
      : "D";

  const deviationScore = Math.max(
    30,
    Math.min(75, Math.round(50 + ((totalScore - 175) / 52) * 10))
  );

  return {
    id: `mock_${Date.now()}`,
    dateIso: new Date().toISOString(),
    mode: opts.mode,
    boardId: opts.boardId,
    roomCode: opts.roomCode,
    gradeLevel: opts.gradeLevel,
    formatId: opts.formatId,
    totalScore,
    maxScore: 300,
    subjectScores,
    rank,
    deviationScore,
    elapsedSeconds: opts.elapsedSeconds,
  };
}

const LOCAL_HISTORY_KEY = "step_study_mock_history_v1";

export function loadLocalMockHistory(): MockExamRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MockExamRecord[]) : [];
  } catch {
    return [];
  }
}

export async function loadMockHistory(
  uid?: string | null
): Promise<MockExamRecord[]> {
  const local = loadLocalMockHistory();
  if (!uid) return local;
  try {
    const ref = doc(db, "users", uid, "mock_tests", "history");
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      const cloud = Array.isArray(data.records)
        ? (data.records as MockExamRecord[])
        : [];
      const map = new Map<string, MockExamRecord>();
      for (const r of [...cloud, ...local]) map.set(r.id, r);
      const merged = Array.from(map.values())
        .sort((a, b) => b.dateIso.localeCompare(a.dateIso))
        .slice(0, 30);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(merged));
      }
      return merged;
    }
    return local;
  } catch {
    return local;
  }
}

export async function saveMockRecord(
  record: MockExamRecord,
  uid?: string | null
): Promise<MockExamRecord[]> {
  const prev = loadLocalMockHistory();
  const next = [record, ...prev.filter((r) => r.id !== record.id)].slice(0, 30);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota
    }
  }
  if (uid) {
    try {
      const ref = doc(db, "users", uid, "mock_tests", "history");
      await setDoc(
        ref,
        {
          records: next,
          bestScore: Math.max(...next.map((r) => r.totalScore)),
          latestScore: record.totalScore,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (e) {
      console.error("Failed to save mock test history:", e);
    }
  }
  return next;
}

export async function submitLeaderboardEntry(
  boardId: string,
  uid: string,
  handleName: string,
  avatarEmoji: string,
  record: MockExamRecord
): Promise<{ saved: boolean; error?: string }> {
  try {
    const safeName = (handleName || "プレイヤー")
      .replace(/[\x00-\x1F\x7F]/g, "")
      .trim()
      .slice(0, 16) || "プレイヤー";
    const safeEmoji = (avatarEmoji || "🎓").trim().slice(0, 4);

    const entryRef = doc(db, "mock_leaderboards", boardId, "entries", uid);
    const existingSnap = await getDoc(entryRef);
    const existing = existingSnap.exists()
      ? (existingSnap.data() as Partial<LeaderboardEntry>)
      : null;

    const attempts = (existing?.attempts ?? 0) + 1;
    const shouldReplaceScore =
      !existing ||
      record.totalScore > (existing.totalScore ?? -1) ||
      (record.totalScore === existing.totalScore &&
        record.elapsedSeconds < (existing.elapsedSeconds ?? Infinity));

    const clampedElapsed = Math.max(
      0,
      Math.min(86400, Math.round(record.elapsedSeconds))
    );
    const clampedAttempts = Math.min(1000, attempts);

    const payload = shouldReplaceScore
      ? {
          uid,
          handleName: safeName,
          avatarEmoji: safeEmoji,
          totalScore: Math.round(record.totalScore),
          subjectScores: record.subjectScores,
          rank: record.rank,
          deviationScore: Math.round(record.deviationScore),
          elapsedSeconds: clampedElapsed,
          attempts: clampedAttempts,
          updatedAt: serverTimestamp(),
        }
      : {
          uid,
          handleName: safeName,
          avatarEmoji: safeEmoji,
          totalScore: existing.totalScore ?? Math.round(record.totalScore),
          subjectScores: existing.subjectScores ?? record.subjectScores,
          rank: existing.rank ?? record.rank,
          deviationScore:
            existing.deviationScore ?? Math.round(record.deviationScore),
          elapsedSeconds: Math.max(
            0,
            Math.min(86400, Math.round(existing.elapsedSeconds ?? clampedElapsed))
          ),
          attempts: clampedAttempts,
          updatedAt: serverTimestamp(),
        };

    await setDoc(entryRef, payload);
    return { saved: true };
  } catch (e: unknown) {
    console.error("Leaderboard submit error:", e);
    return {
      saved: false,
      error: e instanceof Error ? e.message : "ランキング登録に失敗しました",
    };
  }
}

export async function fetchLeaderboard(
  boardId: string
): Promise<{ entries: LeaderboardEntry[]; error?: string }> {
  try {
    const colRef = collection(db, "mock_leaderboards", boardId, "entries");
    const snap = await getDocs(colRef);
    const entries: LeaderboardEntry[] = [];
    snap.forEach((d) => {
      const data = d.data();
      entries.push({
        uid: (data.uid as string) || d.id,
        handleName: (data.handleName as string) || "プレイヤー",
        avatarEmoji: (data.avatarEmoji as string) || "🎓",
        totalScore: typeof data.totalScore === "number" ? data.totalScore : 0,
        subjectScores: (data.subjectScores as Record<MockSubjectId, number>) ?? {
          english: 0,
          sugaku: 0,
          kokugo: 0,
          rika: 0,
          syakai: 0,
        },
        rank: (data.rank as LeaderboardEntry["rank"]) || "C",
        deviationScore:
          typeof data.deviationScore === "number" ? data.deviationScore : 50,
        elapsedSeconds:
          typeof data.elapsedSeconds === "number" ? data.elapsedSeconds : 0,
        attempts: typeof data.attempts === "number" ? data.attempts : 1,
      });
    });

    entries.sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      return a.elapsedSeconds - b.elapsedSeconds;
    });
    return { entries };
  } catch (e: unknown) {
    console.error("Leaderboard fetch error:", e);
    return {
      entries: [],
      error: "ランキングの読み込みにはログインが必要です。",
    };
  }
}
