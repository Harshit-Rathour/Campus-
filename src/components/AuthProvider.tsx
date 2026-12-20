import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  User,
} from 'firebase/auth';
import {
  DEFAULT_SETTINGS_VALUES,
  FontSizeOption,
  ThemeMode,
  UserPrivateContact,
  UserProfile,
  UserSettings,
} from '../types';
import {
  auth,
  googleProvider,
  isBootstrappedAdminEmail,
  testConnection,
} from '../lib/firebase';
import {
  ensureAdminRecordForBootstrap,
  fetchAdminRecord,
  fetchUserContact,
  fetchUserProfile,
  fetchUserSettings,
} from '../lib/firestore';

interface AuthActionResult {
  ok: boolean;
  message?: string;
}

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  profile: UserProfile | null;
  contact: UserPrivateContact | null;
  settings: UserSettings | null;
  isAdmin: boolean;
  needsOnboarding: boolean;
  needsEmailVerification: boolean;
  authError: string;
  signingIn: boolean;
  signInWithGoogle: (preferredPortal?: 'student' | 'admin') => Promise<void>;
  signInWithEmail: (
    email: string,
    password: string,
    preferredPortal?: 'student' | 'admin'
  ) => Promise<AuthActionResult>;
  registerWithEmail: (
    email: string,
    password: string,
    preferredPortal?: 'student' | 'admin'
  ) => Promise<AuthActionResult>;
  resetPassword: (email: string) => Promise<AuthActionResult>;
  resendVerificationEmail: () => Promise<AuthActionResult>;
  refreshVerificationStatus: () => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
  refreshUserData: () => Promise<void>;
  applyThemePreview: (theme: ThemeMode, fontSize: FontSizeOption) => void;
  clearAuthError: () => void;
  preferredPortal: 'student' | 'admin';
  setPreferredPortal: (p: 'student' | 'admin') => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function formatAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled yet. In the Firebase Console, open Authentication → Sign-in method, enable Email/Password, and click Save.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email address or password. Please check your details and try again.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email address. Switch to Sign in instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return '';
    default:
      return error instanceof Error ? error.message : 'Unable to complete authentication.';
  }
}

