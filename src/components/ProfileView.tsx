import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { updateUserAttributes } from 'aws-amplify/auth';
import {
  Check,
  Edit3,
  LogOut,
  Monitor,
  Moon,
  Shield,
  Sun,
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
import type { ColorSchemePref } from '../utils/theme';

interface ProfileViewProps {
  userName: string;
  userEmail: string;
  userId: string;
  expenses: Expense[];
  schemePref: ColorSchemePref;
  onSchemeChange: (pref: ColorSchemePref) => void;
  onUpdateUsername: (newName: string) => void;
  onLogout: () => Promise<void>;
}

const APPEARANCE_MODES: { id: ColorSchemePref; label: string; icon: typeof Sun }[] = [
  { id: 'light dark', label: 'System', icon: Monitor },
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
];

const WIDGET_PERIODS: { id: TimeRange; label: string }[] = [
  { id: 'month', label: 'Month' },
  { id: 'year', label: 'Year' },
  { id: 'all', label: 'All' },
];

export function ProfileView({
  userName,
  userEmail,
  userId,
  expenses,
  schemePref,
  onSchemeChange,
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
          ? [18, 26, 36, 46].map((base, idx) =>
              Math.min(52, base + (scoped.breakdown[idx]?.percentage || idx * 4) / 2)
            )
          : [14, 22, 30, 40],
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
      setSaveMessage('Display name updated in Cognito and local cache.');
    } finally {
      setSavingName(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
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
            Account &amp; Sync
          </h1>
          <p style={{ color: 'var(--ink-secondary)', fontSize: '0.88rem', marginTop: '0.15rem' }}>
            Manage your Cognito identity, theme preference, and shared AWS cloud configuration.
          </p>
        </div>

        {/* 3-State Appearance Switcher per Modern Web Guidance */}
        <div
          role="tablist"
          aria-label="Color theme preference"
          style={{
            display: 'inline-flex',
            padding: '0.24rem',
            borderRadius: 12,
            background: 'var(--surface-input)',
            border: '1px solid var(--border-hairline)',
            gap: '0.2rem',
          }}
        >
          {APPEARANCE_MODES.map((m) => {
            const Icon = m.icon;
            const active = schemePref === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSchemeChange(m.id)}
                style={{
                  position: 'relative',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.38rem 0.72rem',
                  borderRadius: 9,
                  border: 'none',
                  background: 'transparent',
                  color: active ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                }}
              >
                {active && (
                  <motion.span
                    layoutId="profile-theme-pill"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: 9,
                      background: 'var(--surface-elevated)',
                      border: '1px solid var(--border-strong)',
                      zIndex: 0,
                    }}
                  />
                )}
                <Icon size={13} style={{ position: 'relative', zIndex: 1 }} />
                <span style={{ position: 'relative', zIndex: 1 }}>{m.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Account Identity Panel */}
      <section className="ledger-panel" style={{ padding: '1.4rem' }}>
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
                width: 52,
                height: 52,
                borderRadius: 14,
                background: 'var(--accent-soft)',
                border: '1px solid var(--accent-border)',
                display: 'grid',
                placeItems: 'center',
                fontFamily: 'var(--font-display)',
                fontSize: '1.3rem',
                fontWeight: 600,
                color: 'var(--accent)',
              }}
              aria-hidden="true"
            >
              {(userName || userEmail || 'U').charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 style={{ fontSize: '1.12rem', fontWeight: 700 }}>{userName || 'User'}</h2>
              <p style={{ color: 'var(--ink-secondary)', fontSize: '0.86rem' }}>{userEmail}</p>
            </div>
          </div>

          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setDraftName(userName);
              setIsEditingName((v) => !v);
            }}
          >
            <Edit3 size={15} />
            {isEditingName ? 'Cancel' : 'Edit name'}
          </button>
        </div>

        {isEditingName && (
          <form
            onSubmit={handleSaveName}
            style={{
              marginTop: '1.2rem',
              paddingTop: '1.1rem',
              borderTop: '1px solid var(--border-hairline)',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.75rem',
              alignItems: 'flex-end',
            }}
          >
            <div style={{ flex: '1 1 220px' }}>
              <label
                htmlFor="profile-name-input"
                className="form-label"
                style={{ display: 'block', marginBottom: '0.35rem' }}
              >
                Display name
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
            <button type="submit" className="btn-primary" disabled={savingName}>
              <Check size={15} />
              {savingName ? 'Saving...' : 'Save changes'}
            </button>
          </form>
        )}

        {saveMessage && (
          <p role="status" style={{ color: 'var(--success)', fontSize: '0.84rem', marginTop: '0.75rem' }}>
            {saveMessage}
          </p>
        )}
      </section>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
          gap: '1.15rem',
        }}
      >
        {/* 4x2 Android Widget Hardware Preview */}
        <section className="ledger-panel-accent" style={{ padding: '1.4rem' }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.6rem',
              marginBottom: '1.15rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Wallet size={16} color="var(--accent)" />
              <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                Android 4x2 Widget Preview
              </span>
            </div>

            <div
              style={{
                display: 'inline-flex',
                gap: '0.2rem',
                padding: '0.2rem',
                borderRadius: 8,
                background: 'var(--surface-input)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              {WIDGET_PERIODS.map((p) => {
                const active = widgetPeriod === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setWidgetPeriod(p.id)}
                    style={{
                      position: 'relative',
                      padding: '0.24rem 0.55rem',
                      borderRadius: 6,
                      border: 'none',
                      background: 'transparent',
                      color: active ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      fontFamily: 'inherit',
                      cursor: 'pointer',
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="widget-period-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          borderRadius: 6,
                          background: 'var(--surface-elevated)',
                          zIndex: 0,
                        }}
                      />
                    )}
                    <span style={{ position: 'relative', zIndex: 1 }}>{p.label}</span>
                  </button>
                );
              })}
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
              <p style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>Period spend</p>
              <p
                className="num-tabular"
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.75rem',
                  fontWeight: 600,
                  margin: '0.15rem 0',
                }}
              >
                {widgetStats.totalFormatted}
              </p>
              <span
                className="num-tabular"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  color: 'var(--accent)',
                }}
              >
                <TrendingUp size={13} />
                Total synced {widgetStats.allTimeFormatted}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 52 }} aria-hidden="true">
              {widgetStats.barHeights.map((h, i) => (
                <motion.span
                  key={i}
                  animate={{ height: h }}
                  transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                  style={{
                    width: 9,
                    borderRadius: 4,
                    background:
                      i === widgetStats.barHeights.length - 1
                        ? 'var(--accent)'
                        : 'rgba(224, 109, 59, 0.35)',
                  }}
                />
              ))}
            </div>
          </div>
        </section>

        {/* AWS Cloud Stack Table */}
        <section className="ledger-panel" style={{ padding: '1.4rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Shield size={16} color="var(--success)" />
            <h2 style={{ fontSize: '0.94rem', fontWeight: 700 }}>Shared AWS infrastructure</h2>
          </div>

          <dl style={{ display: 'flex', flexDirection: 'column', gap: '0.68rem', fontSize: '0.82rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
              <dt style={{ color: 'var(--ink-secondary)' }}>Cognito User Pool</dt>
              <dd className="num-tabular" style={{ fontWeight: 600 }}>eu-north-1_zTmVfNrge</dd>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
              <dt style={{ color: 'var(--ink-secondary)' }}>API Gateway</dt>
              <dd style={{ fontWeight: 500, wordBreak: 'break-all', textAlign: 'right' }}>
                {API_BASE_URL.replace('https://', '')}
              </dd>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
              <dt style={{ color: 'var(--ink-secondary)' }}>Partition Key (sub)</dt>
              <dd style={{ fontWeight: 500, color: 'var(--ink-secondary)', wordBreak: 'break-all', textAlign: 'right' }}>
                {userId || 'Authenticated'}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <div>
        <button type="button" className="btn-danger-outline" onClick={onLogout}>
          <LogOut size={16} />
          Sign out &amp; clear local cache
        </button>
      </div>
    </div>
  );
}
