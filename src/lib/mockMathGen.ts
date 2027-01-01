export interface GeneratedMockMath {
  id: string;
  subject: "sugaku";
  grade: "elem" | "jh1" | "jh2" | "jh3";
  tag: string;
  promptJa: string;
  context: string;
  answer: string;
  distractors: [string, string, string];
  explanationJa: string;
}

function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}
function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}
function fmtSigned(n: number): string {
  return n >= 0 ? `+ ${n}` : `− ${Math.abs(n)}`;
}
function unique3(correct: string, cands: string[]): [string, string, string] {
  const out: string[] = [];
  for (const c of cands) {
    if (c && c !== correct && !out.includes(c)) out.push(c);
    if (out.length === 3) break;
  }
  let bump = 1;
  while (out.length < 3) {
    const n = Number(correct);
    const val = !Number.isNaN(n) ? String(n + bump * 2) : `${correct} (${bump})`;
    if (val !== correct && !out.includes(val)) out.push(val);
    bump += 1;
  }
  return [out[0], out[1], out[2]];
}

export function generateMockMathQuestion(
  grade: "elem" | "jh1" | "jh2" | "jh3",
  idx: number,
  rng: () => number = Math.random
): GeneratedMockMath {
  const id = `mm_${grade}_${idx}_${Math.floor(rng() * 1e9).toString(36)}`;

  if (grade === "elem") {
    const kind = idx % 3;
    if (kind === 0) {
      const base = pick(rng, [400, 500, 600, 800, 1000, 1200, 1500]);
      const pct = pick(rng, [10, 20, 25, 30, 40]);
      const ans = (base * (100 - pct)) / 100;
      return {
        id,
        subject: "sugaku",
        grade,
        tag: "算数・割合と割引",
        promptJa: `定価 ${base}円 の商品を ${pct}％引き で買うと、代金は何円になる？`,
        context: "",
        answer: `${ans}円`,
        distractors: unique3(`${ans}円`, [
          `${(base * pct) / 100}円`,
          `${base - pct}円`,
          `${ans + 100}円`,
        ]),
        explanationJa: `${pct}％引きは (100 − ${pct})％を払うので ${base} × ${(100 - pct) / 100} = ${ans}円。`,
      };
    }
    if (kind === 1) {
      const speed = pick(rng, [40, 50, 60, 70, 80]);
      const time = pick(rng, [2, 3, 4, 5]);
      const dist = speed * time;
      return {
        id,
        subject: "sugaku",
        grade,
        tag: "算数・速さ",
        promptJa: `${dist}km の道のりを 時速 ${speed}km で進むと、何時間かかる？`,
        context: "",
        answer: `${time}時間`,
        distractors: unique3(`${time}時間`, [
          `${time + 1}時間`,
          `${time + 2}時間`,
          `${Math.max(1, time - 1)}時間`,
        ]),
        explanationJa: `時間 = 道のり ÷ 速さ = ${dist} ÷ ${speed} = ${time}時間。`,
      };
    }
    const base = pick(rng, [6, 8, 10, 12, 14]);
    const h = pick(rng, [4, 5, 6, 7, 8]);
    const ans = (base * h) / 2;
    return {
      id,
      subject: "sugaku",
      grade,
      tag: "算数・図形の面積",
      promptJa: `底辺 ${base}cm、高さ ${h}cm の三角形の面積は何cm²？`,
      context: "",
      answer: `${ans}cm²`,
      distractors: unique3(`${ans}cm²`, [
        `${base * h}cm²`,
        `${base + h}cm²`,
        `${ans + 6}cm²`,
      ]),
      explanationJa: `三角形の面積 = 底辺 × 高さ ÷ 2 = ${base} × ${h} ÷ 2 = ${ans}cm²。`,
    };
  }

  if (grade === "jh1") {
    const kind = idx % 3;
    if (kind === 0) {
      const a = randInt(rng, -9, 6);
      const b = randInt(rng, 3, 9);
      const ans = a + b;
      return {
        id,
        subject: "sugaku",
        grade,
        tag: "中1数学・正負の数",
        promptJa: "次の計算の答えを選ぼう。",
        context: `(${a}) − (−${b})`,
        answer: `${ans}`,
        distractors: unique3(`${ans}`, [`${a - b}`, `${-ans}`, `${ans + 2}`]),
        explanationJa: `−(−${b}) は +${b} になるので、${a} + ${b} = ${ans}。`,
      };
    }
    if (kind === 1) {
      const x = pick(rng, [-4, -3, -2, 2, 3, 4, 5, 6]);
      const a = pick(rng, [3, 4, 5]);
      const c = pick(rng, [1, 2]);
      const b = pick(rng, [-6, -4, -3, 2, 4, 5]);
      const d = (a - c) * x + b;
      return {
        id,
        subject: "sugaku",
        grade,
        tag: "中1数学・一次方程式",
        promptJa: "次の一次方程式の解 x を求めよう。",
        context: `${a}x ${fmtSigned(b)} = ${c === 1 ? "" : c}x ${fmtSigned(d)}`,
        answer: `x = ${x}`,
        distractors: unique3(`x = ${x}`, [
          `x = ${-x}`,
          `x = ${x + 2}`,
          `x = ${x - 2}`,
        ]),
        explanationJa: `移項して整理すると ${a - c}x = ${d - b} → x = ${x}。`,
      };
    }
    const k = pick(rng, [12, 18, 24, -12, -18]);
    const x1 = pick(rng, [2, 3]);
    const y1 = k / x1;
    const x2 = 6;
    const y2 = k / x2;
    return {
      id,
      subject: "sugaku",
      grade,
      tag: "中1数学・反比例",
      promptJa: `y は x に反比例し、x = ${x1} のとき y = ${y1} である。x = ${x2} のときの y の値は？`,
      context: "",
      answer: `${y2}`,
      distractors: unique3(`${y2}`, [`${-y2}`, `${k}`, `${y2 + 3}`]),
      explanationJa: `反比例の定数 a = x × y = ${x1} × (${y1}) = ${k}。よって y = ${k} ÷ ${x2} = ${y2}。`,
    };
  }

  if (grade === "jh2") {
    const kind = idx % 3;
    if (kind === 0) {
      const x = randInt(rng, 2, 6);
      const y = randInt(rng, 1, 5);
      const a1 = pick(rng, [2, 3]);
      const a2 = 1;
      const c1 = a1 * x + y;
      const c2 = a2 * x - y;
      return {
        id,
        subject: "sugaku",
        grade,
        tag: "中2数学・連立方程式",
        promptJa: "次の連立方程式を解いたとき、x の値はいくつ？",
        context: `① ${a1}x + y = ${c1}　／　② x − y = ${c2}`,
        answer: `x = ${x}`,
        distractors: unique3(`x = ${x}`, [
          `x = ${y}`,
          `x = ${x + 1}`,
          `x = ${Math.max(1, x - 1)}`,
        ]),
        explanationJa: `①＋② で y を消去すると ${a1 + 1}x = ${c1 + c2} → x = ${x}（y = ${y}）。`,
      };
    }
    if (kind === 1) {
      const a = pick(rng, [-2, 2, 3]);
      const b = pick(rng, [-4, -2, 1, 3, 5]);
      const x1 = pick(rng, [2, 3]);
      const y1 = a * x1 + b;
      return {
        id,
        subject: "sugaku",
        grade,
        tag: "中2数学・一次関数",
        promptJa: `傾きが ${a} で、点 (${x1}, ${y1}) を通る一次関数 y = ax + b の切片 b は？`,
        context: "",
        answer: `${b}`,
        distractors: unique3(`${b}`, [`${-b}`, `${y1}`, `${a * x1}`]),
        explanationJa: `${y1} = ${a} × ${x1} + b より b = ${y1} − ${a * x1} = ${b}。`,
      };
    }
    const sides = pick(rng, [5, 6, 7, 8, 9]);
    const ans = 180 * (sides - 2);
    return {
      id,
      subject: "sugaku",
      grade,
      tag: "中2数学・多角形の角",
      promptJa: `${sides}角形の内角の和は何度？`,
      context: "",
      answer: `${ans}°`,
      distractors: unique3(`${ans}°`, [
        `${180 * sides}°`,
        `${180 * (sides - 1)}°`,
        `360°`,
      ]),
      explanationJa: `n角形の内角の和 = 180° × (n − 2) = 180° × ${sides - 2} = ${ans}°。`,
    };
  }

  // jh3
  const kind = idx % 3;
  if (kind === 0) {
    const a = pick(rng, [-5, -3, -2, 2, 3, 4, 5]);
    const b = pick(rng, [-4, -2, 2, 3, 4, 6]);
    const sum = a + b;
    const prod = a * b;
    const f = (k: number) => (k >= 0 ? `(x + ${k})` : `(x − ${Math.abs(k)})`);
    const mid = sum === 0 ? "" : sum > 0 ? ` + ${sum}x` : ` − ${Math.abs(sum)}x`;
    const ans = `x²${mid} ${fmtSigned(prod)}`;
    return {
      id,
      subject: "sugaku",
      grade,
      tag: "中3数学・展開",
      promptJa: "次の式を展開しよう。",
      context: `${f(a)}${f(b)}`,
      answer: ans,
      distractors: unique3(ans, [
        `x²${sum === 0 ? "" : sum > 0 ? ` − ${sum}x` : ` + ${Math.abs(sum)}x`} ${fmtSigned(prod)}`,
        `x²${mid} ${fmtSigned(-prod)}`,
        `x² ${fmtSigned(prod)}`,
      ]),
      explanationJa: `和 (${a}+${b}=${sum}) が x の係数、積 (${a}×${b}=${prod}) が定数項 → ${ans}。`,
    };
  }
  if (kind === 1) {
    const outer = pick(rng, [2, 3, 4, 5]);
    const inner = pick(rng, [2, 3, 5, 7]);
    const total = outer * outer * inner;
    const ans = `${outer}√${inner}`;
    return {
      id,
      subject: "sugaku",
      grade,
      tag: "中3数学・平方根",
      promptJa: `√${total} を a√b の形（√の中を最も小さく）にしよう。`,
      context: "",
      answer: ans,
      distractors: unique3(ans, [
        `${outer * outer}√${inner}`,
        `${inner}√${outer}`,
        `${outer + 1}√${inner}`,
      ]),
      explanationJa: `${total} = ${outer}² × ${inner} なので √${total} = ${ans}。`,
    };
  }
  const r1 = pick(rng, [-5, -3, -2, 1, 2, 3]);
  const r2 = pick(rng, [-4, -1, 2, 4, 5, 6].filter((v) => v !== r1));
  const [a, b] = r1 < r2 ? [r1, r2] : [r2, r1];
  const coefX = -(a + b);
  const c = a * b;
  const mid = coefX === 0 ? "" : coefX > 0 ? ` + ${coefX}x` : ` − ${Math.abs(coefX)}x`;
  const ans = `x = ${a}, ${b}`;
  return {
    id,
    subject: "sugaku",
    grade,
    tag: "中3数学・二次方程式",
    promptJa: "次の二次方程式の解をすべて求めよう。",
    context: `x²${mid} ${fmtSigned(c)} = 0`,
    answer: ans,
    distractors: unique3(ans, [
      `x = ${-a}, ${-b}`,
      `x = ${a}, ${-b}`,
      `x = ${-a}, ${b}`,
    ]),
    explanationJa: `因数分解してカッコの符号を反転すると ${ans}。`,
  };
}
