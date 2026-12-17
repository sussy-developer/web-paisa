import React, { useState } from 'react';
import {
  signIn,
  signUp,
  confirmSignUp,
  resendSignUpCode,
} from 'aws-amplify/auth';
import {
  Eye,
  EyeOff,
  Wallet,
  ArrowRight,
  ShieldCheck,
  Cloud,
  Sparkles,
} from 'lucide-react';

export type AuthScreen = 'getStarted' | 'login' | 'signup' | 'verifyEmail';

interface AuthFlowProps {
  initialScreen?: AuthScreen;
  onAuthSuccess: () => void;
}

export function AuthFlow({ initialScreen = 'getStarted', onAuthSuccess }: AuthFlowProps) {
  const [screen, setScreen] = useState<AuthScreen>(initialScreen);
  const [pendingEmail, setPendingEmail] = useState('');

  // Form states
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

  const resetMessages = () => {
    setErrorMsg('');
    setStatusMsg('');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    setLoading(true);
    try {
      const { nextStep } = await signIn({
        username: email.trim(),
        password,
        options: {
          authFlowType: 'USER_PASSWORD_AUTH',
        },
      });

      if (nextStep.signInStep === 'DONE') {
        onAuthSuccess();
      } else if (nextStep.signInStep === 'CONFIRM_SIGN_UP') {
        setPendingEmail(email.trim());
        setScreen('verifyEmail');
        setStatusMsg('Please verify your 6-digit email code to continue.');
      } else {
        setErrorMsg(`Additional Cognito verification step required: ${nextStep.signInStep}`);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (!fullName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!email.trim()) {
      setErrorMsg('Please enter your email address.');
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
      setErrorMsg('Please accept the Terms of Service to continue.');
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
      setStatusMsg('Account created! Enter the 6-digit verification code sent to your email.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Sign up failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (!otpCode.trim()) {
      setErrorMsg('Please enter the verification code.');
      return;
    }

    setLoading(true);
    try {
      await confirmSignUp({
        username: pendingEmail || email.trim(),
        confirmationCode: otpCode.trim(),
      });
      setStatusMsg('Email verified! You can now sign in with your credentials.');
      setScreen('login');
      setOtpCode('');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Invalid verification code. Please try again.');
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
      setStatusMsg(`A fresh 6-digit code was sent to ${targetEmail}.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to resend verification code.');
    } finally {
      setLoading(false);
    }
  };

  if (screen === 'getStarted') {
    return (
      <main
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: '2rem 1.25rem',
        }}
      >
        <div
          className="glass-card-orange"
          style={{ maxWidth: 960, width: '100%', padding: '2.5rem' }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '2.5rem',
              alignItems: 'center',
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.4rem 0.85rem',
                  borderRadius: 999,
                  background: 'rgba(255, 94, 30, 0.14)',
                  border: '1px solid rgba(255, 94, 30, 0.3)',
                  color: '#FFA01C',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  marginBottom: '1.25rem',
                }}
              >
                <Sparkles size={14} />
                WEB + MOBILE SHARED AWS BACKEND
              </div>

              <h1
                style={{
                  fontSize: 'clamp(2rem, 4vw, 2.85rem)',
                  fontWeight: 800,
                  lineHeight: 1.12,
                  letterSpacing: '-0.03em',
                  marginBottom: '1rem',
                }}
              >
                Paisa Ja Kaha Raha Hai <span style={{ color: '#FF7A1A' }}>Vai?</span>
              </h1>

              <p
                style={{
                  color: 'var(--text-muted)',
                  fontSize: '1.02rem',
                  lineHeight: 1.65,
                  marginBottom: '1.75rem',
                }}
              >
                Sign in with your exact mobile account. Expenses added here sync in real time to
                the same Amazon DynamoDB table (`ExpenseTrackerTable`) and show up on your phone.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem' }}>
                <button
                  type="button"
                  className="btn-orange"
                  onClick={() => {
                    resetMessages();
                    setScreen('login');
                  }}
                >
                  Log In with Cognito Account
                  <ArrowRight size={18} />
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => {
                    resetMessages();
                    setScreen('signup');
                  }}
                >
                  Create New Account
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="glass-card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 12,
                      background: 'linear-gradient(135deg, #FFA01C, #FF5500)',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Cloud size={20} color="#fff" />
                  </div>
                  <div>
                    <h2 style={{ fontSize: '0.96rem', fontWeight: 700 }}>
                      Same Serverless AWS Stack
                    </h2>
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      Cognito JWT + API Gateway + Lambda + DynamoDB (`eu-north-1`)
                    </p>
                  </div>
                </div>
              </div>

              <div className="glass-card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 12,
                      background: 'rgba(255, 94, 30, 0.16)',
                      border: '1px solid rgba(255, 94, 30, 0.3)',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <ShieldCheck size={20} color="#FF7A1A" />
                  </div>
                  <div>
                    <h2 style={{ fontSize: '0.96rem', fontWeight: 700 }}>
                      0ms Offline-First Cache
                    </h2>
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      Instant local persistence via browser storage + automatic cloud reconciliation
                    </p>
                  </div>
                </div>
              </div>

              <div className="glass-card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 12,
                      background: 'rgba(255, 160, 28, 0.16)',
                      border: '1px solid rgba(255, 160, 28, 0.25)',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Wallet size={20} color="#FFA01C" />
                  </div>
                  <div>
                    <h2 style={{ fontSize: '0.96rem', fontWeight: 700 }}>
                      Live Analytics &amp; ₹ Tracking
                    </h2>
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      Same 9 categories, SVG Donut breakdown, and 4x2 Widget Preview
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: '1.5rem',
      }}
    >
      <div
        className="glass-card-orange"
        style={{ maxWidth: 440, width: '100%', padding: '2.1rem' }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            marginBottom: '1.25rem',
          }}
        >
          <img
            src="/favicon.png"
            alt="Paisa Tracker"
            style={{ width: 38, height: 38, borderRadius: 10 }}
          />
          <div>
            <p style={{ fontSize: '0.78rem', color: '#FF7A1A', fontWeight: 700 }}>
              PAISA TRACKER WEB DEMO
            </p>
            <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              AWS Cognito Auth (eu-north-1)
            </p>
          </div>
        </div>

        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.45rem' }}>
          {screen === 'login' && 'Welcome Back'}
          {screen === 'signup' && 'Create Account'}
          {screen === 'verifyEmail' && 'Verify Your Email'}
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.4rem' }}>
          {screen === 'login' &&
            'Log in with your mobile credentials to access your live DynamoDB expenses.'}
          {screen === 'signup' &&
            'Create an account shared across both Mobile Android & Web.'}
          {screen === 'verifyEmail' &&
            `Enter the 6-digit verification code sent to ${pendingEmail || email}.`}
        </p>

        {errorMsg && (
          <div
            role="alert"
            style={{
              padding: '0.75rem 1rem',
              borderRadius: 12,
              background: 'rgba(239, 68, 68, 0.14)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#FCA5A5',
              fontSize: '0.85rem',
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
              padding: '0.75rem 1rem',
              borderRadius: 12,
              background: 'rgba(52, 211, 153, 0.12)',
              border: '1px solid rgba(52, 211, 153, 0.3)',
              color: '#6EE7B7',
              fontSize: '0.85rem',
              marginBottom: '1rem',
            }}
          >
            {statusMsg}
          </div>
        )}

        {screen === 'login' && (
          <form onSubmit={handleLoginSubmit} noValidate>
            <div className="form-field">
              <label htmlFor="login-email" className="form-label">
                Email Address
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
                  style={{ paddingRight: '3rem' }}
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
                    right: '0.65rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    padding: '0.35rem',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn-orange"
              disabled={loading}
              style={{ width: '100%', marginTop: '0.4rem' }}
            >
              {loading ? 'Signing In...' : 'Log In'}
            </button>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '1.25rem',
                fontSize: '0.86rem',
                color: 'var(--text-muted)',
              }}
            >
              <button
                type="button"
                className="btn-ghost"
                style={{ minHeight: 36, padding: '0.35rem 0.7rem', fontSize: '0.82rem' }}
                onClick={() => {
                  resetMessages();
                  setScreen('getStarted');
                }}
              >
                Back
              </button>
              <span>
                No account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    resetMessages();
                    setScreen('signup');
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#FF7A1A',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Sign Up
                </button>
              </span>
            </div>
          </form>
        )}

        {screen === 'signup' && (
          <form onSubmit={handleSignupSubmit} noValidate>
            <div className="form-field">
              <label htmlFor="signup-name" className="form-label">
                Full Name
              </label>
              <input
                id="signup-name"
                name="name"
                type="text"
                className="input-control"
                autoComplete="name"
                placeholder="Sussy Dev"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="signup-email" className="form-label">
                Email Address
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
                Password (min 8 chars)
              </label>
              <input
                id="signup-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                className="input-control"
                autoComplete="new-password"
                placeholder="Create a strong password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="signup-confirm" className="form-label">
                Confirm Password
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
                gap: '0.6rem',
                fontSize: '0.84rem',
                color: 'var(--text-muted)',
                marginBottom: '1.15rem',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                style={{ width: 18, height: 18 }}
              />
              I agree to the Terms of Service and Privacy Policy.
            </label>

            <button type="submit" className="btn-orange" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Creating Account...' : 'Sign Up'}
            </button>

            <p
              style={{
                textAlign: 'center',
                marginTop: '1.15rem',
                fontSize: '0.86rem',
                color: 'var(--text-muted)',
              }}
            >
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  resetMessages();
                  setScreen('login');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#FF7A1A',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Log In
              </button>
            </p>
          </form>
        )}

        {screen === 'verifyEmail' && (
          <form onSubmit={handleVerifySubmit} noValidate>
            <div className="form-field">
              <label htmlFor="otp-code" className="form-label">
                6-Digit Verification Code
              </label>
              <input
                id="otp-code"
                name="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                className="input-control"
                placeholder="123456"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="btn-orange"
              disabled={loading}
              style={{ width: '100%', marginBottom: '0.85rem' }}
            >
              {loading ? 'Verifying...' : 'Verify Email'}
            </button>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                type="button"
                className="btn-ghost"
                onClick={handleResendCode}
                disabled={loading}
                style={{ fontSize: '0.82rem' }}
              >
                Resend Code
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  resetMessages();
                  setScreen('login');
                }}
                style={{ fontSize: '0.82rem' }}
              >
                Back to Login
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
