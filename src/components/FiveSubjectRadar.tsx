"use client";

import { MOCK_SUBJECTS, MockSubjectId } from "@/lib/mockExamEngine";

interface FiveSubjectRadarProps {
  subjectScores: Record<MockSubjectId, number>; // each 0..60
}

export default function FiveSubjectRadar({
  subjectScores,
}: FiveSubjectRadarProps) {
  const cx = 140;
  const cy = 132;
  const maxR = 86;

  const angleFor = (i: number) => (-Math.PI / 2) + (i * 2 * Math.PI) / 5;
  const pt = (i: number, ratio: number) => {
    const a = angleFor(i);
    return {
      x: cx + Math.cos(a) * maxR * ratio,
      y: cy + Math.sin(a) * maxR * ratio,
    };
  };

  const ringPoints = (ratio: number) =>
    MOCK_SUBJECTS.map((_, i) => {
      const p = pt(i, ratio);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(" ");

  const scorePoints = MOCK_SUBJECTS.map((s, i) => {
    const ratio = Math.max(0.08, Math.min(1, (subjectScores[s.id] ?? 0) / 60));
    const p = pt(i, ratio);
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join(" ");

  return (
    <svg viewBox="0 0 280 264" className="w-full max-w-[280px] mx-auto">
      {/* Grid pentagons */}
      {[1 / 3, 2 / 3, 1].map((r) => (
        <polygon
          key={r}
          points={ringPoints(r)}
          fill="none"
          stroke="#334155"
          strokeWidth="1.2"
        />
      ))}

      {/* Axes */}
      {MOCK_SUBJECTS.map((s, i) => {
        const edge = pt(i, 1);
        return (
          <line
            key={s.id}
            x1={cx}
            y1={cy}
            x2={edge.x}
            y2={edge.y}
            stroke="#334155"
            strokeWidth="1"
          />
        );
      })}

      {/* Score polygon */}
      <polygon
        points={scorePoints}
        fill="#6366F1"
        fillOpacity="0.32"
        stroke="#818CF8"
        strokeWidth="2.5"
      />

      {/* Vertices & labels */}
      {MOCK_SUBJECTS.map((s, i) => {
        const score = subjectScores[s.id] ?? 0;
        const p = pt(i, Math.max(0.08, Math.min(1, score / 60)));
        const lbl = pt(i, 1.24);
        return (
          <g key={s.id}>
            <circle cx={p.x} cy={p.y} r="4.5" fill={s.color} stroke="#0F172A" strokeWidth="1.5" />
            <text
              x={lbl.x}
              y={lbl.y - 3}
              textAnchor="middle"
              fill="#F8FAFC"
              fontSize="11.5"
              fontWeight="bold"
            >
              {s.nameJa}
            </text>
            <text
              x={lbl.x}
              y={lbl.y + 11}
              textAnchor="middle"
              fill={s.color}
              fontSize="10.5"
              fontWeight="bold"
            >
              {score}/60
            </text>
          </g>
        );
      })}
    </svg>
  );
}
