import { useEffect, useState } from "react";
import type { RiskLevel } from "../types";

interface RiskDialProps {
  probability: number; // 0 - 1
  riskLevel: RiskLevel;
  size?: number;
}

// Dial sweeps 220 degrees, from -110deg (0%) to +110deg (100%)
const SWEEP_START = -110;
const SWEEP_END = 110;

const zoneColor: Record<RiskLevel, string> = {
  Low: "var(--color-ledger)",
  Medium: "var(--color-brass)",
  High: "var(--color-brick)",
};

export function RiskDial({ probability, riskLevel, size = 260 }: RiskDialProps) {
  const [animatedProb, setAnimatedProb] = useState(0);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setAnimatedProb(probability));
    return () => cancelAnimationFrame(raf);
  }, [probability]);

  const needleAngle = SWEEP_START + animatedProb * (SWEEP_END - SWEEP_START);
  const cx = 130;
  const cy = 145;
  const r = 105;

  const majorTicks = Array.from({ length: 11 }, (_, i) => i / 10);

  const polar = (angleDeg: number, radius: number) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
  };

  return (
    <div className="relative" style={{ width: size, height: size * 0.72 }}>
      <svg viewBox="0 0 260 190" className="w-full h-full overflow-visible">
        {/* Zone arc */}
        <path
          d={describeArc(cx, cy, r, SWEEP_START, SWEEP_END)}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.08}
          strokeWidth={16}
          strokeLinecap="round"
        />
        <path
          d={describeArc(cx, cy, r, SWEEP_START, SWEEP_START + (SWEEP_END - SWEEP_START) * 0.3)}
          fill="none"
          stroke="var(--color-ledger)"
          strokeWidth={16}
          strokeLinecap="round"
          opacity={0.9}
        />
        <path
          d={describeArc(
            cx, cy, r,
            SWEEP_START + (SWEEP_END - SWEEP_START) * 0.3,
            SWEEP_START + (SWEEP_END - SWEEP_START) * 0.6
          )}
          fill="none"
          stroke="var(--color-brass)"
          strokeWidth={16}
          strokeLinecap="round"
          opacity={0.9}
        />
        <path
          d={describeArc(
            cx, cy, r,
            SWEEP_START + (SWEEP_END - SWEEP_START) * 0.6,
            SWEEP_END
          )}
          fill="none"
          stroke="var(--color-brick)"
          strokeWidth={16}
          strokeLinecap="round"
          opacity={0.9}
        />

        {/* Tick marks */}
        {majorTicks.map((t) => {
          const angle = SWEEP_START + t * (SWEEP_END - SWEEP_START);
          const outer = polar(angle, r + 14);
          const inner = polar(angle, r + 4);
          return (
            <line
              key={t}
              x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y}
              stroke="currentColor" strokeOpacity={0.35} strokeWidth={2}
            />
          );
        })}

        {/* Needle */}
        <g style={{ transition: "transform 1.1s cubic-bezier(0.22, 1, 0.36, 1)", transform: `rotate(${needleAngle}deg)`, transformOrigin: `${cx}px ${cy}px` }}>
          <line x1={cx} y1={cy} x2={cx} y2={cy - r + 22} stroke={zoneColor[riskLevel]} strokeWidth={3} strokeLinecap="round" />
          <line x1={cx} y1={cy} x2={cx} y2={cy + 14} stroke={zoneColor[riskLevel]} strokeWidth={3} strokeLinecap="round" />
        </g>
        <circle cx={cx} cy={cy} r={8} fill="var(--color-ink)" className="dark:fill-paper" />
        <circle cx={cx} cy={cy} r={4} fill={zoneColor[riskLevel]} />

        {/* Scale labels */}
        <text x={polar(SWEEP_START, r + 30).x} y={polar(SWEEP_START, r + 30).y} textAnchor="middle" className="fill-current text-[10px] font-mono opacity-50">0</text>
        <text x={polar(0, r + 30).x} y={polar(0, r + 30).y} textAnchor="middle" className="fill-current text-[10px] font-mono opacity-50">50</text>
        <text x={polar(SWEEP_END, r + 30).x} y={polar(SWEEP_END, r + 30).y} textAnchor="middle" className="fill-current text-[10px] font-mono opacity-50">100</text>
      </svg>

      <div className="absolute inset-x-0 bottom-1 flex flex-col items-center">
        <span className="font-display font-medium text-4xl font-tabular" style={{ color: zoneColor[riskLevel] }}>
          {(animatedProb * 100).toFixed(0)}%
        </span>
        <span className="text-[11px] uppercase tracking-widest text-ink-mute mt-0.5">Default probability</span>
      </div>
    </div>
  );
}

function polarPoint(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarPoint(cx, cy, r, endAngle);
  const end = polarPoint(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`;
}
