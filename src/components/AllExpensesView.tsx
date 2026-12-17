import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Search, Trash2, X, Plus } from 'lucide-react';
import {
  FILTER_CATEGORIES,
  formatCurrentMonthTitle,
  parseNumericAmount,
  type Expense,
} from '../types/expense';
import { CategoryIcon, getCategoryLabel } from './CategoryIcon';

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
          alignItems: 'flex-end',
          gap: '1rem',
        }}
      >
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 600 }}>
            All entries
          </h1>
          <p style={{ color: 'var(--ink-secondary)', fontSize: '0.88rem', marginTop: '0.15rem' }}>
            {formatCurrentMonthTitle()} ledger history
          </p>
        </div>

        <button type="button" className="btn-primary" onClick={onAddExpense}>
          <Plus size={16} />
          Record expense
        </button>
      </header>

      {/* Semantic Search Bar + Filter Pills */}
      <search>
        <form
          onSubmit={(e) => e.preventDefault()}
          className="ledger-panel"
          style={{
            padding: '0.55rem 0.9rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
          }}
        >
          <Search size={16} color="var(--ink-muted)" aria-hidden="true" />
          <label htmlFor="all-expenses-search" className="visually-hidden">
            Search expenses by note, category, or amount
          </label>
          <input
            id="all-expenses-search"
            type="search"
            placeholder="Filter by description, category, or amount..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              flex: 1,
              minHeight: 34,
              background: 'transparent',
              border: 'none',
              color: 'var(--ink-primary)',
              fontSize: '0.92rem',
              outline: 'none',
              fontFamily: 'inherit',
            }}
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchQuery('')}
              className="btn-quiet"
              style={{ minHeight: 30, padding: '0.2rem 0.45rem' }}
            >
              <X size={14} />
            </button>
          )}
        </form>
      </search>

      {/* Category Filter Rail with Motion Shared Pill */}
      <div
        role="tablist"
        aria-label="Filter entries by category"
        style={{
          display: 'flex',
          gap: '0.35rem',
          overflowX: 'auto',
          maxWidth: '100%',
          minWidth: 0,
          scrollbarWidth: 'none',
          paddingBottom: '0.25rem',
        }}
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
                position: 'relative',
                padding: '0.42rem 0.85rem',
                borderRadius: 999,
                border: '1px solid transparent',
                background: 'transparent',
                color: active ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                fontWeight: 600,
                fontSize: '0.82rem',
                fontFamily: 'inherit',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {active && (
                <motion.span
                  layoutId="expenses-cat-pill"
                  transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: 999,
                    background: 'var(--accent-soft)',
                    border: '1px solid var(--accent-border)',
                    zIndex: 0,
                  }}
                />
              )}
              <span style={{ position: 'relative', zIndex: 1 }}>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Unified Full Ledger Table */}
      <section className="ledger-panel" aria-label="Filtered expense ledger">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '0.9rem 1.15rem',
            borderBottom: '1px solid var(--border-hairline)',
            background: 'var(--surface-header)',
            borderTopLeftRadius: 14,
            borderTopRightRadius: 14,
          }}
        >
          <span style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', fontWeight: 500 }}>
            {filtered.length} {filtered.length === 1 ? 'entry' : 'entries'} shown
          </span>
          <span
            className="num-tabular"
            style={{ fontSize: '0.96rem', fontWeight: 700, color: 'var(--accent)' }}
          >
            {filteredTotal}
          </span>
        </div>

        {filtered.length === 0 ? (
          <div style={{ padding: '2.5rem 1.25rem', textAlign: 'center', color: 'var(--ink-secondary)' }}>
            <p style={{ fontSize: '0.92rem', marginBottom: '0.4rem', color: 'var(--ink-primary)' }}>
              No matching entries
            </p>
            <p style={{ fontSize: '0.84rem' }}>
              Adjust the category filter or search query above.
            </p>
          </div>
        ) : (
          <ul style={{ listStyle: 'none' }}>
            <AnimatePresence initial={false} mode="popLayout">
              {filtered.map((item) => (
                <motion.li
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="ledger-row"
                >
                  <CategoryIcon category={item.category} />

                  <div style={{ minWidth: 0 }}>
                    <p
                      style={{
                        fontWeight: 600,
                        fontSize: '0.92rem',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {item.title}
                    </p>
                    <p
                      style={{
                        fontSize: '0.78rem',
                        color: 'var(--ink-secondary)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {getCategoryLabel(item.category)} — {item.date}
                    </p>
                  </div>

                  <span className="num-tabular" style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                    {item.amount}
                  </span>

                  <button
                    type="button"
                    className="ledger-row-delete btn-quiet"
                    aria-label={`Delete ${item.title}`}
                    onClick={() => onPromptDelete(item)}
                    style={{
                      width: 32,
                      minHeight: 32,
                      padding: 0,
                      color: '#E07A7A',
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </section>
    </div>
  );
}
