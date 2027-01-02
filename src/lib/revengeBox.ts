import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { MockSubjectId } from "@/lib/mockExamEngine";

export interface RevengeItem {
  id: string;
  subject: MockSubjectId;
  tag: string;
  promptJa: string;
  context?: string;
  choices: string[];
  answer: string;
  explanationJa: string;
  wrongCount: number;
  lastWrongAt: string;
  sourceHref?: string;
}

interface RevengeCloudDoc {
  items: RevengeItem[];
  clearedMap?: Record<string, string>;
}

const LOCAL_KEY = "step_revenge_box_v1";
const CLEARED_KEY = "step_revenge_cleared_v1";
const MAX_ITEMS = 120;

function normalizeRawRevengeItem(raw: unknown): RevengeItem | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = typeof r.id === "string" && r.id.trim() ? r.id : null;
  const subjectRaw = typeof r.subject === "string" ? r.subject : null;
  const validSubjects: MockSubjectId[] = [
    "english",
    "sugaku",
    "kokugo",
    "rika",
    "syakai",
  ];
  const subject = validSubjects.includes(subjectRaw as MockSubjectId)
    ? (subjectRaw as MockSubjectId)
    : null;

  const promptJa =
    (typeof r.promptJa === "string" && r.promptJa.trim()) ||
    (typeof r.prompt === "string" && r.prompt.trim()) ||
    (typeof r.question === "string" && r.question.trim()) ||
    null;

  const answer =
    (typeof r.answer === "string" && r.answer.trim()) ||
    (typeof r.correctAnswer === "string" && r.correctAnswer.trim()) ||
    null;

  if (!id || !subject || !promptJa || !answer) return null;

  const tag =
    (typeof r.tag === "string" && r.tag.trim()) ||
    (typeof r.category === "string" && r.category.trim()) ||
    (typeof r.unitLabel === "string" && r.unitLabel.trim()) ||
    "復習";

  const explanationJa =
    (typeof r.explanationJa === "string" && r.explanationJa) ||
    (typeof r.explanation === "string" && r.explanation) ||
    "";

  const context =
    typeof r.context === "string" && r.context.trim() ? r.context : undefined;

  const rawChoices = Array.isArray(r.choices)
    ? r.choices.filter((c): c is string => typeof c === "string" && c.trim().length > 0)
    : [];
  // Ensure answer is present if choices exist
  const choices =
    rawChoices.length >= 2
      ? rawChoices.includes(answer)
        ? rawChoices
        : [answer, ...rawChoices.slice(0, 3)]
      : [];

  const lastWrongAt =
    (typeof r.lastWrongAt === "string" && r.lastWrongAt) ||
    (typeof r.updatedAt === "string" && r.updatedAt) ||
    (typeof r.recordedAt === "string" && r.recordedAt) ||
    new Date().toISOString();

  const sourceHref =
    (typeof r.sourceHref === "string" && r.sourceHref) ||
    (typeof r.href === "string" && r.href) ||
    undefined;

  const wrongCount =
    typeof r.wrongCount === "number" && r.wrongCount >= 1
      ? Math.round(r.wrongCount)
      : 1;

  return {
    id,
    subject,
    tag,
    promptJa,
    context,
    choices,
    answer,
    explanationJa,
    wrongCount,
    lastWrongAt,
    sourceHref,
  };
}

export function readLocalRevengeItems(): RevengeItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeRawRevengeItem)
      .filter((item): item is RevengeItem => item !== null);
  } catch {
    return [];
  }
}

function readLocalClearedMap(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(CLEARED_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalRevenge(
  items: RevengeItem[],
  clearedMap: Record<string, string>
) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
    window.localStorage.setItem(CLEARED_KEY, JSON.stringify(clearedMap));
  } catch {
    // ignore storage quota errors
  }
}

function mergeRevengeState(
  localItems: RevengeItem[],
  cloudItems: RevengeItem[],
  localCleared: Record<string, string>,
  cloudCleared: Record<string, string>
): { items: RevengeItem[]; clearedMap: Record<string, string> } {
  const clearedMap: Record<string, string> = { ...cloudCleared };
  for (const [id, ts] of Object.entries(localCleared)) {
    if (!clearedMap[id] || ts > clearedMap[id]) {
      clearedMap[id] = ts;
    }
  }

  const byId = new Map<string, RevengeItem>();
  for (const item of [...cloudItems, ...localItems]) {
    const prev = byId.get(item.id);
    if (!prev) {
      byId.set(item.id, item);
    } else {
      const newer = item.lastWrongAt >= prev.lastWrongAt ? item : prev;
      byId.set(item.id, {
        ...newer,
        wrongCount: Math.max(item.wrongCount || 1, prev.wrongCount || 1),
      });
    }
  }

  const active: RevengeItem[] = [];
  for (const item of byId.values()) {
    const clearedTs = clearedMap[item.id];
    if (clearedTs && clearedTs >= item.lastWrongAt) {
      continue;
    }
    active.push(item);
  }

  active.sort((a, b) => b.lastWrongAt.localeCompare(a.lastWrongAt));
  return { items: active.slice(0, MAX_ITEMS), clearedMap };
}

