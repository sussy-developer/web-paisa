import { useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { motion } from 'motion/react';
import {
  computeAnalyticsBreakdown,
  formatCurrentMonthTitle,
  type Expense,
  type TimeRange,
} from '../types/expense';

gsap.registerPlugin(useGSAP);

interface AnalyticsViewProps {
  expenses: Expense[];
}

const TIME_RANGES: { id: TimeRange; label: string }[] = [
  { id: 'month', label: 'This month' },
  { id: 'year', label: 'This year' },
  { id: 'all', label: 'All time' },
];

export function AnalyticsView({ expenses }: AnalyticsViewProps) {
  const scopeRef = useRef<HTMLDivElement>(null);
  const [timeRange, setTimeRange] = useState<TimeRange>('all');
  const [activeCat, setActiveCat] = useState<string | null>(null);

  const { total, formattedTotal, breakdown } = useMemo(
    () => computeAnalyticsBreakdown(expenses, timeRange),
    [expenses, timeRange]
  );

  const radius = 84;
  const circumference = 2 * Math.PI * radius;

  const segments = useMemo(() => {
    if (total <= 0) return [];
    let cumulative = 0;
    return breakdown.map((item) => {
      const fraction = item.amount / total;
      const strokeLength = Math.max(fraction * circumference - 3.5, 2);
      const offset = -cumulative * circumference;
      cumulative += fraction;
      return { ...item, strokeLength, offset };
    });
  }, [breakdown, total, circumference]);

  // GSAP precision SVG donut reveal whenever timeRange or segment count changes
  useGSAP(
    () => {
      if (segments.length === 0) return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.donut-segment', {
          strokeDasharray: `0 ${circumference}`,
          duration: 0.72,
          stagger: 0.055,
          ease: 'power3.out',
          clearProps: 'strokeDasharray',
        });
      });
    },
    { scope: scopeRef, dependencies: [timeRange, segments.length] }
  );

  const focusedSegment = breakdown.find((b) => b.categoryKey === activeCat) || null;

  return (
    <div ref={scopeRef} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <header
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '1rem',
        }}
      >
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 600 }}>
            Spending analytics
          </h1>
          <p style={{ color: 'var(--ink-secondary)', fontSize: '0.88rem', marginTop: '0.15rem' }}>
            {timeRange === 'month'
              ? formatCurrentMonthTitle()
              : timeRange === 'year'
                ? `${new Date().getFullYear()} allocation`
                : 'Cumulative category distribution'}
          </p>
        </div>

        {/* Shared-element Time Period Switcher */}
        <div
          role="tablist"
          aria-label="Analytics time range"
          style={{
            display: 'inline-flex',
            padding: '0.25rem',
            borderRadius: 10,
            background: 'var(--surface-input)',
            border: '1px solid var(--border-hairline)',
            gap: '0.2rem',
          }}
        >
          {TIME_RANGES.map((tab) => {
            const active = tab.id === timeRange;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTimeRange(tab.id)}
                style={{
                  position: 'relative',
                  padding: '0.42rem 0.9rem',
                  borderRadius: 8,
                  border: 'none',
                  background: 'transparent',
                  color: active ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                  fontWeight: 600,
                  fontSize: '0.84rem',
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                }}
              >
                {active && (
                  <motion.span
                    layoutId="analytics-range-pill"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: 8,
                      background: 'var(--surface-elevated)',
                      border: '1px solid var(--border-strong)',
                      zIndex: 0,
                    }}
                  />
                )}
                <span style={{ position: 'relative', zIndex: 1 }}>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
          gap: '1.25rem',
          alignItems: 'start',
        }}
      >
        {/* Ring Chart Surface */}
        <section
          className="ledger-panel-accent"
          style={{
            padding: '1.8rem 1.5rem',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          <div style={{ position: 'relative', width: 'min(224px, 100%)', aspectRatio: '1 / 1' }}>
            <svg
              viewBox="0 0 220 220"
              style={{ width: '100%', height: '100%', display: 'block' }}
              role="img"
              aria-label="Expense category share donut chart"
            >
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="transparent"
                stroke="rgba(255,255,255,0.06)"
                strokeWidth="20"
              />
              {segments.map((seg) => {
                const isFocused = activeCat === seg.categoryKey;
                return (
                  <circle
                    key={`${timeRange}-${seg.categoryKey}`}
                    className="donut-segment"
                    cx="110"
                    cy="110"
                    r={radius}
                    fill="transparent"
                    stroke={seg.color}
                    strokeWidth={isFocused ? 26 : 20}
                    strokeLinecap="round"
                    strokeDasharray={`${seg.strokeLength} ${circumference}`}
                    strokeDashoffset={seg.offset}
                    transform="rotate(-90 110 110)"
                    style={{
                      transition: 'stroke-width 180ms ease, opacity 180ms ease',
                      opacity: activeCat && !isFocused ? 0.35 : 1,
                      cursor: 'pointer',
                    }}
                    onMouseEnter={() => setActiveCat(seg.categoryKey)}
                    onMouseLeave={() => setActiveCat(null)}
                    onClick={() =>
                      setActiveCat((prev) => (prev === seg.categoryKey ? null : seg.categoryKey))
                    }
                  />
                );
              })}
            </svg>

            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                pointerEvents: 'none',
                textAlign: 'center',
                padding: '1rem',
              }}
            >
              <span style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)', fontWeight: 500 }}>
                {focusedSegment ? focusedSegment.label : 'Period total'}
              </span>
              <span
                className="num-tabular"
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.4rem',
                  fontWeight: 600,
                  marginTop: '0.15rem',
                }}
              >
                {focusedSegment ? focusedSegment.formattedAmount : formattedTotal}
              </span>
              {focusedSegment && (
                <span
                  className="num-tabular"
                  style={{ fontSize: '0.8rem', color: 'var(--accent)', fontWeight: 600 }}
                >
                  {focusedSegment.percentage}% share
                </span>
              )}
            </div>
          </div>

          <p style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)', textAlign: 'center' }}>
            {breakdown.length > 0
              ? 'Hover or focus any category row to isolate its slice.'
              : 'Record expenses to populate spending distribution.'}
          </p>
        </section>

        {/* Ranked Category Breakdown */}
        <section className="ledger-panel" style={{ overflow: 'hidden' }}>
          <div
            style={{
              padding: '1rem 1.2rem',
              borderBottom: '1px solid var(--border-hairline)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <h2 style={{ fontSize: '0.96rem', fontWeight: 700 }}>Category breakdown</h2>
            <span style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
              {breakdown.length} active
            </span>
          </div>

          {breakdown.length === 0 ? (
            <p style={{ color: 'var(--ink-secondary)', fontSize: '0.88rem', padding: '1.8rem 1.2rem' }}>
              No expenses recorded in this time window.
            </p>
          ) : (
            <ul style={{ listStyle: 'none' }}>
              {breakdown.map((cat) => {
                const isFocused = activeCat === cat.categoryKey;
                return (
                  <li
                    key={cat.categoryKey}
                    tabIndex={0}
                    onMouseEnter={() => setActiveCat(cat.categoryKey)}
                    onMouseLeave={() => setActiveCat(null)}
                    onFocus={() => setActiveCat(cat.categoryKey)}
                    onBlur={() => setActiveCat(null)}
                    style={{
                      padding: '0.85rem 1.2rem',
                      borderBottom: '1px solid var(--border-hairline)',
                      background: isFocused ? 'var(--surface-hover)' : 'transparent',
                      transition: 'background-color 140ms ease',
                      outline: 'none',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '0.45rem',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                        <span
                          style={{
                            width: 9,
                            height: 9,
                            borderRadius: 999,
                            background: cat.color,
                          }}
                        />
                        <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>{cat.label}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <span className="num-tabular" style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                          {cat.formattedAmount}
                        </span>
                        <span
                          className="num-tabular"
                          style={{
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            color: 'var(--ink-secondary)',
                            minWidth: 36,
                            textAlign: 'right',
                          }}
                        >
                          {cat.percentage}%
                        </span>
                      </div>
                    </div>

                    <div
                      style={{
                        height: 5,
                        borderRadius: 999,
                        background: 'var(--surface-elevated)',
                        overflow: 'hidden',
                      }}
                    >
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${cat.percentage}%` }}
                        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                        style={{
                          height: '100%',
                          borderRadius: 999,
                          background: cat.color,
                        }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
