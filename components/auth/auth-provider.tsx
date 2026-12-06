"use client";

import { translate } from "@/lib/i18n/translate";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AuthApiError, authDownload, authRequest, type ApiEnvelope, type AuthSession, type AuthUser, type HttpMethod } from "@/lib/auth-api";

type AuthContextValue = {
  user: AuthUser | null;
  accessToken: string | null;
  isCheckingSession: boolean;
  authenticatedRequest: <T>(path: string, options?: { method?: HttpMethod; body?: unknown }) => Promise<ApiEnvelope<T>>;
  authenticatedDownload: (path: string, options?: { method?: "GET" | "POST"; body?: unknown }) => Promise<Blob>;
  signIn: (email: string, password: string, rememberMe: boolean) => Promise<AuthUser>;
  signOut: () => Promise<void>;
  signOutEverywhere: () => Promise<void>;
  clearSession: () => void;
  updateUser: (user: AuthUser) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);
let refreshPromise: Promise<AuthSession | undefined> | null = null;

async function refreshSession(): Promise<AuthSession | undefined> {
  if (!refreshPromise) {
    refreshPromise = authRequest<AuthSession>("/auth/refresh-token")
      .then((response) => response.data)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

/** Le back signale (`X-Token-Expires-Soon`) qu'il reste peu de temps : on renouvelle avant le premier 401. */
function renewWhenExpiringSoon(headers: Headers): void {
  if (headers.get("x-token-expires-soon") !== "true") return;
  void refreshSession().then((session) => session && applyRefreshedSession?.(session)).catch(() => undefined);
}

let applyRefreshedSession: ((session: AuthSession) => void) | null = null;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const sessionVersion = useRef(0);

  useEffect(() => {
    applyRefreshedSession = (session) => {
      setUser(session.user);
      setAccessToken(session.access_token);
    };
    return () => {
      applyRefreshedSession = null;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const version = sessionVersion.current;

    void refreshSession()
      .then((session) => {
        if (active && version === sessionVersion.current && session) {
          setUser(session.user);
          setAccessToken(session.access_token);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setIsCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(
    async (email: string, password: string, rememberMe: boolean) => {
      sessionVersion.current += 1;
      const response = await authRequest<AuthSession>("/auth/login", {
        body: { email, password, remember_me: rememberMe, device_name: "web" },
      });
      if (!response.data) throw new Error(translate("auth.sessionCreateFailed"));

      setUser(response.data.user);
      setAccessToken(response.data.access_token);
      setIsCheckingSession(false);
      return response.data.user;
    },
    [],
  );

  const authenticatedRequest = useCallback(
    async <T,>(path: string, options: { method?: HttpMethod; body?: unknown } = {}) => {
      if (!accessToken) throw new AuthApiError(translate("auth.sessionExpired"), 401);

      try {
        return await authRequest<T>(path, { ...options, accessToken, onResponseHeaders: renewWhenExpiringSoon });
      } catch (error) {
        if (!(error instanceof AuthApiError) || error.status !== 401) throw error;

        const session = await refreshSession();
        if (!session) throw error;

        setUser(session.user);
        setAccessToken(session.access_token);
        return authRequest<T>(path, { ...options, accessToken: session.access_token });
      }
    },
    [accessToken],
  );

  const authenticatedDownload = useCallback(
    async (path: string, options: { method?: "GET" | "POST"; body?: unknown } = {}): Promise<Blob> => {
      if (!accessToken) throw new AuthApiError(translate("auth.sessionExpired"), 401);

      try {
        return await authDownload(path, accessToken, options);
      } catch (error) {
        if (!(error instanceof AuthApiError) || error.status !== 401) throw error;

        const session = await refreshSession();
        if (!session) throw error;

        setUser(session.user);
        setAccessToken(session.access_token);
        return authDownload(path, session.access_token, options);
      }
    },
    [accessToken],
  );

  const signOut = useCallback(async () => {
    await authenticatedRequest<void>("/auth/logout", {
      body: {},
    });
    sessionVersion.current += 1;
    setUser(null);
    setAccessToken(null);
  }, [authenticatedRequest]);

  const signOutEverywhere = useCallback(async () => {
    await authenticatedRequest<void>("/auth/logout-all", { body: {} });
    sessionVersion.current += 1;
    setUser(null);
    setAccessToken(null);
  }, [authenticatedRequest]);

  const clearSession = useCallback(() => {
    sessionVersion.current += 1;
    setUser(null);
    setAccessToken(null);
  }, []);

  const updateUser = useCallback((next: AuthUser) => setUser(next), []);

  const value = useMemo(
    () => ({ user, accessToken, isCheckingSession, authenticatedRequest, authenticatedDownload, signIn, signOut, signOutEverywhere, clearSession, updateUser }),
    [user, accessToken, isCheckingSession, authenticatedRequest, authenticatedDownload, signIn, signOut, signOutEverywhere, clearSession, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth doit être utilisé dans AuthProvider.");
  return context;
}
