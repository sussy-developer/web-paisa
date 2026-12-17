import React, { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { AnimatePresence, motion } from 'motion/react';
import { signIn, signUp, confirmSignUp, resendSignUpCode } from 'aws-amplify/auth';
import { Eye, EyeOff, ArrowRight, CheckCircle2 } from 'lucide-react';
import { CategoryIcon } from './CategoryIcon';

gsap.registerPlugin(useGSAP);

export type AuthScreen = 'getStarted' | 'login' | 'signup' | 'verifyEmail';

interface AuthFlowProps {
  initialScreen?: AuthScreen;
  onAuthSuccess: () => void;
  themeToggle?: React.ReactNode;
}

const SAMPLE_ENTRIES = [
  { id: 's1', title: 'Filter coffee & breakfast', category: 'food', date: 'Sample entry', amount: '-₹185.00' },
  { id: 's2', title: 'Metro smart card top-up', category: 'transport', date: 'Sample entry', amount: '-₹400.00' },
  { id: 's3', title: 'Electricity utility bill', category: 'bills', date: 'Sample entry', amount: '-₹1,420.00' },
];

export function AuthFlow({ initialScreen = 'login', onAuthSuccess, themeToggle }: AuthFlowProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [screen, setScreen] = useState<AuthScreen>(
    initialScreen === 'getStarted' ? 'login' : initialScreen
  );
  const [pendingEmail, setPendingEmail] = useState('');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreed, setAgreed] = useState(true);
  const [otpCode, setOtpCode] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  // Focal GSAP entrance choreography once on initial mount
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        tl.from('.auth-stagger', {
          y: 16,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
        }).from(
          '.specimen-row',
          {
            x: -12,
            opacity: 0,
            duration: 0.45,
            stagger: 0.07,
          },
          '-=0.3'
        );
      });
    },
    { scope: containerRef }
  );

  const resetMessages = () => {
    setErrorMsg('');
    setStatusMsg('');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (!email.trim() || !password) {
      setErrorMsg('Enter both your email address and password to continue.');
      return;
    }

    setLoading(true);
    try {
      const { nextStep } = await signIn({
        username: email.trim(),
        password,
        options: { authFlowType: 'USER_PASSWORD_AUTH' },
      });

      if (nextStep.signInStep === 'DONE') {
        onAuthSuccess();
      } else if (nextStep.signInStep === 'CONFIRM_SIGN_UP') {
        setPendingEmail(email.trim());
        setScreen('verifyEmail');
        setStatusMsg('Enter the 6-digit verification code sent to your email.');
      } else {
        setErrorMsg(`Additional Cognito verification step required: ${nextStep.signInStep}`);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Sign-in failed. Verify your email and password.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (!fullName.trim()) {
      setErrorMsg('Enter your full name.');
      return;
    }
    if (!email.trim()) {
      setErrorMsg('Enter your email address.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (!agreed) {
      setErrorMsg('Accept the Terms of Service to create an account.');
      return;
    }

    setLoading(true);
    try {
      await signUp({
        username: email.trim(),
        password,
        options: {
          userAttributes: {
            email: email.trim(),
            name: fullName.trim(),
          },
        },
      });

      setPendingEmail(email.trim());
      setScreen('verifyEmail');
      setStatusMsg('Account created. Enter the 6-digit code sent to your inbox.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (!otpCode.trim()) {
      setErrorMsg('Enter the 6-digit verification code.');
      return;
    }

    setLoading(true);
    try {
      await confirmSignUp({
        username: pendingEmail || email.trim(),
        confirmationCode: otpCode.trim(),
      });
      setStatusMsg('Email verified. Sign in with your account credentials.');
      setScreen('login');
      setOtpCode('');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Invalid verification code. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    resetMessages();
    const targetEmail = pendingEmail || email.trim();
    if (!targetEmail) {
      setErrorMsg('Enter your email address first.');
      return;
    }

    setLoading(true);
    try {
      await resendSignUpCode({ username: targetEmail });
      setStatusMsg(`Sent a new verification code to ${targetEmail}.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not resend verification code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main ref={containerRef} className="auth-main">
      <div className="auth-grid">
        {/* Left Editorial Column + Authentic Specimen Preview */}
        <section className="auth-hero-col" aria-label="Product overview">
          <div className="auth-brand-block">
            <div
              className="auth-stagger"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.7rem',
                marginBottom: '1rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                <img
                  src="/favicon.png"
                  alt="Paisa Ledger icon"
                  style={{ width: 32, height: 32, borderRadius: 8 }}
                />
                <span style={{ fontWeight: 700, fontSize: '0.95rem', letterSpacing: '-0.01em' }}>
                  Paisa Ledger
                </span>
              </div>
              {themeToggle}
            </div>

            <h1
              className="auth-stagger"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(1.65rem, 3.6vw, 2.65rem)',
                fontWeight: 600,
                lineHeight: 1.12,
                letterSpacing: '-0.03em',
                marginBottom: '0.75rem',
                maxWidth: '18ch',
              }}
            >
              One personal ledger across phone and browser.
            </h1>

            <p
              className="auth-stagger"
              style={{
                color: 'var(--ink-secondary)',
                fontSize: '0.92rem',
                lineHeight: 1.55,
                maxWidth: '42ch',
                marginBottom: '0.5rem',
              }}
            >
              Sign in with the same mobile account. Entries save locally in 0ms and reconcile
              with Amazon DynamoDB (eu-north-1).
            </p>
          </div>

          {/* Interactive Ledger Preview Specimen */}
          <div
            className="auth-stagger auth-specimen-desktop ledger-panel"
            style={{ overflow: 'hidden', width: '100%', minWidth: 0 }}
            aria-label="Sample synced ledger preview"
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.5rem',
                flexWrap: 'wrap',
                padding: '0.8rem 1rem',
                borderBottom: '1px solid var(--border-hairline)',
                background: 'var(--surface-header)',
              }}
            >
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink-secondary)' }}>
                Sample ledger preview
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.75rem',
                  color: 'var(--success)',
                  fontWeight: 600,
                }}
              >
                <CheckCircle2 size={13} />
                DynamoDB sync
              </span>
            </div>

            {SAMPLE_ENTRIES.map((row) => (
              <div
                key={row.id}
                className="specimen-row"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.65rem',
                  padding: '0.72rem 1rem',
                  borderBottom: '1px solid var(--border-hairline)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', minWidth: 0, flex: 1 }}>
                  <CategoryIcon category={row.category} size={14} boxSize={30} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <p
                      style={{
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {row.title}
                    </p>
                    <p style={{ fontSize: '0.73rem', color: 'var(--ink-muted)' }}>{row.date}</p>
                  </div>
                </div>
                <span className="num-tabular" style={{ fontSize: '0.85rem', fontWeight: 600, flexShrink: 0 }}>
                  {row.amount}
                </span>
              </div>
            ))}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '0.5rem',
                padding: '0.75rem 1rem',
                fontSize: '0.8rem',
                color: 'var(--ink-secondary)',
                background: 'rgba(224, 109, 59, 0.04)',
              }}
            >
              <span>Illustrative monthly sample</span>
              <span className="num-tabular" style={{ fontWeight: 700, color: 'var(--ink-primary)' }}>
                ₹2,005.00
              </span>
            </div>
          </div>
        </section>

        {/* Right Authentication Surface */}
        <section className="auth-stagger auth-form-col auth-card-pad ledger-panel">
          {/* Shared-element Mode Switcher for Login vs Sign Up */}
          {screen !== 'verifyEmail' && (
            <div
              role="tablist"
              aria-label="Authentication mode"
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '0.25rem',
                padding: '0.25rem',
                borderRadius: 10,
                background: 'var(--surface-input)',
                border: '1px solid var(--border-hairline)',
                marginBottom: '1.5rem',
              }}
            >
              {(['login', 'signup'] as const).map((tab) => {
                const active = screen === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      resetMessages();
                      setScreen(tab);
                    }}
                    style={{
                      position: 'relative',
                      padding: '0.5rem 0.75rem',
                      border: 'none',
                      borderRadius: 8,
                      background: 'transparent',
                      color: active ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                      fontFamily: 'inherit',
                      fontSize: '0.86rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="auth-mode-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          borderRadius: 8,
                          background: 'var(--surface-elevated)',
                          border: '1px solid var(--border-strong)',
                          zIndex: 0,
                        }}
                      />
                    )}
                    <span style={{ position: 'relative', zIndex: 1 }}>
                      {tab === 'login' ? 'Sign in' : 'Create account'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              style={{
                padding: '0.7rem 0.9rem',
                borderRadius: 10,
                background: 'var(--danger-soft)',
                border: '1px solid rgba(224, 90, 90, 0.28)',
                color: '#F29C9C',
                fontSize: '0.84rem',
                marginBottom: '1rem',
              }}
            >
              {errorMsg}
            </div>
          )}

          {statusMsg && (
            <div
              role="status"
              aria-live="polite"
              style={{
                padding: '0.7rem 0.9rem',
                borderRadius: 10,
                background: 'rgba(74, 168, 130, 0.1)',
                border: '1px solid rgba(74, 168, 130, 0.3)',
                color: '#7DD3AF',
                fontSize: '0.84rem',
                marginBottom: '1rem',
              }}
            >
              {statusMsg}
            </div>
          )}

          <AnimatePresence mode="wait">
            {screen === 'login' && (
              <motion.form
                key="login-form"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                onSubmit={handleLoginSubmit}
                noValidate
              >
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Sign in to your account
                </h2>
                <p style={{ color: 'var(--ink-secondary)', fontSize: '0.86rem', marginBottom: '1.3rem' }}>
                  Access your personal Cognito profile and synced expense records.
                </p>

                <div className="form-field">
                  <label htmlFor="login-email" className="form-label">
                    Email address
                  </label>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    className="input-control"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="login-password" className="form-label">
                    Password
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      className="input-control"
                      style={{ paddingRight: '2.8rem' }}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      aria-pressed={showPassword}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((prev) => !prev)}
                      style={{
                        position: 'absolute',
                        right: '0.55rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--ink-secondary)',
                        cursor: 'pointer',
                        padding: '0.35rem',
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={loading}
                  style={{ width: '100%', marginTop: '0.4rem' }}
                >
                  {loading ? 'Signing in...' : 'Sign in'}
                  {!loading && <ArrowRight size={16} />}
                </button>
              </motion.form>
            )}

            {screen === 'signup' && (
              <motion.form
                key="signup-form"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                onSubmit={handleSignupSubmit}
                noValidate
              >
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Create your ledger account
                </h2>
                <p style={{ color: 'var(--ink-secondary)', fontSize: '0.86rem', marginBottom: '1.3rem' }}>
                  Works seamlessly across both this web app and the Android APK.
                </p>

                <div className="form-field">
                  <label htmlFor="signup-name" className="form-label">
                    Full name
                  </label>
                  <input
                    id="signup-name"
                    name="name"
                    type="text"
                    className="input-control"
                    autoComplete="name"
                    placeholder="Alex Sharma"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="signup-email" className="form-label">
                    Email address
                  </label>
                  <input
                    id="signup-email"
                    name="email"
                    type="email"
                    className="input-control"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="signup-password" className="form-label">
                    Password (minimum 8 characters)
                  </label>
                  <input
                    id="signup-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    className="input-control"
                    autoComplete="new-password"
                    placeholder="Create a password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="signup-confirm" className="form-label">
                    Confirm password
                  </label>
                  <input
                    id="signup-confirm"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    className="input-control"
                    autoComplete="new-password"
                    placeholder="Repeat password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.55rem',
                    fontSize: '0.82rem',
                    color: 'var(--ink-secondary)',
                    marginBottom: '1.1rem',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    style={{ width: 16, height: 16 }}
                  />
                  I agree to the Terms of Service and Privacy Policy.
                </label>

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={loading}
                  style={{ width: '100%' }}
                >
                  {loading ? 'Creating account...' : 'Create account'}
                </button>
              </motion.form>
            )}

            {screen === 'verifyEmail' && (
              <motion.form
                key="verify-form"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                onSubmit={handleVerifySubmit}
                noValidate
              >
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Verify your email
                </h2>
                <p style={{ color: 'var(--ink-secondary)', fontSize: '0.86rem', marginBottom: '1.3rem' }}>
                  Enter the 6-digit verification code sent to {pendingEmail || email}.
                </p>

                <div className="form-field">
                  <label htmlFor="otp-code" className="form-label">
                    Verification code
                  </label>
                  <input
                    id="otp-code"
                    name="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    className="input-control num-tabular"
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={loading}
                  style={{ width: '100%', marginBottom: '0.8rem' }}
                >
                  {loading ? 'Verifying...' : 'Confirm email'}
                </button>

                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <button
                    type="button"
                    className="btn-quiet"
                    onClick={handleResendCode}
                    disabled={loading}
                  >
                    Resend code
                  </button>
                  <button
                    type="button"
                    className="btn-quiet"
                    onClick={() => {
                      resetMessages();
                      setScreen('login');
                    }}
                  >
                    Back to sign in
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </section>
      </div>
    </main>
  );
}
