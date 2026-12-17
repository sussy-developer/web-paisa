import { useRef } from 'react';
import { animate } from 'animejs';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  computeAnalyticsBreakdown,
  formatRupee,
  parseNumericAmount,
  type Expense,
} from '../types/expense';
import { CategoryIcon } from './CategoryIcon';
import { prefersReducedMotion, triggerEmberBurst } from '../utils/cinematicFx';

interface WalletCardStackProps {
  expenses: Expense[];
  syncing: boolean;
  onAddExpense: () => void;
  onSyncNow: () => void;
  onViewAll: () => void;
  onPromptDelete: (expense: Expense) => void;
}

export function WalletCardStack({
  expenses,
  syncing,
  onAddExpense,
  onSyncNow,
  onViewAll,
  onPromptDelete,
}: WalletCardStackProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);

  const { total, breakdown } = computeAnalyticsBreakdown(expenses, 'all');
  const recentFour = expenses.slice(0, 4);

  const backCardTwo = breakdown[1] || { label: 'Shopping', formattedAmount: '₹0.00' };
  const backCardOne = breakdown[0] || { label: 'Food & Dining', formattedAmount: '₹0.00' };

  const fireSheenSweep = () => {
    if (!sheenRef.current || prefersReducedMotion()) return;
    animate(sheenRef.current, {
      translateX: ['-120%', '220%'],
      opacity: [0, 0.75, 0],
      duration: 780,
      ease: 'inOutQuart',
    });
  };

  const handleCardMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!cardRef.current || prefersReducedMotion() || e.pointerType !== 'mouse') return;
    const rect = cardRef.current.getBoundingClientRect();
    const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -9;
    const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 11;
    animate(cardRef.current, {
      rotateX: rx,
      rotateY: ry,
      scale: 1.015,
      duration: 240,
      ease: 'outQuad',
    });
  };

  const handleCardLeave = () => {
    if (!cardRef.current || prefersReducedMotion()) return;
    animate(cardRef.current, {
      rotateX: 0,
      rotateY: 0,
      scale: 1,
      duration: 460,
      ease: 'outElastic(1, 0.65)',
    });
  };

  return (
    <aside
      className="bento-right-panel"
      aria-label="Cards and Recent Transactions"
      style={{
        width: '100%',
        padding: '1.3rem',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '1.25rem',
      }}
    >
      {/* Top Wallet Header */}
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem',
          }}
        >
          <h2 style={{ fontSize: '1.05rem', fontWeight: 600 }}>My cards</h2>
          <button
            type="button"
            onClick={onAddExpense}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
              padding: '0.34rem 0.8rem',
              borderRadius: 999,
              border: '1px solid var(--border-strong)',
              background: 'var(--surface-pill)',
              color: 'var(--ink-primary)',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer',
              backdropFilter: 'blur(8px)',
            }}
          >
            <Plus size={13} />
            Add new
          </button>
        </div>

        {/* Stacked Notched Glass Cards (Exact Reference Hierarchy) */}
        <div style={{ display: 'flex', flexDirection: 'column', marginBottom: '0.95rem' }}>
          {/* Peek Card #3 */}
          <div
            style={{
              marginInline: '14px',
              padding: '0.52rem 0.9rem 0.95rem',
              marginBottom: '-16px',
              borderRadius: '16px 16px 0 0',
              background: 'var(--glass-peek-bg)',
              backdropFilter: 'blur(16px) saturate(170%)',
              border: '1px solid var(--glass-border)',
              boxShadow: 'inset 0 1px 0 var(--glass-specular)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.75rem',
              color: 'var(--glass-peek-ink)',
            }}
          >
            <span style={{ fontWeight: 700, letterSpacing: '0.03em' }}>
              {backCardTwo.label.split(' ')[0].toUpperCase()}
            </span>
            <span className="num-tabular" style={{ fontWeight: 600 }}>
              {backCardTwo.formattedAmount}
            </span>
          </div>

          {/* Peek Card #2 */}
          <div
            style={{
              marginInline: '6px',
              padding: '0.55rem 0.95rem 1rem',
              marginBottom: '-16px',
              borderRadius: '16px 16px 0 0',
              background: 'var(--glass-peek-bg)',
              backdropFilter: 'blur(18px) saturate(175%)',
              border: '1px solid var(--glass-border)',
              boxShadow: 'inset 0 1px 0 var(--glass-specular)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.76rem',
              color: 'var(--glass-peek-ink)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#EA4335' }} />
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  background: '#FBBC05',
                  marginLeft: -7,
                  opacity: 0.9,
                }}
              />
              <span style={{ fontWeight: 600 }}>{backCardOne.label.split(' ')[0]}</span>
            </div>
            <span className="num-tabular" style={{ fontWeight: 600 }}>
              {backCardOne.formattedAmount}
            </span>
          </div>

          {/* Front Primary Frosted Obsidian Card (Interactive Holographic Tilt + Sheen) */}
          <div
            ref={cardRef}
            onPointerEnter={fireSheenSweep}
            onPointerMove={handleCardMove}
            onPointerLeave={handleCardLeave}
            onClick={fireSheenSweep}
            style={{
              position: 'relative',
              zIndex: 2,
              overflow: 'hidden',
              borderRadius: 18,
              padding: '1.15rem 1.2rem',
              background:
                'linear-gradient(150deg, rgba(44, 33, 27, 0.94) 0%, rgba(20, 16, 15, 0.97) 100%)',
              border: '1px solid rgba(255, 255, 255, 0.16)',
              boxShadow: '0 14px 30px rgba(0, 0, 0, 0.45)',
              transformStyle: 'preserve-3d',
              transform: 'perspective(850px)',
              cursor: 'pointer',
            }}
          >
            {/* Diagonal Anime.js specular sheen streak */}
            <div
              ref={sheenRef}
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: '-40%',
                left: 0,
                width: '48%',
                height: '190%',
                background:
                  'linear-gradient(105deg, transparent 15%, rgba(255, 232, 210, 0.22) 50%, transparent 85%)',
                transform: 'translateX(-120%) skewX(-18deg)',
                pointerEvents: 'none',
              }}
            />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1.1rem',
              }}
            >
              <span
                style={{
                  fontWeight: 800,
                  fontSize: '0.96rem',
                  letterSpacing: '0.06em',
                  color: '#F6F3EE',
                }}
              >
                PAISA
              </span>

              {/* Metallic EMV Chip */}
              <div
                style={{
                  width: 34,
                  height: 25,
                  borderRadius: 6,
                  background:
                    'linear-gradient(135deg, #F0EDE9 0%, #B8B2AC 55%, #7F7972 100%)',
                  border: '1px solid rgba(255,255,255,0.4)',
                  display: 'grid',
                  placeItems: 'center',
                }}
                aria-hidden="true"
              >
                <div
                  style={{
                    width: 20,
                    height: 14,
                    border: '1px solid rgba(60, 52, 46, 0.45)',
                    borderRadius: 3,
                  }}
                />
              </div>
            </div>

            <p style={{ fontSize: '0.78rem', color: '#A1958B', marginBottom: '0.2rem' }}>
              Synced Spend
            </p>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span
                className="num-tabular"
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.55rem',
                  fontWeight: 600,
                  color: '#F6F3EE',
                }}
              >
                {formatRupee(total)}
              </span>

              <span
                className="num-tabular"
                style={{
                  padding: '0.2rem 0.55rem',
                  borderRadius: 999,
                  background: 'rgba(43, 212, 136, 0.16)',
                  border: '1px solid rgba(43, 212, 136, 0.34)',
                  color: 'var(--emerald)',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                }}
              >
                ↑ Live
              </span>
            </div>
          </div>
        </div>

        {/* Side-by-Side Sync + Record Action Pills */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
            gap: '0.65rem',
          }}
        >
          <button
            type="button"
            className="btn-secondary"
            onClick={onSyncNow}
            disabled={syncing}
            style={{
              background: 'var(--surface-pill)',
              borderColor: 'var(--border-strong)',
              borderRadius: 999,
            }}
          >
            {syncing ? (
              <RefreshCw size={14} style={{ animation: 'spin 0.9s linear infinite' }} />
            ) : (
              <ArrowDownLeft size={15} />
            )}
            {syncing ? 'Syncing' : 'Sync AWS'}
          </button>

          <button
            type="button"
            className="btn-primary"
            onClick={(e) => {
              triggerEmberBurst(e.clientX || undefined, e.clientY || undefined, 'orange');
              onAddExpense();
            }}
            style={{ borderRadius: 999 }}
          >
            <ArrowUpRight size={15} />
            Add Expense
          </button>
        </div>
      </div>

      {/* Bottom Half: Recent Transactions */}
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '0.75rem',
          }}
        >
          <h3 style={{ fontSize: '0.96rem', fontWeight: 600 }}>Recent Transactions</h3>
          <button
            type="button"
            onClick={onViewAll}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--ink-secondary)',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            View All
          </button>
        </div>

        {recentFour.length === 0 ? (
          <div
            style={{
              padding: '1.35rem 1rem',
              borderRadius: 14,
              background: 'var(--surface-subrow)',
              border: '1px solid var(--border-hairline)',
              textAlign: 'center',
              color: 'var(--ink-secondary)',
              fontSize: '0.84rem',
            }}
          >
            No synced transactions yet. Tap Add Expense to record one.
          </div>
        ) : (
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            <AnimatePresence initial={false} mode="popLayout">
              {recentFour.map((item) => {
                const numeric = parseNumericAmount(item.amount);
                return (
                  <motion.li
                    key={item.id}
                    layout="position"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={{
                      layout: { type: 'spring', stiffness: 420, damping: 34 },
                      opacity: { duration: 0.18 },
                      y: { duration: 0.2, ease: [0.22, 1, 0.36, 1] },
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.65rem',
                      padding: '0.65rem 0.78rem',
                      borderRadius: 14,
                      background: 'var(--surface-subrow)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.68rem', minWidth: 0 }}>
                      <CategoryIcon category={item.category} size={15} boxSize={36} />
                      <div style={{ minWidth: 0 }}>
                        <p
                          style={{
                            fontWeight: 600,
                            fontSize: '0.85rem',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {item.title}
                        </p>
                        <p style={{ fontSize: '0.73rem', color: 'var(--ink-secondary)' }}>
                          {item.date}
                        </p>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
                      <span
                        className="num-tabular"
                        style={{
                          fontSize: '0.85rem',
                          fontWeight: 600,
                          color: numeric > 0 ? '#F07575' : 'var(--emerald)',
                        }}
                      >
                        {item.amount}
                      </span>
                      <button
                        type="button"
                        aria-label={`Delete ${item.title}`}
                        onClick={() => onPromptDelete(item)}
                        className="btn-quiet"
                        style={{
                          width: 26,
                          minHeight: 26,
                          padding: 0,
                          color: '#E07A7A',
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </aside>
  );
}
