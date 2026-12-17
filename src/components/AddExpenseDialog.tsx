import React, { useEffect, useRef, useState } from 'react';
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
    const handleClose = () => {
      onClose();
    };
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const numeric = parseFloat(amount.trim());
    if (!amount.trim() || isNaN(numeric) || numeric <= 0) {
      setError('Please enter a valid expense amount greater than 0.');
      return;
    }

    // Parse date safely in local timezone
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
      <div style={{ padding: '1.5rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.25rem',
          }}
        >
          <h1 id="add-expense-title" style={{ fontSize: '1.25rem', fontWeight: 800 }}>
            Add Expense
          </h1>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close modal"
            style={{ minHeight: 36, width: 36, padding: 0, borderRadius: 10 }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="expense-amount" className="form-label">
              Amount (₹)
            </label>
            <div style={{ position: 'relative' }}>
              <span
                style={{
                  position: 'absolute',
                  left: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  fontWeight: 700,
                  fontSize: '1.1rem',
                  color: '#FF7A1A',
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
                className="input-control"
                style={{
                  paddingLeft: '2.1rem',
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
              <span role="alert" className="field-error">
                {error}
              </span>
            )}
          </div>

          <fieldset
            style={{
              border: 'none',
              marginBottom: '1.15rem',
            }}
          >
            <legend className="form-label" style={{ marginBottom: '0.6rem' }}>
              Category
            </legend>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '0.55rem',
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
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.6rem 0.4rem',
                      borderRadius: 14,
                      border: active
                        ? '1px solid #FF7A1A'
                        : '1px solid rgba(255,255,255,0.08)',
                      background: active
                        ? 'rgba(255, 94, 30, 0.16)'
                        : 'rgba(255,255,255,0.03)',
                      color: active ? '#FFFFFF' : 'var(--text-muted)',
                      fontSize: '0.73rem',
                      fontWeight: active ? 700 : 500,
                      cursor: 'pointer',
                      position: 'relative',
                    }}
                  >
                    <CategoryIcon category={cat.id} size={16} boxSize={32} />
                    <span
                      style={{
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        maxWidth: '100%',
                      }}
                    >
                      {cat.name.split(' ')[0]}
                    </span>
                    {active && (
                      <Check
                        size={12}
                        color="#FF7A1A"
                        style={{ position: 'absolute', top: 6, right: 6 }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="form-field">
            <label htmlFor="expense-date" className="form-label">
              Date
            </label>
            <input
              id="expense-date"
              name="date"
              type="date"
              className="input-control"
              value={isoDate}
              onChange={(e) => setIsoDate(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="expense-desc" className="form-label">
              Description (Optional)
            </label>
            <input
              id="expense-desc"
              name="description"
              type="text"
              className="input-control"
              placeholder={`e.g. ${selectedCategory.name}`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={80}
            />
          </div>

          <button
            type="submit"
            className="btn-orange"
            disabled={saving}
            style={{ width: '100%', marginTop: '0.25rem' }}
          >
            {saving ? 'Saving to Cloud...' : 'Save Expense'}
          </button>
        </form>
      </div>
    </dialog>
  );
}
