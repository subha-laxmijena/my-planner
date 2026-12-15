import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Link2,
  Loader2,
  LogOut,
  Mail,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { ConfirmationResult, RecaptchaVerifier } from 'firebase/auth';
import { useAuth } from '../../context/AuthContext';
import { usePlanner } from '../../context/PlannerContext';
import {
  authFetch,
  changeAccountPassword,
  createPhoneRecaptcha,
  deleteFirebaseUser,
  formatFirebaseAuthError,
  linkGoogleToAccount,
  reauthenticateGoogle,
  requestEmailChange,
  resendVerificationEmail,
  startPhoneLink,
} from '../../lib/firebase';
import { Modal } from '../ui/Modal';

const COUNTRY_CODES = [
  { code: '+91', label: 'India (+91)' },
  { code: '+1', label: 'US / Canada (+1)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+971', label: 'UAE (+971)' },
  { code: '+65', label: 'Singapore (+65)' },
  { code: '+61', label: 'Australia (+61)' },
];

export const AccountSettingsSection: React.FC = () => {
  const { user, refreshUser, signOut } = useAuth();
  const { accountCreatedAt, celebrate } = usePlanner();

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Change Email
  const [newEmail, setNewEmail] = useState('');

  // Change Password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Link Phone Number
  const [phoneCountry, setPhoneCountry] = useState('+91');
  const [phoneInput, setPhoneInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [phoneConfirm, setPhoneConfirm] = useState<ConfirmationResult | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  // Delete Account Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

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

  if (!user) return null;

  const providerIds = user.providerData.map((p) => p.providerId);
  const hasGoogle = providerIds.includes('google.com');
  const hasPassword = providerIds.includes('password');
  const hasPhone = providerIds.includes('phone') || Boolean(user.phoneNumber);

  const createdLabel = (() => {
    const raw = accountCreatedAt || user.metadata.creationTime;
    if (!raw) return 'Active';
    const d = new Date(raw);
    return Number.isNaN(d.getTime())
      ? raw
      : d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  })();

  const handleLinkGoogle = async () => {
    setFeedback(null);
    setBusyAction('link-google');
    try {
      await linkGoogleToAccount(user);
      await refreshUser();
      setFeedback({ ok: true, msg: 'Google account linked successfully.' });
      celebrate('Google sign-in linked to your account.');
    } catch (err) {
      setFeedback({ ok: false, msg: formatFirebaseAuthError(err) });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendPhoneLinkOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const digits = phoneInput.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      setFeedback({ ok: false, msg: 'Please enter a valid mobile number.' });
      return;
    }
    const fullNumber = `${phoneCountry}${digits}`;
    setBusyAction('link-phone');
    try {
      if (recaptchaRef.current) {
        try {
          recaptchaRef.current.clear();
        } catch {
          // ignore
        }
      }
      const verifier = createPhoneRecaptcha('settings-phone-recaptcha');
      recaptchaRef.current = verifier;
      const result = await startPhoneLink(user, fullNumber, verifier);
      setPhoneConfirm(result);
      setFeedback({ ok: true, msg: `OTP sent to ${fullNumber}. Enter the 6-digit code to link.` });
    } catch (err) {
      setFeedback({ ok: false, msg: formatFirebaseAuthError(err) });
    } finally {
      setBusyAction(null);
    }
  };

  const handleConfirmPhoneLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneConfirm) return;
    setFeedback(null);
    setBusyAction('link-phone');
    try {
      await phoneConfirm.confirm(otpInput.trim());
      await refreshUser();
      setPhoneConfirm(null);
      setPhoneInput('');
      setOtpInput('');
      setFeedback({ ok: true, msg: 'Phone number verified and linked to your account.' });
      celebrate('Phone number linked to your account.');
    } catch (err) {
      setFeedback({ ok: false, msg: formatFirebaseAuthError(err) });
    } finally {
      setBusyAction(null);
    }
  };

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!newEmail.trim() || !newEmail.includes('@')) {
      setFeedback({ ok: false, msg: 'Please enter a valid new email address.' });
      return;
    }
    setBusyAction('change-email');
    try {
      await requestEmailChange(user, newEmail.trim());
      setNewEmail('');
      setFeedback({
        ok: true,
        msg: 'Verification link sent to your new email address. Confirm it to complete the change.',
      });
    } catch (err) {
      setFeedback({ ok: false, msg: formatFirebaseAuthError(err) });
    } finally {
      setBusyAction(null);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (newPassword.length < 6) {
      setFeedback({ ok: false, msg: 'New password must be at least 6 characters.' });
      return;
    }
    setBusyAction('change-password');
    try {
      await changeAccountPassword(user, currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setFeedback({ ok: true, msg: 'Password updated securely.' });
      celebrate('Your account password has been updated.');
    } catch (err) {
      setFeedback({ ok: false, msg: formatFirebaseAuthError(err) });
    } finally {
      setBusyAction(null);
    }
  };

  const handleResendVerification = async () => {
    setFeedback(null);
    setBusyAction('verify-email');
    try {
      await resendVerificationEmail(user);
      setFeedback({ ok: true, msg: `Verification link sent to ${user.email}.` });
    } catch (err) {
      setFeedback({ ok: false, msg: formatFirebaseAuthError(err) });
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') return;
    setFeedback(null);
    setBusyAction('delete-account');
    try {
      // 1. Delete all relational cloud data owned by this verified UID
      const res = await authFetch('/api/account', { method: 'DELETE' });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as { error?: string }).error || 'Unable to erase cloud data.');
      }

      // 2. Delete the Firebase Auth user account (re-auth Google if needed)
      try {
        await deleteFirebaseUser(user);
      } catch (authErr) {
        const code =
          typeof authErr === 'object' && authErr !== null && 'code' in authErr
            ? String((authErr as { code?: unknown }).code)
            : '';
        if (code === 'auth/requires-recent-login' && hasGoogle) {
          await reauthenticateGoogle(user);
          await deleteFirebaseUser(user);
        } else {
          throw authErr;
        }
      }

      setDeleteModalOpen(false);
    } catch (err) {
      setFeedback({ ok: false, msg: formatFirebaseAuthError(err) });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <section className="planner-card rounded-2xl p-6 space-y-6">
      <div id="settings-phone-recaptcha" />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
            Account &amp; Cloud Sync Security
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            One account keeps your 2027 Dream Planner synced securely across all your devices.
          </p>
        </div>

        <button
          type="button"
          onClick={() => signOut()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-muted)] whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          Log Out
        </button>
      </div>

      {feedback && (
        <div
          role={feedback.ok ? 'status' : 'alert'}
          className={`p-3.5 rounded-xl text-xs leading-relaxed border ${
            feedback.ok
              ? 'bg-[var(--accent-tint)] border-[var(--border-strong)] text-[var(--accent-primary)]'
              : 'bg-[#C1125B]/10 border-[#C1125B]/25 text-[#C1125B]'
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {/* Account Overview */}
      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="p-3.5 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)]">
          <dt className="text-[var(--text-muted)]">Email Address</dt>
          <dd className="mt-1 font-medium text-[var(--text-primary)] truncate">
            {user.email || 'Not linked'}
          </dd>
          {user.email && !user.emailVerified && (
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={busyAction === 'verify-email'}
              className="mt-1 text-[11px] font-medium text-[var(--accent-primary)] hover:underline"
            >
              Verify email
            </button>
          )}
        </div>

        <div className="p-3.5 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)]">
          <dt className="text-[var(--text-muted)]">Phone Number</dt>
          <dd className="mt-1 font-medium text-[var(--text-primary)] tabular-nums">
            {user.phoneNumber || 'Not linked'}
          </dd>
        </div>

        <div className="p-3.5 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)]">
          <dt className="text-[var(--text-muted)]">Member Since</dt>
          <dd className="mt-1 font-medium text-[var(--text-primary)] tabular-nums">
            {createdLabel}
          </dd>
        </div>

        <div className="p-3.5 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)]">
          <dt className="text-[var(--text-muted)]">Account ID</dt>
          <dd className="mt-1 font-mono text-[11px] text-[var(--text-secondary)] truncate">
            {user.uid.slice(0, 14)}&hellip;
          </dd>
        </div>
      </dl>

      {/* Linked Sign-In Methods */}
      <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
        <h4 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
          <Link2 className="w-4 h-4 text-[var(--accent-primary)]" />
          Linked Authentication Methods
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] flex items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-[var(--text-primary)]">Google</p>
              <p className="text-[var(--text-muted)] mt-0.5">
                {hasGoogle ? 'Connected' : 'Not linked'}
              </p>
            </div>
            {hasGoogle ? (
              <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
            ) : (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleLinkGoogle}
                className="px-3 py-1.5 rounded-lg font-medium bg-[var(--accent-tint)] text-[var(--accent-primary)] hover:opacity-90 whitespace-nowrap"
              >
                {busyAction === 'link-google' ? 'Linking...' : 'Link Google'}
              </button>
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] flex items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-[var(--text-primary)]">Email &amp; Password</p>
              <p className="text-[var(--text-muted)] mt-0.5">
                {hasPassword ? 'Connected' : user.email ? 'Via Google' : 'Not linked'}
              </p>
            </div>
            <ShieldCheck
              className={`w-4 h-4 shrink-0 ${
                hasPassword || user.email
                  ? 'text-[var(--accent-primary)]'
                  : 'text-[var(--text-muted)] opacity-50'
              }`}
            />
          </div>

          <div className="p-3.5 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] flex items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-[var(--text-primary)]">Phone OTP</p>
              <p className="text-[var(--text-muted)] mt-0.5 tabular-nums">
                {hasPhone ? user.phoneNumber || 'Connected' : 'Not linked'}
              </p>
            </div>
            {hasPhone && <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />}
          </div>
        </div>
      </div>

      {/* Change Email, Password & Link/Change Phone */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[var(--border-subtle)]">
        {/* Change Email */}
        <form
          onSubmit={handleChangeEmail}
          className="p-4 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] space-y-3"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <Mail className="w-4 h-4 text-[var(--accent-primary)]" />
            Change Email Address
          </div>
          <input
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="new-email@example.com"
            aria-label="New email address"
            className="planner-input w-full px-3 py-2 rounded-xl text-xs"
          />
          <button
            type="submit"
            disabled={busyAction !== null}
            className="px-4 py-2 rounded-xl text-xs font-medium text-white bg-[var(--accent-primary)] disabled:opacity-60"
          >
            {busyAction === 'change-email' ? 'Sending...' : 'Send Verification Link'}
          </button>
        </form>

        {/* Change Password */}
        <form
          onSubmit={handleChangePassword}
          className="p-4 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] space-y-3"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <KeyRound className="w-4 h-4 text-[var(--accent-primary)]" />
            Change Password
          </div>
          {hasPassword && (
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              aria-label="Current password"
              className="planner-input w-full px-3 py-2 rounded-xl text-xs"
            />
          )}
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (6+ characters)"
            aria-label="New password"
            className="planner-input w-full px-3 py-2 rounded-xl text-xs"
          />
          <button
            type="submit"
            disabled={busyAction !== null}
            className="px-4 py-2 rounded-xl text-xs font-medium text-white bg-[var(--accent-primary)] disabled:opacity-60"
          >
            {busyAction === 'change-password' ? 'Updating...' : 'Update Password'}
          </button>
        </form>

        {/* Link / Update Phone Number */}
        <div className="md:col-span-2 p-4 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <Phone className="w-4 h-4 text-[var(--accent-primary)]" />
            {hasPhone ? 'Change Linked Phone Number' : 'Link Phone Number (OTP)'}
          </div>
          {!phoneConfirm ? (
            <form onSubmit={handleSendPhoneLinkOtp} className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Country code for phone linking"
                value={phoneCountry}
                onChange={(e) => setPhoneCountry(e.target.value)}
                className="planner-input px-3 py-2 rounded-xl text-xs"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.label} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                type="tel"
                inputMode="numeric"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="9876543210"
                aria-label="Phone number to link"
                className="planner-input flex-1 min-w-[160px] px-3 py-2 rounded-xl text-xs tabular-nums"
              />
              <button
                type="submit"
                disabled={busyAction !== null}
                className="px-4 py-2 rounded-xl text-xs font-medium text-white bg-[var(--accent-primary)] whitespace-nowrap disabled:opacity-60"
              >
                {busyAction === 'link-phone' ? 'Sending OTP...' : 'Send OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleConfirmPhoneLink} className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit OTP"
                aria-label="Phone linking OTP code"
                className="planner-input w-44 px-3 py-2 rounded-xl text-xs tabular-nums tracking-widest"
              />
              <button
                type="submit"
                disabled={busyAction !== null}
                className="px-4 py-2 rounded-xl text-xs font-medium text-white bg-[var(--accent-primary)] whitespace-nowrap"
              >
                Verify &amp; Link
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhoneConfirm(null);
                  setOtpInput('');
                }}
                className="text-xs text-[var(--text-muted)] hover:text-[var(--accent-primary)] px-2"
              >
                Cancel
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Danger Zone: Permanent Account Deletion */}
      <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold text-[#C1125B] flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4" />
            Delete Account Permanently
          </h4>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Permanently erases your account and all synced goals, journal entries, finances, and photos.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setDeleteConfirmText('');
            setDeleteModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-[#C1125B] border border-[#C1125B]/30 hover:bg-[#C1125B]/10 whitespace-nowrap shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete Account
        </button>
      </div>

      <Modal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Permanently Delete Your Account?"
        subtitle="This action cannot be undone."
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Deleting your account will permanently erase your profile, goals, daily and monthly
            plans, habits, calendar events, journal entries, financial records, vision board photos,
            and cloud backups across all devices.
          </p>
          <div>
            <label
              htmlFor="delete-confirm-input"
              className="block text-xs font-medium text-[var(--text-primary)] mb-1.5"
            >
              Type <strong>DELETE</strong> to confirm permanent removal
            </label>
            <input
              id="delete-confirm-input"
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="DELETE"
              className="planner-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDeleteModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={
                deleteConfirmText.trim().toUpperCase() !== 'DELETE' ||
                busyAction === 'delete-account'
              }
              onClick={handleDeleteAccount}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-sm font-medium text-white bg-[#C1125B] disabled:opacity-50"
            >
              {busyAction === 'delete-account' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
              Delete Forever
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
};
