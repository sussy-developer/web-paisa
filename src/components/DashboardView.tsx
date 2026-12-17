import { useEffect, useRef } from 'react';
import { animate, createScope, createTimeline, stagger } from 'animejs';
import { Plus } from 'lucide-react';
import type { Expense, TabKey } from '../types/expense';
import { BalanceAreaChart } from './BalanceAreaChart';
import { CategoryBarChart } from './CategoryBarChart';
import { WalletCardStack } from './WalletCardStack';
import { CategoryIcon } from './CategoryIcon';
import { prefersReducedMotion, triggerEmberBurst } from '../utils/cinematicFx';

interface DashboardViewProps {
  userName: string;
  expenses: Expense[];
  totalExpensesAmount: string;
  syncing: boolean;
  lastSyncNote: string;
  searchQuery?: string;
  onSyncNow: () => void;
  onAddExpense: () => void;
  onSeeAll: (tab: TabKey) => void;
  onPromptDelete: (expense: Expense) => void;
}

const AVATAR_CATS = ['food', 'shopping', 'transport'];

export function DashboardView({
  expenses,
  syncing,
  searchQuery = '',
  onSyncNow,
  onAddExpense,
  onSeeAll,
  onPromptDelete,
}: DashboardViewProps) {
  const scopedExpenses = searchQuery.trim()
    ? expenses.filter((e) => {
        const q = searchQuery.trim().toLowerCase();
        return (
          e.title.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q) ||
          e.amount.toLowerCase().includes(q)
        );
      })
    : expenses;

  const dashRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!dashRef.current || prefersReducedMotion()) return;

    const scope = createScope({ root: dashRef }).add(() => {
      createTimeline({ defaults: { ease: 'outExpo' } })
        .add('.hud-reveal', {
          translateY: [22, 0],
          scale: [0.97, 1],
          opacity: [0, 1],
          duration: 640,
          delay: stagger(70),
        });

      animate('.promo-ring-a', {
        translateY: [-6, 6],
        rotate: [-4, 6],
        duration: 4200,
        loop: true,
        alternate: true,
        ease: 'inOutSine',
      });

      animate('.promo-ring-b', {
        translateX: [-6, 6],
        scale: [0.96, 1.04],
        duration: 5100,
        loop: true,
        alternate: true,
        ease: 'inOutSine',
      });
    });

    return () => scope.revert();
  }, []);

  return (
    <div ref={dashRef} className="bento-master-grid">
      {/* Left/Center 2-Row Bento Stack */}
      <div className="bento-left-stack">
        {/* Top Wide Total Spending Area Chart */}
        <div className="hud-reveal">
          <BalanceAreaChart expenses={scopedExpenses} />
        </div>

        {/* Bottom 2-Card Split: Highlight Orange CTA Card + Vertical Bar Chart */}
        <div className="bento-bottom-split">
          {/* Bottom-Left Highlight Orange Gradient Card matching Reference */}
          <section
            className="bento-promo-card hud-reveal"
            aria-label="Quick expense action"
            style={{
              padding: '1.35rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              minHeight: 245,
            }}
          >
            {/* Subtle overlapping sculpted rings graphic matching bottom-right of reference */}
            <div
              className="promo-ring-a"
              aria-hidden="true"
              style={{
                position: 'absolute',
                right: -28,
                bottom: -24,
                width: 150,
                height: 150,
                borderRadius: '50%',
                background:
                  'radial-gradient(circle at 35% 35%, rgba(255, 196, 140, 0.25), rgba(30, 14, 7, 0.85))',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                pointerEvents: 'none',
              }}
            />
            <div
              className="promo-ring-b"
              aria-hidden="true"
              style={{
                position: 'absolute',
                right: 36,
                bottom: -48,
                width: 130,
                height: 130,
                borderRadius: '50%',
                background:
                  'radial-gradient(circle at 40% 30%, rgba(255, 160, 90, 0.2), rgba(20, 10, 5, 0.9))',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                pointerEvents: 'none',
              }}
            />

            <div style={{ position: 'relative', zIndex: 1 }}>
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.38rem',
                  fontWeight: 600,
                  lineHeight: 1.2,
                  color: '#FFFFFF',
                  marginBottom: '0.55rem',
                }}
              >
                Every Rupee
                <br />
                Tracked Live
              </h2>
              <p
                style={{
                  fontSize: '0.8rem',
                  lineHeight: 1.45,
                  color: 'rgba(255, 245, 236, 0.88)',
                  maxWidth: '24ch',
                  marginBottom: '0.9rem',
                }}
              >
                Instant offline saves synced automatically to your phone via DynamoDB.
              </p>

              {/* Stacked Category Badges matching Avatar Group */}
              <div style={{ display: 'flex', alignItems: 'center' }}>
                {AVATAR_CATS.map((cat, idx) => (
                  <div
                    key={cat}
                    style={{
                      marginLeft: idx === 0 ? 0 : -8,
                      borderRadius: '50%',
                      border: '2px solid #C85820',
                      overflow: 'hidden',
                    }}
                  >
                    <CategoryIcon category={cat} size={13} boxSize={28} />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => onSeeAll('expenses')}
                  aria-label="Browse all categories"
                  style={{
                    marginLeft: -8,
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    border: '2px solid #C85820',
                    background: '#FF6B1A',
                    color: '#FFFFFF',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                triggerEmberBurst(e.clientX || undefined, e.clientY || undefined, 'orange');
                onAddExpense();
              }}
              style={{
                position: 'relative',
                zIndex: 1,
                width: '100%',
                minHeight: 42,
                borderRadius: 999,
                border: 'none',
                background: '#FFFFFF',
                color: '#171311',
                fontFamily: 'inherit',
                fontWeight: 700,
                fontSize: '0.88rem',
                cursor: 'pointer',
                marginTop: '1rem',
                boxShadow: '0 8px 20px rgba(0, 0, 0, 0.25)',
              }}
            >
              Add Expense
            </button>
          </section>

          {/* Bottom-Center Category Spend Bar Chart matching Investments Card */}
          <div className="hud-reveal" style={{ display: 'flex', minWidth: 0 }}>
            <CategoryBarChart
              expenses={scopedExpenses}
              onOpenAnalytics={() => onSeeAll('analytics')}
            />
          </div>
        </div>
      </div>

      {/* Right Full-Height Stacked Card + Recent Transactions Panel */}
      <div className="hud-reveal" style={{ display: 'flex', minWidth: 0 }}>
        <WalletCardStack
          expenses={scopedExpenses}
          syncing={syncing}
          onAddExpense={onAddExpense}
          onSyncNow={onSyncNow}
          onViewAll={() => onSeeAll('expenses')}
          onPromptDelete={onPromptDelete}
        />
      </div>
    </div>
  );
}
