import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { ConfirmationResult, RecaptchaVerifier } from 'firebase/auth';
import {
  createPhoneRecaptcha,
  formatFirebaseAuthError,
  requestPasswordReset,
  resendVerificationEmail,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
  startPhoneSignIn,
} from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { CURATED_ASSETS } from '../utils/storage';

type AuthTab = 'email' | 'phone';
type EmailMode = 'signin' | 'signup' | 'forgot';

const COUNTRY_CODES = [
  { code: '+91', label: 'India (+91)' },
  { code: '+1', label: 'United States / Canada (+1)' },
  { code: '+44', label: 'United Kingdom (+44)' },
  { code: '+971', label: 'UAE (+971)' },
  { code: '+65', label: 'Singapore (+65)' },
  { code: '+61', label: 'Australia (+61)' },
  { code: '+49', label: 'Germany (+49)' },
  { code: '+33', label: 'France (+33)' },
  { code: '+81', label: 'Japan (+81)' },
  { code: '+60', label: 'Malaysia (+60)' },
];

export const AuthPage: React.FC = () => {
  const { user, needsEmailVerification, refreshUser, signOut } = useAuth();

  const [tab, setTab] = useState<AuthTab>('email');
  const [emailMode, setEmailMode] = useState<EmailMode>('signin');

  // Email fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Phone OTP fields (India +91 default)
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  // UI feedback
  const [loading, setLoading] = useState<'google' | 'email' | 'phone' | 'verify' | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    return () => {
      if (recaptchaRef.current) {
        try {
          recaptchaRef.current.clear();
        } catch {
          // ignore
        }
        recaptchaRef.current = null;
      }
    };
  }, []);

  const clearAlerts = () => {
    setError('');
    setNotice('');
  };

  const handleGoogleSignIn = async () => {
    clearAlerts();
    setLoading('google');
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setLoading(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (emailMode === 'forgot') {
      setLoading('email');
      try {
        await requestPasswordReset(trimmedEmail);
        setNotice(
          `Password reset link sent to ${trimmedEmail}. Check your inbox and spam folder.`
        );
      } catch (err) {
        setError(formatFirebaseAuthError(err));
      } finally {
        setLoading(null);
      }
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (emailMode === 'signup' && !fullName.trim()) {
      setError('Please enter your name so we can personalise your planner.');
      return;
    }

    setLoading('email');
    try {
      if (emailMode === 'signup') {
        await signUpWithEmail(trimmedEmail, password, fullName.trim());
        setNotice(
          `We sent a verification link to ${trimmedEmail}. Please verify your email to unlock your cloud planner.`
        );
      } else {
        await signInWithEmail(trimmedEmail, password);
      }
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setLoading(null);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();

    const digits = phoneNumber.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      setError('Please enter a valid mobile number (digits only, without country code).');
      return;
    }

    const fullE164 = `${countryCode}${digits}`;
    setLoading('phone');
    try {
      if (recaptchaRef.current) {
        try {
          recaptchaRef.current.clear();
        } catch {
          // ignore
        }
      }
      const verifier = createPhoneRecaptcha('phone-recaptcha-container');
      recaptchaRef.current = verifier;
      const result = await startPhoneSignIn(fullE164, verifier);
      setConfirmationResult(result);
      setNotice(`A 6-digit verification code has been sent via SMS to ${fullE164}.`);
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setLoading(null);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();

    if (!confirmationResult) {
      setError('Please request an OTP code first.');
      return;
    }

    const code = otpCode.trim();
    if (code.length < 6) {
      setError('Please enter the 6-digit OTP code sent to your phone.');
      return;
    }

    setLoading('phone');
    try {
      await confirmationResult.confirm(code);
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setLoading(null);
    }
  };

  const handleCheckVerified = async () => {
    clearAlerts();
    setLoading('verify');
    try {
      await refreshUser();
      if (user && !user.emailVerified) {
        setError('Your email is not verified yet. Please click the link in your inbox, then check again.');
      }
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setLoading(null);
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;
    clearAlerts();
    setLoading('verify');
    try {
      await resendVerificationEmail(user);
      setNotice(`Verification link re-sent to ${user.email}.`);
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen planner-canvas flex items-center justify-center p-4 sm:p-8">
      <div id="phone-recaptcha-container" />

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl"
      >
        {/* Left Burgundy Editorial Sanctuary */}
        <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-[620px] flex flex-col justify-between p-7 sm:p-9 text-white overflow-hidden">
          <img
            src={CURATED_ASSETS.heroVelvet}
            alt="Deep burgundy velvet botanical backdrop"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(165deg, rgba(75,16,56,0.78) 0%, rgba(103,20,63,0.72) 48%, rgba(75,16,56,0.95) 100%)',
            }}
          />

          <div className="relative z-10 flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm"
              style={{ background: 'linear-gradient(135deg, #D52B88 0%, #EA4DAB 100%)' }}
            >
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="font-editorial text-sm font-semibold tracking-wider">
                MY DREAM PLANNER
              </p>
              <p className="text-[11px] tracking-widest text-[#FCE3F1]/80 tabular-nums">
                2027 CLOUD EDITION
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-8 space-y-4">
            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold leading-tight text-white">
              Welcome Back, Dreamer!
            </h1>
            <p className="text-sm text-[#FCE3F1]/90 leading-relaxed">
              Your dreams, your goals, your journey. Pick up right where you left off.
            </p>
            <div className="pt-4 border-t border-white/15 space-y-2 text-xs text-[#FCE3F1]/85">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#F28CCB] shrink-0" />
                <span>Private cloud account synced seamlessly across laptop, phone &amp; tablet</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#F28CCB] shrink-0" />
                <span>Goals, habits, daily &amp; monthly plans, journal, vision board &amp; finances</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Authentication Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
          {needsEmailVerification && user ? (
            <div className="space-y-5 max-w-md mx-auto w-full">
              <div className="w-12 h-12 rounded-2xl bg-[var(--accent-tint)] text-[var(--accent-primary)] flex items-center justify-center">
                <Mail className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
                  Verify Your Email
                </h2>
                <p className="mt-1.5 text-sm text-[var(--text-muted)] leading-relaxed">
                  We sent a secure verification link to{' '}
                  <strong className="text-[var(--text-primary)]">{user.email}</strong>. Open the
                  link to confirm ownership and enter your private 2027 Dream Planner.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-[#C1125B]/10 border border-[#C1125B]/25 text-xs text-[#C1125B]"
                >
                  {error}
                </div>
              )}
              {notice && (
                <div
                  role="status"
                  className="p-3.5 rounded-xl bg-[var(--accent-tint)] border border-[var(--border-strong)] text-xs text-[var(--accent-primary)]"
                >
                  {notice}
                </div>
              )}

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  disabled={loading === 'verify'}
                  onClick={handleCheckVerified}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-medium text-white transition-opacity hover:opacity-95 disabled:opacity-60"
                  style={{ background: 'linear-gradient(135deg, #A51D65 0%, #D52B88 100%)' }}
                >
                  {loading === 'verify' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  I&rsquo;ve Verified My Email
                </button>

                <button
                  type="button"
                  disabled={loading === 'verify'}
                  onClick={handleResendVerification}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
                >
                  <RefreshCw className="w-4 h-4 text-[var(--accent-primary)]" />
                  Resend Verification Email
                </button>

                <button
                  type="button"
                  onClick={() => signOut()}
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--accent-primary)] py-2"
                >
                  Use a different account
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6 max-w-md mx-auto w-full">
              <div>
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
                  {tab === 'email' && emailMode === 'signup'
                    ? 'Create Your Account'
                    : tab === 'email' && emailMode === 'forgot'
                      ? 'Reset Your Password'
                      : 'Sign in to Your Planner'}
                </h2>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  One private cloud account keeps all your devices effortlessly in sync.
                </p>
              </div>

              {/* Continue with Google */}
              <button
                type="button"
                disabled={loading !== null}
                onClick={handleGoogleSignIn}
                className="w-full flex items-center justify-center gap-3 px-5 py-3 rounded-xl text-sm font-semibold border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-muted)] transition-colors shadow-xs disabled:opacity-60"
              >
                {loading === 'google' ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-primary)]" />
                ) : (
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                    />
                  </svg>
                )}
                <span>Continue with Google</span>
              </button>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-[var(--border-subtle)]" />
                <span className="text-xs text-[var(--text-muted)]">or continue with</span>
                <div className="h-px flex-1 bg-[var(--border-subtle)]" />
              </div>

              {/* Email vs Phone Method Selector */}
              <div
                className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--bg-muted)]"
                role="tablist"
                aria-label="Choose authentication method"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'email'}
                  onClick={() => {
                    setTab('email');
                    clearAlerts();
                  }}
                  className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2 px-2 sm:px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    tab === 'email'
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] font-semibold shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    <span className="hidden sm:inline">Continue with </span>Email
                  </span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'phone'}
                  onClick={() => {
                    setTab('phone');
                    clearAlerts();
                  }}
                  className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2 px-2 sm:px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    tab === 'phone'
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] font-semibold shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    <span className="hidden sm:inline">Continue with </span>Phone
                  </span>
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-[#C1125B]/10 border border-[#C1125B]/25 text-xs text-[#C1125B] leading-relaxed"
                >
                  {error}
                </div>
              )}

              {notice && (
                <div
                  role="status"
                  className="p-3.5 rounded-xl bg-[var(--accent-tint)] border border-[var(--border-strong)] text-xs text-[var(--accent-primary)] leading-relaxed"
                >
                  {notice}
                </div>
              )}

              {/* EMAIL AUTH FLOW */}
              {tab === 'email' && (
                <form onSubmit={handleEmailSubmit} className="space-y-4">
                  {emailMode === 'signup' && (
                    <div>
                      <label
                        htmlFor="auth-fullname"
                        className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                      >
                        Full Name
                      </label>
                      <input
                        id="auth-fullname"
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g., Subha Jena"
                        className="planner-input w-full px-3.5 py-2.5 rounded-xl text-sm"
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="planner-input w-full px-3.5 py-2.5 rounded-xl text-sm"
                    />
                  </div>

                  {emailMode !== 'forgot' && (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="auth-password"
                          className="block text-xs font-medium text-[var(--text-secondary)]"
                        >
                          Password
                        </label>
                        {emailMode === 'signin' && (
                          <button
                            type="button"
                            onClick={() => {
                              setEmailMode('forgot');
                              clearAlerts();
                            }}
                            className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
                          >
                            Forgot Password?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          id="auth-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete={
                            emailMode === 'signup' ? 'new-password' : 'current-password'
                          }
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={
                            emailMode === 'signup'
                              ? 'Create a secure password (6+ characters)'
                              : 'Enter your password'
                          }
                          className="planner-input w-full pl-3.5 pr-10 py-2.5 rounded-xl text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((s) => !s)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading !== null}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-medium text-white transition-opacity hover:opacity-95 disabled:opacity-60"
                    style={{
                      background: 'linear-gradient(135deg, #A51D65 0%, #D52B88 100%)',
                    }}
                  >
                    {loading === 'email' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : emailMode === 'forgot' ? (
                      <KeyRound className="w-4 h-4" />
                    ) : (
                      <ArrowRight className="w-4 h-4" />
                    )}
                    {emailMode === 'signin'
                      ? 'Sign In with Email'
                      : emailMode === 'signup'
                        ? 'Create Account'
                        : 'Send Password Reset Link'}
                  </button>

                  <div className="flex items-center justify-center gap-1.5 text-xs text-[var(--text-muted)] pt-1">
                    {emailMode === 'signin' ? (
                      <>
                        <span>New to My Dream Planner?</span>
                        <button
                          type="button"
                          onClick={() => {
                            setEmailMode('signup');
                            clearAlerts();
                          }}
                          className="font-semibold text-[var(--accent-primary)] hover:underline"
                        >
                          Create an account
                        </button>
                      </>
                    ) : (
                      <>
                        <span>Already have an account?</span>
                        <button
                          type="button"
                          onClick={() => {
                            setEmailMode('signin');
                            clearAlerts();
                          }}
                          className="font-semibold text-[var(--accent-primary)] hover:underline"
                        >
                          Back to Sign In
                        </button>
                      </>
                    )}
                  </div>
                </form>
              )}

              {/* PHONE NUMBER OTP AUTH FLOW */}
              {tab === 'phone' && (
                <>
                  {!confirmationResult ? (
                    <form onSubmit={handleSendOtp} className="space-y-4">
                      <div>
                        <label
                          htmlFor="auth-country-code"
                          className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                        >
                          Country Code
                        </label>
                        <select
                          id="auth-country-code"
                          value={countryCode}
                          onChange={(e) => setCountryCode(e.target.value)}
                          className="planner-input w-full px-3.5 py-2.5 rounded-xl text-sm"
                        >
                          {COUNTRY_CODES.map((c) => (
                            <option key={c.label} value={c.code}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="auth-phone"
                          className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                        >
                          Mobile Number
                        </label>
                        <div className="flex items-center gap-2">
                          <span className="px-3.5 py-2.5 rounded-xl text-sm font-medium tabular-nums bg-[var(--bg-muted)] text-[var(--text-primary)] border border-[var(--border-subtle)] shrink-0">
                            {countryCode}
                          </span>
                          <input
                            id="auth-phone"
                            type="tel"
                            inputMode="numeric"
                            autoComplete="tel-national"
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value)}
                            placeholder="9876543210"
                            className="planner-input flex-1 px-3.5 py-2.5 rounded-xl text-sm tabular-nums"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={loading !== null}
                        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-medium text-white transition-opacity hover:opacity-95 disabled:opacity-60"
                        style={{
                          background: 'linear-gradient(135deg, #A51D65 0%, #D52B88 100%)',
                        }}
                      >
                        {loading === 'phone' ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Phone className="w-4 h-4" />
                        )}
                        Send Verification OTP
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleVerifyOtp} className="space-y-4">
                      <div>
                        <label
                          htmlFor="auth-otp"
                          className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                        >
                          Enter 6-Digit OTP
                        </label>
                        <input
                          id="auth-otp"
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                          placeholder="123456"
                          className="planner-input w-full px-4 py-3 rounded-xl text-center text-lg font-semibold tracking-[0.35em] tabular-nums"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={loading !== null}
                        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-medium text-white transition-opacity hover:opacity-95 disabled:opacity-60"
                        style={{
                          background: 'linear-gradient(135deg, #A51D65 0%, #D52B88 100%)',
                        }}
                      >
                        {loading === 'phone' ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        Verify OTP &amp; Continue
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setConfirmationResult(null);
                          setOtpCode('');
                          clearAlerts();
                        }}
                        className="w-full text-xs text-[var(--text-muted)] hover:text-[var(--accent-primary)] py-1"
                      >
                        Change phone number or request a new code
                      </button>
                    </form>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
