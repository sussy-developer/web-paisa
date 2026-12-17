import { useMemo, useState } from 'react';
import { Search, Trash2, X, Plus } from 'lucide-react';
import {
  FILTER_CATEGORIES,
  formatCurrentMonthTitle,
  parseNumericAmount,
  type Expense,
} from '../types/expense';
import { CategoryIcon } from './CategoryIcon';

interface AllExpensesViewProps {
  expenses: Expense[];
  onPromptDelete: (expense: Expense) => void;
  onAddExpense: () => void;
}

export function AllExpensesView({
  expenses,
  onPromptDelete,
  onAddExpense,
}: AllExpensesViewProps) {
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return expenses.filter((item) => {
      const catMatch =
        activeCategory === 'all' ||
        (item.category || '').toLowerCase() === activeCategory.toLowerCase();
      const searchMatch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.amount.toLowerCase().includes(query);
      return catMatch && searchMatch;
    });
  }, [expenses, activeCategory, searchQuery]);

  const filteredTotal = useMemo(() => {
    const sum = filtered.reduce((acc, item) => acc + parseNumericAmount(item.amount), 0);
    return `-₹${sum.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }, [filtered]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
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
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>All Expenses</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
            {formatCurrentMonthTitle()} · {filtered.length} matching records
          </p>
        </div>

        <button type="button" className="btn-orange" onClick={onAddExpense}>
          <Plus size={18} />
          Add Expense
        </button>
      </header>

      {/* Semantic Search Landmark */}
      <search>
        <form
          onSubmit={(e) => e.preventDefault()}
          className="glass-card"
          style={{
            padding: '0.9rem 1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <Search size={18} color="#9C8F84" aria-hidden="true" />
          <label htmlFor="all-expenses-search" className="visually-hidden">
            Search expenses by title, category, or amount
          </label>
          <input
            id="all-expenses-search"
            type="search"
            placeholder="Search by description, category, or ₹ amount..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              color: 'var(--text-primary)',
              fontSize: '0.96rem',
              outline: 'none',
            }}
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchQuery('')}
              className="btn-ghost"
              style={{ minHeight: 32, padding: '0.25rem 0.5rem', borderRadius: 10 }}
            >
              <X size={15} />
            </button>
          )}
        </form>
      </search>

      {/* Liquid Glass Category Filter Bar */}
      <div
        style={{
          display: 'flex',
          gap: '0.55rem',
          overflowX: 'auto',
          paddingBottom: '0.25rem',
        }}
        role="tablist"
        aria-label="Filter expenses by category"
      >
        {FILTER_CATEGORIES.map((cat) => {
          const active = cat.id === activeCategory;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveCategory(cat.id)}
              style={{
                padding: '0.55rem 1rem',
                borderRadius: 999,
                border: active
                  ? '1px solid rgba(255, 110, 48, 0.7)'
                  : '1px solid rgba(255, 255, 255, 0.1)',
                background: active
                  ? 'linear-gradient(135deg, #FFA01C, #FF5500)'
                  : 'rgba(24, 24, 27, 0.72)',
                color: active ? '#FFFFFF' : 'var(--text-muted)',
                fontWeight: active ? 700 : 600,
                fontSize: '0.84rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Filtered Total Header */}
      <div
        className="glass-card-orange"
        style={{
          padding: '1rem 1.35rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: 600 }}>
          Filtered Total
        </span>
        <span style={{ fontSize: '1.35rem', fontWeight: 800, color: '#FFA01C' }}>
          {filteredTotal}
        </span>
      </div>

      {/* Full List */}
      <section className="glass-card" style={{ padding: '1.25rem' }}>
        {filtered.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem 1rem' }}>
            No expenses match this filter.
          </p>
        ) : (
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {filtered.map((item) => (
              <li
                key={item.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.9rem',
                  padding: '0.9rem 1rem',
                  borderRadius: 16,
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', minWidth: 0 }}>
                  <CategoryIcon category={item.category} />
                  <div style={{ minWidth: 0 }}>
                    <p
                      style={{
                        fontWeight: 600,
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

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', flexShrink: 0 }}>
                  <span style={{ fontWeight: 700, fontSize: '0.98rem' }}>{item.amount}</span>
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
