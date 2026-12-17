import { useEffect, useRef } from 'react';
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
    <dialog ref={dialogRef} aria-labelledby="delete-dialog-title">
      <div style={{ padding: '1.6rem' }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 16,
            background: 'rgba(239, 68, 68, 0.16)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            display: 'grid',
            placeItems: 'center',
            marginBottom: '1rem',
          }}
          aria-hidden="true"
        >
          <Trash2 size={22} color="#F87171" />
        </div>

        <h1
          id="delete-dialog-title"
          style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.5rem' }}
        >
          Delete Expense?
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: 1.5 }}>
          Remove <strong style={{ color: 'var(--text-primary)' }}>{expense?.title}</strong> (
          <span style={{ color: '#FF7A1A', fontWeight: 600 }}>{expense?.amount}</span>) from local
          storage and Amazon DynamoDB?
        </p>

        <form
          method="dialog"
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '0.75rem',
            marginTop: '1.5rem',
          }}
        >
          <button type="submit" value="cancel" className="btn-ghost" autoFocus>
            Cancel
          </button>
          <button type="submit" value="delete" className="btn-danger">
            Delete
          </button>
        </form>
      </div>
    </dialog>
  );
}
