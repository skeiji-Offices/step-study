import rawBank from "@/data/mockExamBank.json";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { generateMockMathQuestion } from "./mockMathGen";

export type MockSubjectId = "english" | "sugaku" | "kokugo" | "rika" | "syakai";
export type MockGradeLevel = "all" | "elem" | "jh1" | "jh2" | "jh3";
export type MockFormatId = "mini300" | "full300";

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

function shuffle<T>(arr: T[]): T[] {
  const c = [...arr];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

function allowedGradesFor(level: MockGradeLevel): Array<"elem" | "jh1" | "jh2" | "jh3"> {
  if (level === "elem") return ["elem"];
  if (level === "jh1") return ["elem", "jh1"];
  if (level === "jh2") return ["jh1", "jh2"];
  if (level === "jh3") return ["jh2", "jh3"];
  return ["elem", "jh1", "jh2", "jh3"];
}

export function generateMockExam(
  gradeLevel: MockGradeLevel,
  formatId: MockFormatId
): MockQuestion[] {
  const fmt = MOCK_FORMAT_OPTIONS.find((f) => f.id === formatId) ?? MOCK_FORMAT_OPTIONS[0];
  const grades = allowedGradesFor(gradeLevel);
  const questions: MockQuestion[] = [];

  for (const subj of MOCK_SUBJECTS) {
    if (subj.id === "sugaku") {
      for (let i = 0; i < fmt.perSubject; i++) {
        const g = grades[i % grades.length];
        const m = generateMockMathQuestion(g, i);
        questions.push({
          id: m.id,
          subject: "sugaku",
          grade: m.grade,
          tag: m.tag,
          promptJa: m.promptJa,
          context: m.context,
          choices: shuffle([m.answer, ...m.distractors]),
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
    const picked = shuffle(source).slice(0, fmt.perSubject);
    for (const item of picked) {
      questions.push({
        id: item.id,
        subject: subj.id,
        grade: item.grade,
        tag: item.tag,
        promptJa: item.promptJa,
        context: item.context,
        choices: shuffle([item.answer, ...item.distractors]),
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
  gradeLevel: MockGradeLevel;
  formatId: MockFormatId;
  totalScore: number; // out of 300
  maxScore: number; // 300
  subjectScores: Record<MockSubjectId, number>; // each out of 60
  rank: "S" | "A" | "B" | "C" | "D";
  deviationScore: number; // 推定偏差値
  elapsedSeconds: number;
}

export function evaluateMockExam(
  questions: MockQuestion[],
  answers: Record<string, string>,
  gradeLevel: MockGradeLevel,
  formatId: MockFormatId,
  elapsedSeconds: number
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

  // Estimated deviation score assuming mean 175 / SD 52 -> clamped 30..75
  const deviationScore = Math.max(
    30,
    Math.min(75, Math.round(50 + ((totalScore - 175) / 52) * 10))
  );

  return {
    id: `mock_${Date.now()}`,
    dateIso: new Date().toISOString(),
    gradeLevel,
    formatId,
    totalScore,
    maxScore: 300,
    subjectScores,
    rank,
    deviationScore,
    elapsedSeconds,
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

export async function loadMockHistory(uid?: string | null): Promise<MockExamRecord[]> {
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
      // Merge unique by id, newest first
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
