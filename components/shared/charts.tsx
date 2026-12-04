"use client";

import { useId, useMemo, useState } from "react";

export type SeriesPoint = { label: string; value: number };

type TooltipState = { index: number } | null;

/** Plus petit « beau » maximum au-dessus de la valeur, pour que l'axe affiche des graduations lisibles. */
function niceMax(value: number): number {
  if (value <= 4) return Math.max(2, Math.ceil(value / 2) * 2);
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].map((factor) => factor * power).find((candidate) => candidate * 4 >= value) ?? power * 10;
  return Math.ceil(value / step) * step;
}

type AreaChartProps = {
  points: SeriesPoint[];
  ariaLabel: string;
  formatValue?: (value: number) => string;
  height?: number;
};

/** Courbe d'évolution : aire dégradée, graduations, infobulle au survol ou au clavier. Aucune dépendance externe. */
export function AreaChart({ points, ariaLabel, formatValue = (value) => String(value), height = 220 }: AreaChartProps) {
  const gradientId = useId();
  const [tooltip, setTooltip] = useState<TooltipState>(null);
  const width = 640;
  const pad = { top: 16, right: 12, bottom: 30, left: 52 };
  const maxValue = niceMax(Math.max(0, ...points.map((point) => point.value)));
  const innerWidth = width - pad.left - pad.right;
  const innerHeight = height - pad.top - pad.bottom;

  const coordinates = useMemo(() => points.map((point, index) => ({
    x: pad.left + (points.length === 1 ? innerWidth / 2 : (index / (points.length - 1)) * innerWidth),
    y: pad.top + innerHeight - (point.value / maxValue) * innerHeight,
  })), [points, maxValue, innerWidth, innerHeight, pad.left, pad.top]);

  const line = coordinates.map((c, index) => `${index === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
  const area = coordinates.length ? `${line} L${coordinates[coordinates.length - 1].x.toFixed(1)},${pad.top + innerHeight} L${coordinates[0].x.toFixed(1)},${pad.top + innerHeight} Z` : "";
  const ticks = [0, 0.5, 1].map((ratio) => ({ ratio, value: Math.round(maxValue * ratio) }));
  const labelEvery = Math.max(1, Math.ceil(points.length / 6));
  const active = tooltip ? coordinates[tooltip.index] : null;

  function pick(event: React.PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * width;
    const index = Math.round(((x - pad.left) / innerWidth) * (points.length - 1));
    setTooltip({ index: Math.min(points.length - 1, Math.max(0, index)) });
  }

  return (
    <div className="relative">
      <svg
        role="img"
        aria-label={ariaLabel}
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full touch-pan-y"
        tabIndex={0}
        onPointerMove={pick}
        onPointerLeave={() => setTooltip(null)}
        onBlur={() => setTooltip(null)}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") setTooltip((current) => ({ index: Math.min(points.length - 1, (current?.index ?? -1) + 1) }));
          if (event.key === "ArrowLeft") setTooltip((current) => ({ index: Math.max(0, (current?.index ?? points.length) - 1) }));
          if (event.key === "Escape") setTooltip(null);
        }}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {ticks.map((tick) => {
          const y = pad.top + innerHeight - tick.ratio * innerHeight;
          return (
            <g key={tick.ratio}>
              <line x1={pad.left} x2={width - pad.right} y1={y} y2={y} stroke="#e4eae6" strokeDasharray={tick.ratio === 0 ? undefined : "4 4"} />
              <text x={pad.left - 8} y={y + 4} textAnchor="end" className="fill-gray-500 tabular-nums" fontSize="13">{formatValue(tick.value)}</text>
            </g>
          );
        })}
        {points.map((point, index) => index % labelEvery === 0 ? (
          <text key={point.label + index} x={coordinates[index].x} y={height - 8} textAnchor="middle" className="fill-gray-500" fontSize="13">{point.label}</text>
        ) : null)}
        {area ? <path d={area} fill={`url(#${gradientId})`} /> : null}
        {line ? <path d={line} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" /> : null}
        {active ? (
          <g>
            <line x1={active.x} x2={active.x} y1={pad.top} y2={pad.top + innerHeight} stroke="var(--primary)" strokeOpacity="0.35" />
            <circle cx={active.x} cy={active.y} r="5" fill="#fff" stroke="var(--primary)" strokeWidth="2.5" />
          </g>
        ) : null}
      </svg>
      {tooltip && active ? (
        <div
          role="status"
          className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-lg bg-gray-900 px-3 py-2 text-xs text-white shadow-lg"
          style={{ left: `${(active.x / width) * 100}%`, top: 0 }}
        >
          <p className="font-semibold tabular-nums">{formatValue(points[tooltip.index].value)}</p>
          <p className="text-gray-300">{points[tooltip.index].label}</p>
        </div>
      ) : null}
    </div>
  );
}

type BarChartProps = { points: SeriesPoint[]; ariaLabel: string; formatValue?: (value: number) => string; height?: number };

/** Histogramme à survol : mêmes graduations que la courbe, adapté aux montants quotidiens. */
export function BarChart({ points, ariaLabel, formatValue = (value) => String(value), height = 180 }: BarChartProps) {
  const [hover, setHover] = useState<number | null>(null);
  const maxValue = niceMax(Math.max(0, ...points.map((point) => point.value)));
  const labelEvery = Math.max(1, Math.ceil(points.length / 6));
  return (
    <div className="relative" role="img" aria-label={ariaLabel}>
      <div className="flex gap-3">
        <div aria-hidden="true" className="flex flex-col justify-between text-[11px] tabular-nums text-gray-500" style={{ height }}>
          <span>{formatValue(maxValue)}</span><span>{formatValue(0)}</span>
        </div>
        <div className="flex flex-1 items-end gap-[3px] border-b border-l border-gray-200 pl-1" style={{ height }} onPointerLeave={() => setHover(null)}>
          {points.map((point, index) => (
            <div key={point.label + index} className="flex h-full min-w-0 flex-1 items-end" onPointerEnter={() => setHover(index)}>
              <div
                className={`w-full rounded-t transition-colors ${hover === index ? "bg-(--primary)" : "bg-(--primary)/55"}`}
                style={{ height: `${Math.max(point.value > 0 ? 4 : 0, (point.value / maxValue) * 100)}%` }}
              />
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="ml-10 mt-1.5 flex justify-between text-[11px] text-gray-500">
        {points.map((point, index) => index % labelEvery === 0 ? <span key={point.label + index}>{point.label}</span> : null)}
      </div>
      {hover !== null ? (
        <div className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 rounded-lg bg-gray-900 px-3 py-2 text-xs text-white shadow-lg" style={{ left: `calc(2.5rem + ${((hover + 0.5) / points.length) * 100}% * 0.92)` }}>
          <p className="font-semibold tabular-nums">{formatValue(points[hover].value)}</p>
          <p className="text-gray-300">{points[hover].label}</p>
        </div>
      ) : null}
    </div>
  );
}

export type DonutSlice = { label: string; value: number; color: string };

/** Anneau de répartition avec légende interactive : le survol d'une ligne met la part en évidence. */
export function DonutChart({ slices, ariaLabel, centerLabel }: { slices: DonutSlice[]; ariaLabel: string; centerLabel: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <div className="flex flex-col items-center gap-5">
      <svg role="img" aria-label={ariaLabel} viewBox="0 0 140 140" className="size-40 shrink-0 -rotate-90">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="#eef2ef" strokeWidth="16" />
        {total > 0 ? slices.map((slice, index) => {
          const length = (slice.value / total) * circumference;
          const dash = `${length} ${circumference - length}`;
          const element = (
            <circle
              key={slice.label}
              cx="70" cy="70" r={radius} fill="none" stroke={slice.color}
              strokeWidth={hover === index ? 20 : 16} strokeDasharray={dash} strokeDashoffset={-offset}
              className="transition-all" onPointerEnter={() => setHover(index)} onPointerLeave={() => setHover(null)}
            />
          );
          offset += length;
          return element;
        }) : null}
        <g className="rotate-90" style={{ transformOrigin: "70px 70px" }}>
          <text x="70" y="68" textAnchor="middle" className="fill-gray-900 text-[22px] font-bold tabular-nums">{hover !== null ? slices[hover].value : total}</text>
          <text x="70" y="86" textAnchor="middle" className="fill-gray-500 text-[10px]">{hover !== null ? slices[hover].label : centerLabel}</text>
        </g>
      </svg>
      <ul className="grid w-full min-w-0 gap-x-4 gap-y-0.5 text-sm sm:grid-cols-2">
        {slices.map((slice, index) => (
          <li key={slice.label} onPointerEnter={() => setHover(index)} onPointerLeave={() => setHover(null)} className={`flex items-center gap-2.5 rounded-md px-2 py-1 transition ${hover === index ? "bg-gray-50" : ""}`}>
            <span aria-hidden="true" className="size-3 shrink-0 rounded-sm" style={{ background: slice.color }} />
            <span className="min-w-0 flex-1 truncate text-gray-700">{slice.label}</span>
            <span className="font-semibold tabular-nums text-gray-900">{slice.value}</span>
            
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Barres horizontales classées, pour comparer des catégories (démarches les plus demandées, par exemple). */
export function RankedBars({ items, ariaLabel }: { items: Array<{ label: string; value: number }>; ariaLabel: string }) {
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <ol aria-label={ariaLabel} className="space-y-3.5">
      {items.map((item, index) => (
        <li key={item.label}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-medium text-gray-800"><span className="mr-2 tabular-nums text-muted-foreground">{index + 1}</span>{item.label}</span>
            <span className="font-semibold tabular-nums text-gray-900">{item.value}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full bg-(--primary) transition-[width] duration-500" style={{ width: `${(item.value / max) * 100}%` }} /></div>
        </li>
      ))}
    </ol>
  );
}