async function persistCloud(
  uid: string | undefined,
  items: RevengeItem[],
  clearedMap: Record<string, string>
) {
  if (!uid) return;
  try {
    // Keep clearedMap compact (latest 200 entries)
    const entries = Object.entries(clearedMap)
      .sort((a, b) => b[1].localeCompare(a[1]))
      .slice(0, 200);
    const compactCleared = Object.fromEntries(entries);
    const ref = doc(db, "users", uid, "portal_revenge", "state");
    await setDoc(
      ref,
      {
        items: items.slice(0, MAX_ITEMS),
        clearedMap: compactCleared,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (e) {
    console.warn("RevengeBox cloud sync failed:", e);
  }
}

export async function loadRevengeBox(uid?: string): Promise<RevengeItem[]> {
  const localItems = readLocalRevengeItems();
  const localCleared = readLocalClearedMap();
  if (!uid) {
    const merged = mergeRevengeState(localItems, [], localCleared, {});
    return merged.items;
  }

  try {
    const ref = doc(db, "users", uid, "portal_revenge", "state");
    const snap = await getDoc(ref);
    const data = snap.exists() ? (snap.data() as Partial<RevengeCloudDoc>) : {};
    const cloudItems = Array.isArray(data.items) ? data.items : [];
    const cloudCleared =
      data.clearedMap && typeof data.clearedMap === "object"
        ? data.clearedMap
        : {};

    const merged = mergeRevengeState(
      localItems,
      cloudItems,
      localCleared,
      cloudCleared
    );
    writeLocalRevenge(merged.items, merged.clearedMap);
    // Sync local additions from subject apps up to Firestore
    await persistCloud(uid, merged.items, merged.clearedMap);
    return merged.items;
  } catch {
    return localItems;
  }
}

export async function recordWrongBatchToRevengeBox(
  newWrongItems: Array<Omit<RevengeItem, "wrongCount" | "lastWrongAt">>,
  uid?: string
): Promise<RevengeItem[]> {
  if (newWrongItems.length === 0) return readLocalRevengeItems();
  const now = new Date().toISOString();
  const current = readLocalRevengeItems();
  const clearedMap = readLocalClearedMap();
  const byId = new Map<string, RevengeItem>(current.map((i) => [i.id, i]));

  for (const item of newWrongItems) {
    const prev = byId.get(item.id);
    byId.set(item.id, {
      ...item,
      wrongCount: (prev?.wrongCount ?? 0) + 1,
      lastWrongAt: now,
    });
  }

  const next = Array.from(byId.values())
    .sort((a, b) => b.lastWrongAt.localeCompare(a.lastWrongAt))
    .slice(0, MAX_ITEMS);

  writeLocalRevenge(next, clearedMap);
  await persistCloud(uid, next, clearedMap);
  return next;
}

export async function markRevengeCleared(
  id: string,
  uid?: string
): Promise<RevengeItem[]> {
  const now = new Date().toISOString();
  const current = readLocalRevengeItems();
  const clearedMap = readLocalClearedMap();
  clearedMap[id] = now;
  const next = current.filter((item) => item.id !== id);
  writeLocalRevenge(next, clearedMap);
  await persistCloud(uid, next, clearedMap);
  return next;
}

export async function incrementRevengeWrong(
  id: string,
  uid?: string
): Promise<RevengeItem[]> {
  const now = new Date().toISOString();
  const current = readLocalRevengeItems();
  const clearedMap = readLocalClearedMap();
  const next = current
    .map((item) =>
      item.id === id
        ? { ...item, wrongCount: (item.wrongCount || 1) + 1, lastWrongAt: now }
        : item
    )
    .sort((a, b) => b.lastWrongAt.localeCompare(a.lastWrongAt));
  writeLocalRevenge(next, clearedMap);
  await persistCloud(uid, next, clearedMap);
  return next;
}
