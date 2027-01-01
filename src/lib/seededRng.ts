/**
 * Deterministic string-seeded PRNG (FNV-1a 32-bit hash + Mulberry32)
 * Guarantees every user with the same seed gets the EXACT same exam questions,
 * math numbers, and choice ordering.
 */
export function hashSeed(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function createSeededRng(seed: string): () => number {
  let a = hashSeed(seed) || 1;
  return function next(): number {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Returns Japan-time ISO week key like "2027-W01" (Monday-Sunday weekly unified exam).
 */
export function getCurrentWeekInfo(): {
  weekKey: string;
  labelJa: string;
  rangeJa: string;
} {
  // Compute in Asia/Tokyo (+09:00) consistently
  const now = new Date();
  const jstMs = now.getTime() + 9 * 60 * 60 * 1000;
  const jst = new Date(jstMs);
  const year = jst.getUTCFullYear();
  const month = jst.getUTCMonth();
  const day = jst.getUTCDate();

  // Monday of current week (0=Sun..6=Sat -> Mon=0..Sun=6)
  const dayOfWeek = (jst.getUTCDay() + 6) % 7;
  const monday = new Date(Date.UTC(year, month, day - dayOfWeek));
  const sunday = new Date(Date.UTC(year, month, day - dayOfWeek + 6));

  // ISO week number using Thursday of the week
  const thursday = new Date(Date.UTC(year, month, day - dayOfWeek + 3));
  const isoYear = thursday.getUTCFullYear();
  const jan1 = new Date(Date.UTC(isoYear, 0, 1));
  const weekNo = Math.ceil(((thursday.getTime() - jan1.getTime()) / 86400000 + 1) / 7);

  const weekKey = `${isoYear}-W${String(weekNo).padStart(2, "0")}`;
  const fmtMd = (d: Date) => `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;

  return {
    weekKey,
    labelJa: `${isoYear}年 第${weekNo}回 週間統一模試`,
    rangeJa: `${fmtMd(monday)}（月）〜 ${fmtMd(sunday)}（日）`,
  };
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "")
    .slice(0, 12);
}

export function generateRandomRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}
