import { Plus, RefreshCw, Trash2, TrendingDown, Wallet } from 'lucide-react';
import {
  formatRupee,
  parseNumericAmount,
  type Expense,
  type TabKey,
} from '../types/expense';
import { CategoryIcon } from './CategoryIcon';

interface DashboardViewProps {
  userName: string;
  expenses: Expense[];
  totalExpensesAmount: string;
  incomeAmount: string;
  remainingAmount: string;
  syncing: boolean;
  lastSyncNote: string;
  onSyncNow: () => void;
  onAddExpense: () => void;
  onSeeAll: (tab: TabKey) => void;
  onPromptDelete: (expense: Expense) => void;
}

const WAVE_BARS = [24, 42, 30, 56, 48, 34, 62];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export function DashboardView({
  userName,
  expenses,
  totalExpensesAmount,
  incomeAmount,
  remainingAmount,
  syncing,
  lastSyncNote,
  onSyncNow,
  onAddExpense,
  onSeeAll,
  onPromptDelete,
}: DashboardViewProps) {
  const recentFive = expenses.slice(0, 5);
  const largestExpense = expenses.reduce<Expense | null>((max, curr) => {
    if (!max) return curr;
    return parseNumericAmount(curr.amount) > parseNumericAmount(max.amount) ? curr : max;
  }, null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Top Greeting Header */}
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
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: 500 }}>
            {getGreeting()},
          </p>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
            {userName || 'Friend'}
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            type="button"
            className="btn-ghost"
            onClick={onSyncNow}
            disabled={syncing}
            title="Sync with AWS DynamoDB"
          >
            <RefreshCw
              size={16}
              style={{
                animation: syncing ? 'spin 1s linear infinite' : undefined,
              }}
            />
            {syncing ? 'Syncing...' : 'Sync AWS'}
          </button>

          <button type="button" className="btn-orange" onClick={onAddExpense}>
            <Plus size={18} />
            Add Expense
          </button>
        </div>
      </header>

      {/* Main Total Expenses Glass Card */}
      <section
        className="glass-card-orange"
        aria-label="Total Expenses Summary"
        style={{ padding: '1.75rem' }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: '1.5rem',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                fontSize: '0.8rem',
                fontWeight: 700,
                letterSpacing: '0.06em',
                color: '#FFA01C',
                textTransform: 'uppercase',
                marginBottom: '0.6rem',
              }}
            >
              <Wallet size={15} />
              Total Expenses
            </div>

            <div
              style={{
                fontSize: 'clamp(2.1rem, 4.5vw, 3rem)',
                fontWeight: 800,
                letterSpacing: '-0.03em',
                lineHeight: 1.05,
                marginBottom: '0.65rem',
              }}
            >
              {totalExpensesAmount}
            </div>

            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              {expenses.length} synced transaction{expenses.length === 1 ? '' : 's'}
              {lastSyncNote ? ` · ${lastSyncNote}` : ''}
            </p>
          </div>

          {/* Wave Equalizer Visual matching Mobile TotalExpensesCard */}
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              gap: '7px',
              height: 68,
              padding: '0.35rem 0.6rem',
              borderRadius: 16,
              background: 'rgba(10, 10, 12, 0.45)',
              border: '1px solid rgba(255, 255, 255, 0.06)',
            }}
            aria-hidden="true"
          >
            {WAVE_BARS.map((height, idx) => (
              <span
                key={idx}
                className="wave-bar"
                style={{
                  width: 9,
                  height,
                  borderRadius: 999,
                  background:
                    idx % 2 === 0
                      ? 'linear-gradient(180deg, #FFA01C, #FF5E1E)'
                      : 'linear-gradient(180deg, rgba(255,160,28,0.55), rgba(255,94,30,0.28))',
                  animationDelay: `${idx * 70}ms`,
                }}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Income & Remaining Summary Cards */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '1rem',
        }}
        aria-label="Account Metrics"
      >
        <div className="glass-card" style={{ padding: '1.25rem' }}>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
            Monthly Budget / Income
          </p>
          <p style={{ fontSize: '1.45rem', fontWeight: 700 }}>{incomeAmount}</p>
        </div>

        <div className="glass-card" style={{ padding: '1.25rem' }}>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
            Remaining Balance
          </p>
          <p style={{ fontSize: '1.45rem', fontWeight: 700, color: '#FFA01C' }}>
            {remainingAmount}
          </p>
        </div>

        <div className="glass-card" style={{ padding: '1.25rem' }}>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
            Highest Single Spend
          </p>
          <p
            style={{
              fontSize: '1.15rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
            }}
          >
            <TrendingDown size={18} color="#FF5E1E" />
            {largestExpense
              ? formatRupee(parseNumericAmount(largestExpense.amount))
              : '₹0.00'}
          </p>
        </div>
      </section>

      {/* Recent Expenses (strictly top 5 like Mobile HomeScreen) */}
      <section className="glass-card" style={{ padding: '1.35rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem',
          }}
        >
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Recent Expenses</h2>
          <button
            type="button"
            onClick={() => onSeeAll('expenses')}
            style={{
              background: 'none',
              border: 'none',
              color: '#FF7A1A',
              fontSize: '0.88rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            See All ({expenses.length})
          </button>
        </div>

        {recentFive.length === 0 ? (
          <div
            style={{
              padding: '2.5rem 1rem',
              textAlign: 'center',
              color: 'var(--text-muted)',
              border: '1px dashed rgba(255,255,255,0.1)',
              borderRadius: 18,
            }}
          >
            <p style={{ fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-primary)' }}>
              No expenses recorded yet
            </p>
            <p style={{ fontSize: '0.86rem', marginBottom: '1rem' }}>
              Tap &ldquo;Add Expense&rdquo; to log an expense directly into DynamoDB &amp; your phone.
            </p>
            <button type="button" className="btn-orange" onClick={onAddExpense}>
              <Plus size={16} />
              Log First Expense
            </button>
          </div>
        ) : (
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {recentFive.map((item) => (
              <li
                key={item.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.9rem',
                  padding: '0.85rem 1rem',
                  borderRadius: 16,
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0 }}>
                  <CategoryIcon category={item.category} />
                  <div style={{ minWidth: 0 }}>
                    <p
                      style={{
                        fontWeight: 600,
                        fontSize: '0.96rem',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {item.title}
                    </p>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {item.date} · {item.category}
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
                  <span style={{ fontWeight: 700, fontSize: '0.98rem', color: '#F7F5F2' }}>
                    {item.amount}
                  </span>
                  <button
                    type="button"
                    aria-label={`Delete ${item.title}`}
                    onClick={() => onPromptDelete(item)}
                    style={{
                      background: 'rgba(239, 68, 68, 0.1)',
                      border: '1px solid rgba(239, 68, 68, 0.24)',
                      color: '#F87171',
                      borderRadius: 10,
                      width: 34,
                      height: 34,
                      display: 'grid',
                      placeItems: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
