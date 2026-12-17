import { useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ArrowUpDown, ChevronDown } from 'lucide-react';
import {
  computeAnalyticsBreakdown,
  type Expense,
  type TimeRange,
} from '../types/expense';

gsap.registerPlugin(useGSAP);

interface CategoryBarChartProps {
  expenses: Expense[];
  onOpenAnalytics: () => void;
}

export function CategoryBarChart({
  expenses,
  onOpenAnalytics,
}: CategoryBarChartProps) {
  const scopeRef = useRef<HTMLDivElement>(null);
  const [timeRange, setTimeRange] = useState<TimeRange>('all');
  const [sortDesc, setSortDesc] = useState(true);

  const { formattedTotal, breakdown } = useMemo(
    () => computeAnalyticsBreakdown(expenses, timeRange),
    [expenses, timeRange]
  );

  // Prepare 6 pillar columns (pad cleanly if fewer than 6 active categories so layout matches screenshot grid)
  const bars = useMemo(() => {
    const ordered = sortDesc ? [...breakdown] : [...breakdown].reverse();
    const topSix = ordered.slice(0, 6);
    if (topSix.length === 0) {
      return ['Food', 'Shop', 'Travel', 'Bills', 'Health', 'Other'].map((lbl) => ({
        label: lbl,
        amount: 0,
        formatted: '₹0',
        heightPct: 24,
        isPeak: false,
      }));
    }

    const peakVal = Math.max(...topSix.map((b) => b.amount), 1);
    return topSix.map((item) => {
      const ratio = item.amount / peakVal;
      return {
        label: item.label.split(' ')[0],
        amount: item.amount,
        formatted:
          item.amount >= 1000
            ? `₹${(item.amount / 1000).toFixed(1)}k`
            : `₹${Math.round(item.amount)}`,
        heightPct: Math.max(24, Math.round(ratio * 100)),
        isPeak: item.amount === peakVal && peakVal > 0,
      };
    });
  }, [breakdown, sortDesc]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.bento-pillar', {
          scaleY: 0.15,
          opacity: 0.35,
          duration: 0.55,
          stagger: 0.055,
          ease: 'power3.out',
          transformOrigin: 'bottom center',
          clearProps: 'transform,opacity',
        });
      });
    },
    { scope: scopeRef, dependencies: [timeRange, sortDesc, bars.length] }
  );

  const cycleRange = () => {
    setTimeRange((prev) =>
      prev === 'all' ? 'month' : prev === 'month' ? 'year' : 'all'
    );
  };

  return (
    <section
      ref={scopeRef}
      className="bento-card"
      aria-label="Category Spend Pillars"
      style={{
        width: '100%',
        padding: '1.25rem 1.35rem',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '1rem',
      }}
    >
      {/* Top Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '0.65rem',
        }}
      >
        <div>
          <p style={{ fontSize: '0.92rem', fontWeight: 500, color: 'var(--ink-secondary)' }}>
            Category Spend
          </p>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginTop: '0.2rem' }}>
            <span
              className="num-tabular"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.35rem',
                fontWeight: 600,
              }}
            >
              {formattedTotal}
            </span>
            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--emerald)' }}>
              {breakdown.length} active
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <button
            type="button"
            className="btn-secondary"
            style={{ minHeight: 32, padding: '0.25rem 0.7rem', fontSize: '0.76rem' }}
            onClick={() => setSortDesc((s) => !s)}
          >
            Sort
            <ArrowUpDown size={12} />
          </button>

          <button
            type="button"
            className="btn-secondary"
            style={{ minHeight: 32, padding: '0.25rem 0.75rem', fontSize: '0.76rem' }}
            onClick={cycleRange}
          >
            {timeRange === 'month' ? 'Month' : timeRange === 'year' ? 'Year' : 'All'}
            <ChevronDown size={13} />
          </button>
        </div>
      </div>

      {/* 6 Vertical Pillars with Highlighted Emerald Peak */}
      <div
        onClick={onOpenAnalytics}
        title="Click to inspect full breakdown"
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))`,
          gap: '0.55rem',
          alignItems: 'end',
          height: 158,
          paddingTop: '1.5rem',
          cursor: 'pointer',
        }}
      >
        {bars.map((bar, idx) => (
          <div
            key={`${bar.label}-${idx}`}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'flex-end',
              height: '100%',
              minWidth: 0,
              gap: '0.42rem',
            }}
          >
            {/* Floating value label or glowing green pill */}
            <span
              className="num-tabular"
              style={
                bar.isPeak
                  ? {
                      padding: '0.18rem 0.5rem',
                      borderRadius: 999,
                      background: 'var(--emerald)',
                      color: '#FFFFFF',
                      fontSize: '0.71rem',
                      fontWeight: 700,
                      boxShadow: '0 4px 16px rgba(43, 212, 136, 0.35)',
                    }
                  : {
                      fontSize: '0.71rem',
                      color: 'var(--ink-secondary)',
                      fontWeight: 500,
                    }
              }
            >
              {bar.formatted}
            </span>

            {/* Vertical Rounded-Top Pillar */}
            <div
              className="bento-pillar"
              style={{
                width: '100%',
                height: `${bar.heightPct}%`,
                minHeight: 24,
                borderRadius: '10px 10px 6px 6px',
                borderTop: bar.isPeak
                  ? '2px solid #74F2B7'
                  : '1.5px solid rgba(255, 132, 62, 0.42)',
                background: bar.isPeak
                  ? 'linear-gradient(180deg, rgba(43, 212, 136, 0.92) 0%, rgba(16, 72, 48, 0.45) 100%)'
                  : 'linear-gradient(180deg, rgba(222, 88, 18, 0.38) 0%, rgba(222, 88, 18, 0.1) 100%)',
              }}
            />

            <span
              style={{
                fontSize: '0.68rem',
                color: bar.isPeak ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                fontWeight: bar.isPeak ? 600 : 500,
                whiteSpace: 'nowrap',
                maxWidth: '100%',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {bar.label}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
