import { useMemo, useState } from 'react';
import {
  computeAnalyticsBreakdown,
  formatCurrentMonthTitle,
  type Expense,
  type TimeRange,
} from '../types/expense';

interface AnalyticsViewProps {
  expenses: Expense[];
}

const TIME_RANGES: { id: TimeRange; label: string }[] = [
  { id: 'month', label: 'Monthly' },
  { id: 'year', label: 'Yearly' },
  { id: 'all', label: 'All Time' },
];

export function AnalyticsView({ expenses }: AnalyticsViewProps) {
  const [timeRange, setTimeRange] = useState<TimeRange>('all');
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);

  const { total, formattedTotal, breakdown } = useMemo(
    () => computeAnalyticsBreakdown(expenses, timeRange),
    [expenses, timeRange]
  );

  // Build SVG Donut segments
  const radius = 84;
  const circumference = 2 * Math.PI * radius;

  const segments = useMemo(() => {
    if (total <= 0) return [];
    let cumulativeFraction = 0;
    return breakdown.map((item) => {
      const fraction = item.amount / total;
      const strokeLength = Math.max(fraction * circumference - 3, 2);
      const offset = -cumulativeFraction * circumference;
      cumulativeFraction += fraction;
      return {
        ...item,
        strokeLength,
        offset,
      };
    });
  }, [breakdown, total, circumference]);

  const activeSegment = breakdown.find((b) => b.categoryKey === hoveredCat) || null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
      <header
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Analytics</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
            {timeRange === 'month'
              ? formatCurrentMonthTitle()
              : timeRange === 'year'
                ? `${new Date().getFullYear()} Summary`
                : 'All-Time Category Breakdown'}
          </p>
        </div>

        {/* Liquid Glass Time Range Tabs matching Mobile */}
        <div
          role="tablist"
          aria-label="Analytics time range"
          style={{
            display: 'inline-flex',
            padding: '0.3rem',
            borderRadius: 999,
            background: 'rgba(24, 24, 27, 0.78)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            backdropFilter: 'blur(16px)',
            gap: '0.25rem',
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
                  padding: '0.48rem 1rem',
                  borderRadius: 999,
                  border: 'none',
                  background: active
                    ? 'linear-gradient(135deg, #FFA01C, #FF5500)'
                    : 'transparent',
                  color: active ? '#FFFFFF' : 'var(--text-muted)',
                  fontWeight: 700,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: '1.25rem',
          alignItems: 'start',
        }}
      >
        {/* Interactive Donut Chart Card */}
        <section
          className="glass-card-orange"
          style={{
            padding: '1.75rem',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          <div style={{ position: 'relative', width: 224, height: 224 }}>
            <svg viewBox="0 0 220 220" width="224" height="224" role="img" aria-label="Expense Breakdown Donut Chart">
              {/* Background Ring */}
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="transparent"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="22"
              />
              {segments.map((seg) => {
                const isHovered = hoveredCat === seg.categoryKey;
                return (
                  <circle
                    key={seg.categoryKey}
                    cx="110"
                    cy="110"
                    r={radius}
                    fill="transparent"
                    stroke={seg.color}
                    strokeWidth={isHovered ? 28 : 22}
                    strokeLinecap="round"
                    strokeDasharray={`${seg.strokeLength} ${circumference}`}
                    strokeDashoffset={seg.offset}
                    transform="rotate(-90 110 110)"
                    style={{
                      transition: 'stroke-width 200ms ease, opacity 200ms ease',
                      opacity: hoveredCat && !isHovered ? 0.45 : 1,
                      cursor: 'pointer',
                    }}
                    onMouseEnter={() => setHoveredCat(seg.categoryKey)}
                    onMouseLeave={() => setHoveredCat(null)}
                  />
                );
              })}
            </svg>

            {/* Center Label */}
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
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                {activeSegment ? activeSegment.label : 'Total Spend'}
              </span>
              <span style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '0.15rem' }}>
                {activeSegment ? activeSegment.formattedAmount : formattedTotal}
              </span>
              {activeSegment && (
                <span style={{ fontSize: '0.8rem', color: '#FFA01C', fontWeight: 700 }}>
                  {activeSegment.percentage}%
                </span>
              )}
            </div>
          </div>

          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', textAlign: 'center' }}>
            {breakdown.length > 0
              ? 'Hover any segment or category row to inspect spend share.'
              : 'Add expenses to visualize spending distribution.'}
          </p>
        </section>

        {/* Category Breakdown List */}
        <section className="glass-card" style={{ padding: '1.5rem' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>
            Category Breakdown
          </h2>

          {breakdown.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', padding: '1.5rem 0' }}>
              No category data found for this period.
            </p>
          ) : (
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {breakdown.map((cat) => (
                <li
                  key={cat.categoryKey}
                  onMouseEnter={() => setHoveredCat(cat.categoryKey)}
                  onMouseLeave={() => setHoveredCat(null)}
                  style={{
                    padding: '0.75rem 0.9rem',
                    borderRadius: 14,
                    background:
                      hoveredCat === cat.categoryKey
                        ? 'rgba(255, 94, 30, 0.1)'
                        : 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    transition: 'background 150ms ease',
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
                          width: 10,
                          height: 10,
                          borderRadius: 999,
                          background: cat.color,
                        }}
                      />
                      <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>{cat.label}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                        {cat.formattedAmount}
                      </span>
                      <span
                        style={{
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          color: '#FFA01C',
                          minWidth: 34,
                          textAlign: 'right',
                        }}
                      >
                        {cat.percentage}%
                      </span>
                    </div>
                  </div>

                  {/* Progress Track */}
                  <div
                    style={{
                      height: 6,
                      borderRadius: 999,
                      background: 'rgba(255, 255, 255, 0.07)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${cat.percentage}%`,
                        borderRadius: 999,
                        background: cat.color,
                        transition: 'width 350ms ease',
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
