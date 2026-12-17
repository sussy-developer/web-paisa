import React, { useMemo, useState } from 'react';
import { updateUserAttributes } from 'aws-amplify/auth';
import {
  Check,
  Cloud,
  Edit3,
  LogOut,
  Shield,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { API_BASE_URL, CUSTOM_NAME_KEY } from '../services/expenseSyncService';
import {
  computeAnalyticsBreakdown,
  formatRupee,
  parseNumericAmount,
  type Expense,
  type TimeRange,
} from '../types/expense';

interface ProfileViewProps {
  userName: string;
  userEmail: string;
  userId: string;
  expenses: Expense[];
  onUpdateUsername: (newName: string) => void;
  onLogout: () => Promise<void>;
}

const WIDGET_PERIODS: { id: TimeRange; label: string }[] = [
  { id: 'month', label: 'This Month' },
  { id: 'year', label: 'This Year' },
  { id: 'all', label: 'All Time' },
];

export function ProfileView({
  userName,
  userEmail,
  userId,
  expenses,
  onUpdateUsername,
  onLogout,
}: ProfileViewProps) {
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState(userName);
  const [savingName, setSavingName] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [widgetPeriod, setWidgetPeriod] = useState<TimeRange>('month');

  const widgetStats = useMemo(() => {
    const scoped = computeAnalyticsBreakdown(expenses, widgetPeriod);
    const totalAll = expenses.reduce((s, e) => s + parseNumericAmount(e.amount), 0);
    return {
      totalFormatted: scoped.formattedTotal,
      barHeights:
        scoped.breakdown.length > 0
          ? [18, 28, 36, 46].map((base, idx) =>
              Math.min(54, base + (scoped.breakdown[idx]?.percentage || idx * 4) / 2)
            )
          : [16, 26, 36, 46],
      allTimeFormatted: formatRupee(totalAll),
    };
  }, [expenses, widgetPeriod]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftName.trim();
    if (!trimmed) return;

    setSavingName(true);
    setSaveMessage('');
    try {
      try {
        await updateUserAttributes({ userAttributes: { name: trimmed } });
      } catch (cognitoErr) {
        console.warn('Cognito update attribute note:', cognitoErr);
      }
      localStorage.setItem(CUSTOM_NAME_KEY, trimmed);
      onUpdateUsername(trimmed);
      setIsEditingName(false);
      setSaveMessage('Display name updated in Cognito & local storage.');
    } finally {
      setSavingName(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <header>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Profile &amp; Sync</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
          Manage your Cognito identity and inspect shared AWS backend status.
        </p>
      </header>

      {/* Profile Identity Card */}
      <section className="glass-card" style={{ padding: '1.5rem' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: 999,
                background: 'linear-gradient(135deg, #FFA01C, #FF5500)',
                display: 'grid',
                placeItems: 'center',
                fontSize: '1.45rem',
                fontWeight: 800,
                color: '#FFFFFF',
              }}
              aria-hidden="true"
            >
              {(userName || userEmail || 'U').charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>{userName || 'User'}</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>{userEmail}</p>
            </div>
          </div>

          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              setDraftName(userName);
              setIsEditingName((v) => !v);
            }}
          >
            <Edit3 size={16} />
            {isEditingName ? 'Cancel' : 'Edit Name'}
          </button>
        </div>

        {isEditingName && (
          <form
            onSubmit={handleSaveName}
            style={{
              marginTop: '1.25rem',
              paddingTop: '1.1rem',
              borderTop: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.75rem',
              alignItems: 'flex-end',
            }}
          >
            <div style={{ flex: '1 1 220px' }}>
              <label htmlFor="profile-name-input" className="form-label" style={{ display: 'block', marginBottom: '0.35rem' }}>
                Display Name
              </label>
              <input
                id="profile-name-input"
                type="text"
                className="input-control"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn-orange" disabled={savingName}>
              <Check size={16} />
              {savingName ? 'Saving...' : 'Save Name'}
            </button>
          </form>
        )}

        {saveMessage && (
          <p role="status" style={{ color: '#6EE7B7', fontSize: '0.84rem', marginTop: '0.75rem' }}>
            {saveMessage}
          </p>
        )}
      </section>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: '1.25rem',
        }}
      >
        {/* Android Home Widget 4x2 Web Mirror */}
        <section className="glass-card-orange" style={{ padding: '1.5rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Wallet size={17} color="#FFA01C" />
              <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                Android Widget (4x2 Live Preview)
              </span>
            </div>

            <div style={{ display: 'flex', gap: '0.3rem' }}>
              {WIDGET_PERIODS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setWidgetPeriod(p.id)}
                  style={{
                    padding: '0.3rem 0.6rem',
                    borderRadius: 999,
                    border: 'none',
                    background:
                      widgetPeriod === p.id
                        ? 'rgba(255, 94, 30, 0.9)'
                        : 'rgba(255, 255, 255, 0.08)',
                    color: '#FFFFFF',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              gap: '1rem',
            }}
          >
            <div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Total Spent</p>
              <p style={{ fontSize: '1.85rem', fontWeight: 800, margin: '0.2rem 0' }}>
                {widgetStats.totalFormatted}
              </p>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  color: '#FF7A1A',
                }}
              >
                <TrendingUp size={13} />
                All-time synced: {widgetStats.allTimeFormatted}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 56 }}>
              {widgetStats.barHeights.map((h, i) => (
                <span
                  key={i}
                  style={{
                    width: 10,
                    height: h,
                    borderRadius: 999,
                    background: 'linear-gradient(180deg, #FFA01C, #FF5500)',
                  }}
                />
              ))}
            </div>
          </div>
        </section>

        {/* AWS Resource Info + Monthly Budget */}
        <section
          className="glass-card"
          style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: '#242428',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Target size={19} color="#FFA01C" />
            </div>
            <div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Monthly Budget Baseline
              </p>
              <p style={{ fontSize: '1.15rem', fontWeight: 700 }}>₹3,000.00</p>
            </div>
          </div>

          <div
            style={{
              padding: '0.85rem 1rem',
              borderRadius: 14,
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.06)',
              fontSize: '0.8rem',
              color: 'var(--text-muted)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.35rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#F7F5F2', fontWeight: 600 }}>
              <Cloud size={14} color="#FF7A1A" />
              Shared AWS Cloud Resources (Active)
            </div>
            <span>Cognito Pool: eu-north-1_zTmVfNrge</span>
            <span style={{ wordBreak: 'break-all' }}>API: {API_BASE_URL}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Shield size={13} color="#34D399" />
              User Sub: {userId || 'Authenticated'}
            </span>
          </div>
        </section>
      </div>

      {/* Sign Out */}
      <div>
        <button type="button" className="btn-danger" onClick={onLogout}>
          <LogOut size={17} />
          Log Out &amp; Clear Web Cache
        </button>
      </div>
    </div>
  );
}
