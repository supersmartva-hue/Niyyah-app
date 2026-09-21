import { DEV_AUTH_BYPASS, auth, googleProvider } from "@/lib/firebase";
import {
  User as FirebaseUser,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { createContext, ReactNode, useContext, useEffect, useState } from "react";

interface AuthContextValue {
  user: FirebaseUser | null;
  loading: boolean;
  signUp: (email: string, password: string) => Promise<void>;
  logIn: (email: string, password: string) => Promise<void>;
  logOut: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (DEV_AUTH_BYPASS) {
      setLoading(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const value: AuthContextValue = {
    user,
    loading,
    signUp: async (email, password) => {
      if (DEV_AUTH_BYPASS) return;
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      await sendEmailVerification(credential.user);
    },
    logIn: async (email, password) => {
      if (DEV_AUTH_BYPASS) return;
      await signInWithEmailAndPassword(auth, email, password);
    },
    logOut: async () => {
      if (DEV_AUTH_BYPASS) return;
      await signOut(auth);
    },
    signInWithGoogle: async () => {
      if (DEV_AUTH_BYPASS) return;
      await signInWithPopup(auth, googleProvider);
    },
    resetPassword: async (email) => {
      if (DEV_AUTH_BYPASS) return;
      await sendPasswordResetEmail(auth, email);
    },
    getIdToken: async () => {
      if (DEV_AUTH_BYPASS) return null;
      return auth.currentUser ? auth.currentUser.getIdToken() : null;
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
