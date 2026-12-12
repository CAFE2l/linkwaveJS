"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import { auth } from "@/lib/firebase/client";

type AuthContextType = {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signInWithGoogle: async () => {},
  logout: async () => {},
});

async function createServerSession(idToken: string): Promise<void> {
  const response = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      code?: string;
    } | null;
    throw new Error(body?.code ?? `SESSION_HTTP_${response.status}`);
  }
}

// Server session creation is single-path: only the onAuthStateChanged
// listener below POSTs /api/auth/session. signInWithGoogle only waits for
// the listener's outcome so the login UI can surface server errors.
type PendingSessionResolve = (errorCode: string | null) => void;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const syncedUidRef = useRef<string | null>(null);
  const pendingSessionRef = useRef<PendingSessionResolve | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);

      if (!firebaseUser) {
        pendingSessionRef.current?.(null);
        pendingSessionRef.current = null;
        return;
      }

      if (syncedUidRef.current === firebaseUser.uid) return;

      let errorCode: string | null = null;
      try {
        const idToken = await firebaseUser.getIdToken();
        await createServerSession(idToken);
        syncedUidRef.current = firebaseUser.uid;
      } catch (error: unknown) {
        errorCode =
          error instanceof Error ? error.message : "SESSION_UNKNOWN_ERROR";
        console.error("Session synchronization failed:", errorCode);
        // During an active login, do not leave the user half-logged-in:
        // drop the Firebase session so the UI can show the server error.
        // On a page reload (no pending login) an existing __session cookie
        // may still be valid, so keep the Firebase session.
        if (pendingSessionRef.current) {
          try {
            await firebaseSignOut(auth);
          } catch (signOutError: unknown) {
            console.error(
              "Sign out after failed session:",
              signOutError instanceof Error
                ? signOutError.message
                : "SIGN_OUT_UNKNOWN_ERROR",
            );
          }
        }
      }

      pendingSessionRef.current?.(errorCode);
      pendingSessionRef.current = null;
    });
    return unsubscribe;
  }, []);

  async function signInWithGoogle() {
    const provider = new GoogleAuthProvider();
    provider.addScope("profile");
    provider.addScope("email");
    await signInWithPopup(auth, provider);

    if (syncedUidRef.current === auth.currentUser?.uid) return;

    const errorCode = await new Promise<string | null>((resolve) => {
      pendingSessionRef.current = resolve;
      // Safety net: never hang the login UI if the listener misses the event.
      window.setTimeout(() => {
        if (pendingSessionRef.current === resolve) {
          pendingSessionRef.current = null;
          resolve("SESSION_TIMEOUT");
        }
      }, 15000);
    });

    if (errorCode) throw new Error(errorCode);
  }

  async function logout() {
    await fetch("/api/auth/session", { method: "DELETE" });
    syncedUidRef.current = null;
    await firebaseSignOut(auth);
  }

  return (
    <AuthContext.Provider value={{ user, loading, signInWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
