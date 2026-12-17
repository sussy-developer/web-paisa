import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { X, Check } from 'lucide-react';
import {
  CATEGORIES_DATA,
  formatDisplayDate,
  type CategoryOption,
} from '../types/expense';
import { CategoryIcon } from './CategoryIcon';

interface AddExpenseDialogProps {
  open: boolean;
  onClose: () => void;
  onSaveExpense: (data: {
    amount: string;
    category: CategoryOption;
    date: string;
    description: string;
  }) => Promise<void>;
}

function toInputDateValue(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function AddExpenseDialog({
  open,
  onClose,
  onSaveExpense,
}: AddExpenseDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [amount, setAmount] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryOption>(CATEGORIES_DATA[0]);
  const [isoDate, setIsoDate] = useState(() => toInputDateValue(new Date()));
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      setError('');
      setAmount('');
      setDescription('');
      setIsoDate(toInputDateValue(new Date()));
      setSelectedCategory(CATEGORIES_DATA[0]);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => onClose();
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const numeric = parseFloat(amount.trim());
    if (!amount.trim() || isNaN(numeric) || numeric <= 0) {
      setError('Enter an amount greater than ₹0.00.');
      return;
    }

    const [y, m, d] = isoDate.split('-').map(Number);
    const parsedDate = y && m && d ? new Date(y, m - 1, d) : new Date();

    setSaving(true);
    try {
      await onSaveExpense({
        amount: numeric.toFixed(2),
        category: selectedCategory,
        date: formatDisplayDate(parsedDate),
        description: description.trim(),
      });
      dialogRef.current?.close();
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog ref={dialogRef} aria-labelledby="add-expense-title">
      <motion.div
        key={open ? 'open' : 'closed'}
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        style={{ padding: '1.5rem' }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.2rem',
            paddingBottom: '0.85rem',
            borderBottom: '1px solid var(--border-hairline)',
          }}
        >
          <h1 id="add-expense-title" style={{ fontSize: '1.15rem', fontWeight: 700 }}>
            Record expense
          </h1>
          <button
            type="button"
            className="btn-quiet"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close modal"
            style={{ width: 34, minHeight: 34, padding: 0 }}
          >
            <X size={17} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="expense-amount" className="form-label">
              Amount (INR)
            </label>
            <div style={{ position: 'relative' }}>
              <span
                style={{
                  position: 'absolute',
                  left: '0.9rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  fontWeight: 600,
                  fontSize: '1.05rem',
                  color: 'var(--accent)',
                }}
                aria-hidden="true"
              >
                ₹
              </span>
              <input
                id="expense-amount"
                name="amount"
                type="number"
                step="0.01"
                min="0.01"
                inputMode="decimal"
                autoFocus
                className="input-control num-tabular"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'expense-amount-error' : undefined}
                style={{
                  paddingLeft: '2rem',
                  fontSize: '1.25rem',
                  fontWeight: 700,
                }}
                placeholder="0.00"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (error) setError('');
                }}
                required
              />
            </div>
            {error && (
              <span id="expense-amount-error" role="alert" className="field-error">
                {error}
              </span>
            )}
          </div>

          <fieldset style={{ border: 'none', marginBottom: '1.05rem' }}>
            <legend className="form-label" style={{ marginBottom: '0.55rem' }}>
              Category
            </legend>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '0.45rem',
              }}
            >
              {CATEGORIES_DATA.map((cat) => {
                const active = cat.id === selectedCategory.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      padding: '0.45rem 0.55rem',
                      borderRadius: 10,
                      border: active
                        ? '1px solid var(--accent-border)'
                        : '1px solid var(--border-hairline)',
                      background: active ? 'var(--accent-soft)' : '#0D0E12',
                      color: active ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                      fontSize: '0.78rem',
                      fontWeight: active ? 600 : 500,
                      cursor: 'pointer',
                      textAlign: 'left',
                      position: 'relative',
                      transition: 'background-color 140ms ease, border-color 140ms ease',
                    }}
                  >
                    <CategoryIcon category={cat.id} size={13} boxSize={26} />
                    <span
                      style={{
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        flex: 1,
                      }}
                    >
                      {cat.name.split(' ')[0]}
                    </span>
                    {active && <Check size={12} color="var(--accent)" />}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1.25fr',
              gap: '0.75rem',
            }}
          >
            <div className="form-field">
              <label htmlFor="expense-date" className="form-label">
                Date
              </label>
              <input
                id="expense-date"
                name="date"
                type="date"
                className="input-control num-tabular"
                value={isoDate}
                onChange={(e) => setIsoDate(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="expense-desc" className="form-label">
                Note (optional)
              </label>
              <input
                id="expense-desc"
                name="description"
                type="text"
                className="input-control"
                placeholder={selectedCategory.name}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={80}
              />
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '0.6rem',
              marginTop: '0.5rem',
            }}
          >
            <button
              type="button"
              className="btn-secondary"
              onClick={() => dialogRef.current?.close()}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save expense'}
            </button>
          </div>
        </form>
      </motion.div>
    </dialog>
  );
}
