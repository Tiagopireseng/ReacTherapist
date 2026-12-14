import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { getFirebaseApp, isFirebaseEnabled } from './firebase';
import { seedDemoData } from './seed';

interface User {
  email: string;
  demo: boolean;
}
interface AuthState {
  user: User | null;
  ready: boolean;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
}

const AuthCtx = createContext<AuthState | null>(null);
const DEMO_KEY = 'rt:session';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isFirebaseEnabled) {
      const email = sessionStorage.getItem(DEMO_KEY);
      setUser(email ? { email, demo: true } : null);
      setReady(true);
      return;
    }
    let unsub = () => {};
    import('firebase/auth').then(({ getAuth, onAuthStateChanged }) => {
      unsub = onAuthStateChanged(getAuth(getFirebaseApp()), (u) => {
        setUser(u?.email ? { email: u.email, demo: false } : null);
        setReady(true);
      });
    });
    return () => unsub();
  }, []);

  const value: AuthState = {
    user,
    ready,
    async signIn(email, password) {
      if (!isFirebaseEnabled) {
        seedDemoData();
        sessionStorage.setItem(DEMO_KEY, email || 'demo@lousirpsi.com.br');
        setUser({ email: email || 'demo@lousirpsi.com.br', demo: true });
        return;
      }
      const { getAuth, signInWithEmailAndPassword } = await import('firebase/auth');
      await signInWithEmailAndPassword(getAuth(getFirebaseApp()), email, password);
    },
    async signOut() {
      if (!isFirebaseEnabled) {
        sessionStorage.removeItem(DEMO_KEY);
        setUser(null);
        return;
      }
      const { getAuth, signOut } = await import('firebase/auth');
      await signOut(getAuth(getFirebaseApp()));
    },
  };
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error('useAuth fora do AuthProvider');
  return ctx;
}
