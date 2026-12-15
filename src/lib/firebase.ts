import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  getAuth,
  GoogleAuthProvider,
  linkWithPhoneNumber,
  linkWithPopup,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  RecaptchaVerifier,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  verifyBeforeUpdateEmail,
  type ConfirmationResult,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Keep sessions persisted cleanly across refreshes
setPersistence(auth, browserLocalPersistence).catch(() => {
  // fallback to default persistence
});

export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

export function signInWithGoogle() {
  return signInWithPopup(auth, googleAuthProvider);
}

export async function signUpWithEmail(email: string, password: string, fullName: string) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (fullName.trim()) {
    await updateProfile(cred.user, { displayName: fullName.trim() });
  }
  await sendEmailVerification(cred.user);
  return cred;
}

export function signInWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export function requestPasswordReset(email: string) {
  return sendPasswordResetEmail(auth, email.trim());
}

export function resendVerificationEmail(user: User) {
  return sendEmailVerification(user);
}

export function createPhoneRecaptcha(containerId: string): RecaptchaVerifier {
  return new RecaptchaVerifier(auth, containerId, {
    size: 'invisible',
  });
}

export function startPhoneSignIn(
  phoneE164: string,
  verifier: RecaptchaVerifier
): Promise<ConfirmationResult> {
  return signInWithPhoneNumber(auth, phoneE164, verifier);
}

export function linkGoogleToAccount(user: User) {
  return linkWithPopup(user, googleAuthProvider);
}

export function startPhoneLink(
  user: User,
  phoneE164: string,
  verifier: RecaptchaVerifier
): Promise<ConfirmationResult> {
  return linkWithPhoneNumber(user, phoneE164, verifier);
}

export function requestEmailChange(user: User, newEmail: string) {
  return verifyBeforeUpdateEmail(user, newEmail.trim());
}

export async function changeAccountPassword(
  user: User,
  currentPassword: string,
  newPassword: string
) {
  if (user.email && currentPassword) {
    const cred = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, cred);
  }
  await updatePassword(user, newPassword);
}

export async function reauthenticateGoogle(user: User) {
  return reauthenticateWithPopup(user, googleAuthProvider);
}

export function deleteFirebaseUser(user: User) {
  return deleteUser(user);
}

export function logOut() {
  return signOut(auth);
}

export async function getFreshIdToken(forceRefresh = false): Promise<string> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) {
    throw new Error('You must be signed in to access your cloud planner.');
  }
  return user.getIdToken(forceRefresh);
}

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const token = await getFreshIdToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}

export function formatFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please try again or reset your password.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email. Sign in with your existing method and link accounts in Settings.';
    case 'auth/weak-password':
      return 'Please choose a stronger password with at least 6 characters.';
    case 'auth/account-exists-with-different-credential':
      return 'This email is already linked to another sign-in method. Sign in with your original method first, then link providers in Account Settings.';
    case 'auth/credential-already-in-use':
      return 'This credential is already linked to another account.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing authentication.';
    case 'auth/popup-blocked':
      return 'Pop-up was blocked by your browser. Please allow pop-ups for this site and try again.';
    case 'auth/invalid-phone-number':
      return 'Please enter a valid phone number including digits without spaces.';
    case 'auth/invalid-verification-code':
      return 'That OTP code is invalid. Please double-check and try again.';
    case 'auth/code-expired':
      return 'This OTP code has expired. Please request a new code.';
    case 'auth/too-many-requests':
      return 'Too many attempts right now. Please wait a moment and try again.';
    case 'auth/requires-recent-login':
      return 'For your security, please sign out and sign back in (or re-verify) before completing this sensitive change.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled yet in Firebase Console (Authentication → Sign-in method). You can use Continue with Google immediately, or enable Email/Phone in Firebase Console.';
    case 'auth/network-request-failed':
      return 'Network unavailable. Please check your internet connection and try again.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}
