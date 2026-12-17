import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { animate, createScope, svg } from 'animejs';
import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import {
  formatRupee,
  parseNumericAmount,
  type Expense,
} from '../types/expense';
import { prefersReducedMotion } from '../utils/cinematicFx';

gsap.registerPlugin(useGSAP);

type ChartRange = '1y' | '6m' | '3m' | '1m';

const RANGE_TABS: { id: ChartRange; label: string; months: number }[] = [
  { id: '1y', label: '1 year', months: 12 },
  { id: '6m', label: '6 month', months: 6 },
  { id: '3m', label: '3 month', months: 3 },
  { id: '1m', label: '1 month', months: 1 },
];

interface DataPoint {
  label: string;
  fullDate: string;
  value: number;
  cumulative: number;
}

interface BalanceAreaChartProps {
  expenses: Expense[];
}

export function BalanceAreaChart({ expenses }: BalanceAreaChartProps) {
  const scopeRef = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState<ChartRange>('6m');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const totalSpend = useMemo(
    () => expenses.reduce((sum, e) => sum + parseNumericAmount(e.amount), 0),
    [expenses]
  );

  // Counter roll-up with GSAP
  const [displayTotal, setDisplayTotal] = useState(totalSpend);
  const counterRef = useRef({ val: totalSpend });

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: reduce)', () => {
        counterRef.current.val = totalSpend;
        setDisplayTotal(totalSpend);
      });
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.to(counterRef.current, {
          val: totalSpend,
          duration: 0.7,
          ease: 'power3.out',
          onUpdate: () => setDisplayTotal(counterRef.current.val),
        });
      });
    },
    { scope: scopeRef, dependencies: [totalSpend] }
  );

  // Build real timeline series grouped across the selected timeframe
  const { points, maxVal, avgVal } = useMemo(() => {
    const activeTab = RANGE_TABS.find((t) => t.id === range) || RANGE_TABS[1];
    const now = new Date();
    const bucketCount = range === '1m' ? 10 : activeTab.months === 3 ? 9 : activeTab.months === 6 ? 12 : 12;

    const buckets: DataPoint[] = [];
    for (let i = bucketCount - 1; i >= 0; i--) {
      const d = new Date(now);
      if (range === '1m') {
        d.setDate(now.getDate() - i * 3);
      } else if (range === '3m') {
        d.setDate(now.getDate() - i * 10);
      } else if (range === '6m') {
        d.setDate(now.getDate() - i * 15);
      } else {
        d.setMonth(now.getMonth() - i);
      }

      const label =
        range === '1y'
          ? d.toLocaleDateString('en-US', { month: 'short' })
          : d.toLocaleDateString('en-US', { day: '2-digit', month: 'short' });

      const fullDate = d.toLocaleDateString('en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

      buckets.push({
        label,
        fullDate,
        value: 0,
        cumulative: 0,
      });
    }

    // Map real expenses into nearest bucket
    expenses.forEach((exp) => {
      const amt = parseNumericAmount(exp.amount);
      if (amt <= 0) return;
      const parsed = new Date(exp.date);
      if (isNaN(parsed.getTime())) {
        buckets[buckets.length - 1].value += amt;
        return;
      }

      // Compute days difference from now
      const diffDays = Math.max(0, Math.floor((now.getTime() - parsed.getTime()) / 86400000));
      const spanDays = range === '1m' ? 30 : range === '3m' ? 90 : range === '6m' ? 180 : 365;
      if (diffDays <= spanDays) {
        const ratio = 1 - diffDays / Math.max(spanDays, 1);
        const idx = Math.min(bucketCount - 1, Math.max(0, Math.round(ratio * (bucketCount - 1))));
        buckets[idx].value += amt;
      }
    });

    let running = 0;
    buckets.forEach((b) => {
      running += b.value;
      b.cumulative = running;
    });

    const peak = Math.max(...buckets.map((b) => b.value), 100);
    const totalInWindow = buckets.reduce((s, b) => s + b.value, 0);
    return {
      points: buckets,
      maxVal: peak * 1.25,
      avgVal: buckets.length > 0 ? totalInWindow / buckets.length : 0,
    };
  }, [expenses, range]);

  // SVG coordinate projection
  const W = 680;
  const H = 195;
  const PAD_LEFT = 14;
  const PAD_RIGHT = 52;
  const PAD_TOP = 26;
  const PAD_BOTTOM = 16;
  const plotW = W - PAD_LEFT - PAD_RIGHT;
  const plotH = H - PAD_TOP - PAD_BOTTOM;

  const coords = useMemo(() => {
    return points.map((p, i) => {
      const x =
        points.length > 1
          ? PAD_LEFT + (i / (points.length - 1)) * plotW
          : PAD_LEFT + plotW / 2;
      const y = PAD_TOP + plotH - (p.value / maxVal) * plotH;
      return { x, y, ...p };
    });
  }, [points, maxVal, plotW, plotH]);

  const { linePath, areaPath } = useMemo(() => {
    if (coords.length === 0) return { linePath: '', areaPath: '' };
    const line = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const last = coords[coords.length - 1];
    const first = coords[0];
    const bottomY = PAD_TOP + plotH;
    const area = `${line} L ${last.x.toFixed(1)} ${bottomY} L ${first.x.toFixed(1)} ${bottomY} Z`;
    return { linePath: line, areaPath: area };
  }, [coords, plotH]);

  // Anime.js laser-trace SVG draw + glowing active beacon sonar pulse
  useEffect(() => {
    if (!scopeRef.current || prefersReducedMotion()) return;

    const scope = createScope({ root: scopeRef }).add(() => {
      if (linePath) {
        animate(svg.createDrawable('.area-stroke-drawable'), {
          draw: ['0 0', '0 1'],
          duration: 920,
          ease: 'outExpo',
        });
      }

      animate('.area-fill-surface', {
        opacity: [0, 1],
        duration: 720,
        delay: 140,
        ease: 'outQuad',
      });

      animate('.active-beacon-halo', {
        scale: [0.85, 1.45],
        opacity: [0.65, 0.08],
        duration: 1600,
        loop: true,
        alternate: true,
        ease: 'inOutSine',
      });
    });

    return () => scope.revert();
  }, [range, linePath]);

  // Default highlight index is the peak or last point with data
  const defaultActiveIndex = useMemo(() => {
    let bestIdx = coords.length - 1;
    let bestVal = -1;
    coords.forEach((c, idx) => {
      if (c.value >= bestVal && c.value > 0) {
        bestVal = c.value;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }, [coords]);

  const activeIndex = hoveredIndex ?? defaultActiveIndex;
  const activePoint = coords[activeIndex] || coords[coords.length - 1];

  const yAxisTicks = [maxVal, maxVal * 0.66, maxVal * 0.33, 0].map((v) =>
    v >= 1000 ? `₹${(v / 1000).toFixed(1)}k` : `₹${Math.round(v)}`
  );

  // Choose ~6 clean x-axis tick labels
  const xTickIndices = useMemo(() => {
    if (points.length <= 6) return points.map((_, i) => i);
    return [0, 2, 4, 6, 8, points.length - 1].filter((i) => i < points.length);
  }, [points]);

  return (
    <section
      ref={scopeRef}
      className="bento-card-warm"
      aria-label="Total Spending Timeline"
      style={{
        padding: '1.35rem 1.45rem 1.2rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
      }}
    >
      {/* Header Row */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '0.85rem',
        }}
      >
        <div>
          <p style={{ fontSize: '0.92rem', fontWeight: 500, color: 'var(--ink-secondary)' }}>
            Total Spending
          </p>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.65rem', marginTop: '0.2rem' }}>
            <span
              className="num-tabular"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(1.7rem, 2.8vw, 2.15rem)',
                fontWeight: 600,
                letterSpacing: '-0.025em',
              }}
            >
              {formatRupee(displayTotal)}
            </span>
            <span
              className="num-tabular"
              style={{
                fontSize: '0.8rem',
                fontWeight: 600,
                color: 'var(--emerald)',
              }}
            >
              ↑ {expenses.length} entries
            </span>
          </div>
        </div>

        {/* Range Switcher Pills */}
        <div
          role="tablist"
          aria-label="Chart range"
          className="range-tabs-compact"
        >
          {RANGE_TABS.map((t) => {
            const active = t.id === range;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setRange(t.id);
                  setHoveredIndex(null);
                }}
                style={{
                  position: 'relative',
                  padding: '0.35rem 0.78rem',
                  borderRadius: 999,
                  border: 'none',
                  background: 'transparent',
                  color: active ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                  fontSize: '0.78rem',
                  fontWeight: active ? 600 : 500,
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                }}
              >
                {active && (
                  <motion.span
                    layoutId="balance-range-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: 999,
                      background: 'var(--surface-panel)',
                      border: '1px solid var(--border-strong)',
                      zIndex: 0,
                    }}
                  />
                )}
                <span style={{ position: 'relative', zIndex: 1 }}>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive SVG Area Graph */}
      <div style={{ position: 'relative', width: '100%' }}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
          role="img"
          aria-label="Expense curve over selected period"
        >
          <defs>
            <linearGradient id="emberAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FF7A2E" stopOpacity="0.62" />
              <stop offset="60%" stopColor="#B84919" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#1A1412" stopOpacity="0.02" />
            </linearGradient>
            <filter id="dotGlow" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle horizontal reference grid + Right Y-Axis ticks */}
          {[0, 0.33, 0.66, 1].map((frac, idx) => {
            const y = PAD_TOP + plotH * frac;
            return (
              <g key={idx}>
                <line
                  x1={PAD_LEFT}
                  y1={y}
                  x2={W - PAD_RIGHT}
                  y2={y}
                  stroke="var(--chart-grid)"
                  strokeDasharray="3 4"
                />
                <text
                  x={W - 44}
                  y={y + 4}
                  fill="var(--ink-muted)"
                  fontSize="10.5"
                  fontFamily="Manrope, sans-serif"
                >
                  {yAxisTicks[idx]}
                </text>
              </g>
            );
          })}

          {/* Warm Orange Gradient Fill + Crisp Line */}
          {areaPath && (
            <path d={areaPath} fill="url(#emberAreaGrad)" className="area-fill-surface" />
          )}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="var(--chart-line)"
              strokeWidth="2.2"
              strokeLinejoin="round"
              strokeLinecap="round"
              className="area-stroke-drawable"
            />
          )}

          {/* Active point vertical hairline & glowing marker */}
          {activePoint && (
            <g>
              <line
                x1={activePoint.x}
                y1={activePoint.y}
                x2={activePoint.x}
                y2={PAD_TOP + plotH}
                stroke="var(--border-strong)"
                strokeDasharray="3 3"
              />
              <circle
                className="active-beacon-halo"
                cx={activePoint.x}
                cy={activePoint.y}
                r="11"
                fill="none"
                stroke="var(--accent)"
                style={{ transformOrigin: `${activePoint.x}px ${activePoint.y}px` }}
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r="5.5"
                fill="var(--chart-line)"
                filter="url(#dotGlow)"
              />
            </g>
          )}

          {/* Invisible wide hover hit columns for smooth snapping */}
          {coords.map((c, idx) => {
            const colWidth = plotW / Math.max(coords.length, 1);
            return (
              <rect
                key={idx}
                x={c.x - colWidth / 2}
                y={PAD_TOP}
                width={colWidth}
                height={plotH}
                fill="transparent"
                style={{ cursor: 'crosshair' }}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                onClick={() => setHoveredIndex(idx)}
              />
            );
          })}
        </svg>

        {/* White Floating Callout Pill matching Reference Screenshot */}
        {activePoint && (
          <motion.div
            animate={{
              left: `clamp(20%, ${(activePoint.x / W) * 100}%, 78%)`,
              top: `max(4px, ${(activePoint.y / H) * 100 - 26}%)`,
            }}
            transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.5 }}
            style={{
              position: 'absolute',
              transform: 'translate(-50%, -45%)',
              background: 'var(--chart-tooltip-bg)',
              color: 'var(--chart-tooltip-ink)',
              borderRadius: 12,
              padding: '0.45rem 0.72rem',
              boxShadow: '0 10px 26px rgba(0, 0, 0, 0.25)',
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                fontSize: '0.68rem',
                color: 'var(--chart-tooltip-muted)',
                fontWeight: 600,
              }}
            >
              <span>{activePoint.fullDate}</span>
              <ArrowUpRight size={11} />
            </div>
            <div
              className="num-tabular"
              style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--chart-tooltip-ink)' }}
            >
              {formatRupee(activePoint.value)}
            </div>
          </motion.div>
        )}
      </div>

      {/* Glowing Emerald Timeline Progress Bar + X-Axis Labels */}
      <div>
        <div
          style={{
            position: 'relative',
            height: 4,
            borderRadius: 999,
            background: 'var(--border-hairline)',
            marginBottom: '0.55rem',
            marginRight: '2.6rem',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: '18%',
              width: `${Math.max(18, Math.min(72, ((activeIndex + 1) / Math.max(coords.length, 1)) * 68))}%`,
              height: '100%',
              borderRadius: 999,
              background: 'linear-gradient(90deg, rgba(43,212,136,0.2), #2BD488)',
              transition: 'width 220ms ease',
            }}
          />
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.73rem',
            color: 'var(--ink-secondary)',
            paddingRight: '2.6rem',
          }}
        >
          {xTickIndices.map((idx) => (
            <span key={idx}>{points[idx]?.label}</span>
          ))}
        </div>
      </div>

      {/* Bottom Metric & Legend Row */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          paddingTop: '0.25rem',
          fontSize: '0.78rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
          <span style={{ color: 'var(--ink-secondary)' }}>Average spend cadence</span>
          <strong className="num-tabular" style={{ fontWeight: 700, color: 'var(--ink-primary)' }}>
            {formatRupee(avgVal)}
          </strong>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: 'var(--ink-secondary)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <span style={{ width: 9, height: 9, borderRadius: 3, background: 'var(--chart-line)' }} />
            Period spend
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <span style={{ width: 9, height: 9, borderRadius: 3, background: 'var(--emerald)' }} />
            Active window
          </span>
        </div>
      </div>
    </section>
  );
}
