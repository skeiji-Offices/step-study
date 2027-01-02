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

export function readLocalRevengeItems(): RevengeItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is RevengeItem =>
        Boolean(item) &&
        typeof item.id === "string" &&
        typeof item.promptJa === "string" &&
        typeof item.answer === "string" &&
        Array.isArray(item.choices) &&
        item.choices.length >= 2
    );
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
