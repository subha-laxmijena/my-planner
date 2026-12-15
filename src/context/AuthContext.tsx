import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, logOut as firebaseLogOut } from '../lib/firebase';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  emailVerified: boolean;
  needsEmailVerification: boolean;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [versionTick, setVersionTick] = useState(0);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const refreshUser = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    setUser(auth.currentUser);
    setVersionTick((t) => t + 1);
  }, []);

  const signOut = useCallback(async () => {
    await firebaseLogOut();
  }, []);

  const isPasswordOnly = Boolean(
    user &&
      user.providerData.length > 0 &&
      user.providerData.every((p) => p.providerId === 'password')
  );

  const emailVerified = Boolean(user?.emailVerified || !isPasswordOnly);
  const needsEmailVerification = Boolean(user && isPasswordOnly && !user.emailVerified);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authReady,
      emailVerified,
      needsEmailVerification,
      refreshUser,
      signOut,
    }),
    // versionTick forces context re-render after user.reload() mutates Firebase User fields in place
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, authReady, emailVerified, needsEmailVerification, refreshUser, signOut, versionTick]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
