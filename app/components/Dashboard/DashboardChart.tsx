'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';

export interface ChartPoint {
  period: string;
  value: number;
}

interface DashboardChartProps {
  title: string;
  points: ChartPoint[];
  unit: string;
  accentColor?: string;
  outcomeDirection?: 'higher_is_good' | 'lower_is_good';
  valueDecimals?: number;
  emptyMessage?: string;
  ariaLabel?: string;
}

export default function DashboardChart({
  title,
  points,
  unit,
  accentColor = '#1c1917',
  outcomeDirection = 'higher_is_good',
  valueDecimals = 2,
  emptyMessage = 'No observations available for this period.',
  ariaLabel,
}: DashboardChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number }>({
    width: 760,
    height: 280,
  });
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const nextW = Math.max(240, Math.round(rect.width));
      const nextH = Math.max(200, Math.round(rect.height));
      setSize((prev) =>
        prev.width === nextW && prev.height === nextH ? prev : { width: nextW, height: nextH }
      );
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const validPoints = useMemo(
    () => points.filter((p) => Number.isFinite(p.value)),
    [points]
  );

  const width = size.width;
  const height = size.height;
  const isNarrow = width < 460;
  const padLeft = valueDecimals >= 5 ? 60 : isNarrow ? 46 : 56;
  const padRight = isNarrow ? 12 : 18;
  const padTop = 16;
  const padBottom = 30;
  const innerW = Math.max(10, width - padLeft - padRight);
  const innerH = Math.max(10, height - padTop - padBottom);

  const { minVal, maxVal, yTicks, xTickIndices, linePath, areaPath, coords } = useMemo(() => {
    if (validPoints.length === 0) {
      return {
        minVal: 0,
        maxVal: 1,
        yTicks: [] as number[],
        xTickIndices: [] as number[],
        linePath: '',
        areaPath: '',
        coords: [] as Array<{ x: number; y: number }>,
      };
    }

    const values = validPoints.map((p) => p.value);
    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const span = rawMax - rawMin;
    const pad = span === 0 ? Math.max(Math.abs(rawMax) * 0.1, 1) : span * 0.1;
    const lo = Math.max(0, rawMin - pad);
    const hi = rawMax + pad;
    const range = hi - lo || 1;

    const pts = validPoints.map((p, i) => {
      const x =
        validPoints.length === 1
          ? padLeft + innerW / 2
          : padLeft + (i / (validPoints.length - 1)) * innerW;
      const y = padTop + innerH - ((p.value - lo) / range) * innerH;
      return { x, y };
    });

    const lPath = pts
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');

    const aPath =
      pts.length > 1
        ? `${lPath} L ${pts[pts.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
        : '';

    const tickCount = 4;
    const yT: number[] = [];
    for (let i = 0; i <= tickCount; i++) {
      yT.push(lo + (range * i) / tickCount);
    }

    const targetXCount = isNarrow ? 3 : 5;
    const xCount = Math.min(targetXCount, validPoints.length);
    const xIdx: number[] = [];
    if (xCount === 1) {
      xIdx.push(0);
    } else {
      for (let i = 0; i < xCount; i++) {
        const idx = Math.round((i * (validPoints.length - 1)) / (xCount - 1));
        if (!xIdx.includes(idx)) xIdx.push(idx);
      }
    }

    return {
      minVal: lo,
      maxVal: hi,
      yTicks: yT,
      xTickIndices: xIdx,
      linePath: lPath,
      areaPath: aPath,
      coords: pts,
    };
  }, [validPoints, innerW, innerH, padLeft, isNarrow]);

  const effectiveIndex =
    activeIndex !== null && activeIndex < validPoints.length
      ? activeIndex
      : validPoints.length > 0
        ? validPoints.length - 1
        : null;

  const activePoint = effectiveIndex !== null ? validPoints[effectiveIndex] : null;
  const activeCoord = effectiveIndex !== null ? coords[effectiveIndex] : null;

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (validPoints.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const clamped = Math.max(padLeft, Math.min(padLeft + innerW, relX));
    const ratio = (clamped - padLeft) / innerW;
    const idx = Math.round(ratio * (validPoints.length - 1));
    setActiveIndex(Math.max(0, Math.min(validPoints.length - 1, idx)));
  };

  const handleKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (validPoints.length === 0) return;
    const current = effectiveIndex ?? validPoints.length - 1;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveIndex(Math.max(0, current - 1));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveIndex(Math.min(validPoints.length - 1, current + 1));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveIndex(validPoints.length - 1);
    }
  };

  const gradientId = useMemo(
    () => `chart-fill-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    [title]
  );

  const trendColor = useMemo(() => {
    if (validPoints.length < 2) return accentColor;
    const first = validPoints[0].value;
    const last = validPoints[validPoints.length - 1].value;
    if (last === first) return accentColor;
    const isGood = outcomeDirection === 'lower_is_good' ? last < first : last > first;
    return isGood ? '#16a34a' : '#dc2626';
  }, [validPoints, outcomeDirection, accentColor]);

  if (validPoints.length === 0) {
    return (
      <div className="h-[240px] sm:h-[280px] w-full flex items-center justify-center rounded-xl border border-dashed border-stone-200 bg-stone-50/60 px-4 text-center">
        <p className="text-sm text-stone-500">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Live inspection readout bar */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2 px-1">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold text-stone-900 tabular-nums">
            {activePoint ? activePoint.value.toFixed(valueDecimals) : '—'}
          </span>
          <span className="text-xs font-medium text-stone-500">{unit}</span>
        </div>
        <div className="text-xs text-stone-500 tabular-nums">
          {activePoint ? (
            <span>
              Period: <strong className="font-semibold text-stone-800">{activePoint.period}</strong>
            </span>
          ) : null}
        </div>
      </div>

      {/* Measured 1:1 container so SVG text and plot dots never stretch or distort */}
      <div ref={containerRef} className="h-[240px] sm:h-[280px] w-full">
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          tabIndex={0}
          aria-label={
            ariaLabel ||
            `${title} chart in ${unit}. Use left and right arrow keys to inspect observations.`
          }
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerMove}
          onPointerLeave={() => setActiveIndex(null)}
          onKeyDown={handleKeyDown}
          className="block w-full h-full touch-none select-none cursor-crosshair rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={trendColor} stopOpacity="0.22" />
              <stop offset="100%" stopColor={trendColor} stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal gridlines & Y ticks */}
          {yTicks.map((val, idx) => {
            const range = maxVal - minVal || 1;
            const y = padTop + innerH - ((val - minVal) / range) * innerH;
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#e7e5e4"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#78716c"
                  fontSize="11"
                  fontFamily="var(--font-geist-sans), system-ui, sans-serif"
                >
                  {val.toFixed(
                    valueDecimals >= 5 ? 5 : valueDecimals > 2 ? 2 : valueDecimals === 0 ? 0 : 1
                  )}
                </text>
              </g>
            );
          })}

          {/* Area & Line */}
          {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}
          <path
            d={linePath}
            fill="none"
            stroke={trendColor}
            strokeWidth="2.2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Active vertical guide & dot */}
          {activeCoord && (
            <g>
              <line
                x1={activeCoord.x}
                y1={padTop}
                x2={activeCoord.x}
                y2={padTop + innerH}
                stroke="#a8a29e"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <circle
                cx={activeCoord.x}
                cy={activeCoord.y}
                r="4.5"
                fill="#ffffff"
                stroke={trendColor}
                strokeWidth="2.5"
              />
            </g>
          )}

          {/* X ticks */}
          {xTickIndices.map((idx) => {
            const pt = coords[idx];
            const label = validPoints[idx]?.period ?? '';
            return (
              <text
                key={idx}
                x={pt.x}
                y={height - 8}
                textAnchor={idx === 0 ? 'start' : idx === validPoints.length - 1 ? 'end' : 'middle'}
                fill="#78716c"
                fontSize="11"
                fontFamily="var(--font-geist-sans), system-ui, sans-serif"
              >
                {label}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
