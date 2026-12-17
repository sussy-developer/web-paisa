import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Trash2 } from 'lucide-react';
import type { Expense } from '../types/expense';

interface DeleteDialogProps {
  expense: Expense | null;
  onConfirm: (id: string) => void;
  onCancel: () => void;
}

export function DeleteDialog({ expense, onConfirm, onCancel }: DeleteDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (expense && !dialog.open) {
      dialog.showModal();
    } else if (!expense && dialog.open) {
      dialog.close();
    }
  }, [expense]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      if (dialog.returnValue === 'delete' && expense) {
        onConfirm(expense.id);
      } else {
        onCancel();
      }
      dialog.returnValue = '';
    };

    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [expense, onConfirm, onCancel]);

  return (
    <dialog ref={dialogRef} data-lenis-prevent aria-labelledby="delete-dialog-title">
      <motion.div
        key={expense?.id || 'closed'}
        initial={{ opacity: 0, scale: 0.97, y: 6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        style={{ padding: '1.5rem' }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            background: 'var(--danger-soft)',
            border: '1px solid rgba(224, 90, 90, 0.28)',
            display: 'grid',
            placeItems: 'center',
            marginBottom: '1rem',
          }}
          aria-hidden="true"
        >
          <Trash2 size={18} color="#F29C9C" strokeWidth={1.8} />
        </div>

        <h1
          id="delete-dialog-title"
          style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '0.45rem' }}
        >
          Delete this entry?
        </h1>
        <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem', lineHeight: 1.55 }}>
          This removes <strong style={{ color: 'var(--ink-primary)' }}>{expense?.title}</strong>{' '}
          (<span className="num-tabular" style={{ color: 'var(--accent)', fontWeight: 600 }}>{expense?.amount}</span>) from
          browser storage and your synced cloud ledger.
        </p>

        <form
          method="dialog"
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '0.65rem',
            marginTop: '1.4rem',
          }}
        >
          <button type="submit" value="cancel" className="btn-secondary" autoFocus>
            Keep entry
          </button>
          <button type="submit" value="delete" className="btn-danger-outline">
            Delete entry
          </button>
        </form>
      </motion.div>
    </dialog>
  );
}