function applyHtmlAppearance(theme: ThemeMode, fontSize: FontSizeOption) {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.classList.remove('text-small', 'text-medium', 'text-large');
  root.classList.add(`text-${fontSize}`);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [contact, setContact] = useState<UserPrivateContact | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [preferredPortal, setPreferredPortal] = useState<'student' | 'admin'>('student');

  useEffect(() => {
    void testConnection();
  }, []);

  const loadAccountState = useCallback(async (user: User | null) => {
    if (!user) {
      setProfile(null);
      setContact(null);
      setSettings(null);
      setIsAdmin(false);
      applyHtmlAppearance('light', 'medium');
      return;
    }

    const bootstrapped = isBootstrappedAdminEmail(user.email, user.emailVerified);
    if (bootstrapped) {
      try {
        await ensureAdminRecordForBootstrap(
          user.uid,
          user.displayName || 'Harshit Rathour',
          user.email || ''
        );
      } catch (err) {
        console.warn('Bootstrap admin check warning:', err);
      }
    }

    const [loadedProfile, loadedContact, loadedSettings, adminDoc] = await Promise.all([
      fetchUserProfile(user.uid).catch(() => null),
      fetchUserContact(user.uid).catch(() => null),
      fetchUserSettings(user.uid).catch(() => null),
      fetchAdminRecord(user.uid).catch(() => null),
    ]);

    setProfile(loadedProfile);
    setContact(loadedContact);
    setSettings(loadedSettings);
    setIsAdmin(Boolean(bootstrapped || adminDoc));

    const theme = loadedSettings?.theme ?? DEFAULT_SETTINGS_VALUES.theme;
    const fontSize = loadedSettings?.fontSize ?? DEFAULT_SETTINGS_VALUES.fontSize;
    applyHtmlAppearance(theme, fontSize);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setEmailVerified(Boolean(user?.emailVerified));
      try {
        await loadAccountState(user);
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [loadAccountState]);

  const signInWithGoogle = useCallback(
    async (portal: 'student' | 'admin' = 'student') => {
      setAuthError('');
      setPreferredPortal(portal);
      setSigningIn(true);
      try {
        const res = await signInWithPopup(auth, googleProvider);
        if (res.user && !res.user.emailVerified) {
          setAuthError('Please verify your email address to access Campus Care.');
        }
      } catch (error) {
        const msg = formatAuthError(error);
        if (msg) setAuthError(msg);
      } finally {
        setSigningIn(false);
      }
    },
    []
  );

  const signInWithEmail = useCallback(
    async (
      email: string,
      password: string,
      portal: 'student' | 'admin' = 'student'
    ): Promise<AuthActionResult> => {
      setAuthError('');
      setPreferredPortal(portal);
      setSigningIn(true);
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        if (cred.user && !cred.user.emailVerified) {
          return {
            ok: true,
            message: 'Signed in. Please verify your email address to continue.',
          };
        }
        return { ok: true };
      } catch (error) {
        const msg = formatAuthError(error);
        setAuthError(msg);
        return { ok: false, message: msg };
      } finally {
        setSigningIn(false);
      }
    },
    []
  );

  const registerWithEmail = useCallback(
    async (
      email: string,
      password: string,
      portal: 'student' | 'admin' = 'student'
    ): Promise<AuthActionResult> => {
      setAuthError('');
      setPreferredPortal(portal);
      setSigningIn(true);
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        try {
          await sendEmailVerification(cred.user);
        } catch (verifyErr) {
          console.warn('Email verification send warning:', verifyErr);
        }
        return {
          ok: true,
          message: 'Account created! A verification link has been sent to your email inbox.',
        };
      } catch (error) {
        const msg = formatAuthError(error);
        setAuthError(msg);
        return { ok: false, message: msg };
      } finally {
        setSigningIn(false);
      }
    },
    []
  );

  const resetPassword = useCallback(async (email: string): Promise<AuthActionResult> => {
    setAuthError('');
    const clean = email.trim();
    if (!clean) {
      const msg = 'Enter your email address first to receive a password reset link.';
      setAuthError(msg);
      return { ok: false, message: msg };
    }
    try {
      await sendPasswordResetEmail(auth, clean);
      return { ok: true, message: `Password reset email sent to ${clean}.` };
    } catch (error) {
      const msg = formatAuthError(error);
      setAuthError(msg);
      return { ok: false, message: msg };
    }
  }, []);

  const resendVerificationEmail = useCallback(async (): Promise<AuthActionResult> => {
    if (!auth.currentUser) {
      return { ok: false, message: 'No active user session found.' };
    }
    try {
      await sendEmailVerification(auth.currentUser);
      return { ok: true, message: `Verification email sent to ${auth.currentUser.email}.` };
    } catch (error) {
      return { ok: false, message: formatAuthError(error) };
    }
  }, []);

  const refreshVerificationStatus = useCallback(async (): Promise<AuthActionResult> => {
    if (!auth.currentUser) {
      return { ok: false, message: 'No active user session found.' };
    }
    try {
      await reload(auth.currentUser);
      await auth.currentUser.getIdToken(true);
      const updated = auth.currentUser;
      if (updated.emailVerified) {
        setEmailVerified(true);
        await loadAccountState(updated);
        return { ok: true, message: 'Email verified successfully.' };
      }
      return {
        ok: false,
        message: 'Email is not verified yet. Please click the link in your inbox and try again.',
      };
    } catch (error) {
      return { ok: false, message: formatAuthError(error) };
    }
  }, [loadAccountState]);

  const signOut = useCallback(async () => {
    setAuthError('');
    await firebaseSignOut(auth);
  }, []);

  const refreshUserData = useCallback(async () => {
    if (auth.currentUser) {
      await loadAccountState(auth.currentUser);
    }
  }, [loadAccountState]);

  const applyThemePreview = useCallback((theme: ThemeMode, fontSize: FontSizeOption) => {
    applyHtmlAppearance(theme, fontSize);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(''), []);

  const needsEmailVerification = Boolean(
    authReady && firebaseUser && !emailVerified
  );
  const needsOnboarding = Boolean(
    authReady && firebaseUser && emailVerified && !profile
  );

  return (
    <AuthContext.Provider
      value={{
        authReady,
        firebaseUser,
        profile,
        contact,
        settings,
        isAdmin,
        needsOnboarding,
        needsEmailVerification,
        authError,
        signingIn,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        resetPassword,
        resendVerificationEmail,
        refreshVerificationStatus,
        signOut,
        refreshUserData,
        applyThemePreview,
        clearAuthError,
        preferredPortal,
        setPreferredPortal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
