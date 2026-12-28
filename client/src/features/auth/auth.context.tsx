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
  login as loginApi,
  logout as logoutApi,
  refresh,
  getMe,
  type AuthUser,
} from "@/services/auth.service";

import { tokenService } from "@/services/token.service";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

type AuthContextType = {
  user: AuthUser | null;
  status: AuthStatus;
  isAuthenticated: boolean;
  isLoggingOut: boolean;
  logoutError: string | null;

  login: (email: string, password: string) => Promise<void>;

  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);

  const [status, setStatus] = useState<AuthStatus>("loading");

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [logoutError, setLogoutError] = useState<string | null>(null);

  const authVersion = useRef(0);

  useEffect(() => {
    return tokenService.subscribeToSessionEnd(() => {
      authVersion.current += 1;

      setUser(null);
      setStatus("unauthenticated");
    });
  }, []);

  useEffect(() => {
    let cancelled = false;

    const currentVersion = authVersion.current;

    const isCurrent = () =>
      !cancelled && currentVersion === authVersion.current;

    const restoreSession = async () => {
      try {
        await refresh();

        if (!isCurrent()) return;

        const currentUser = await getMe();

        if (!isCurrent()) return;

        setUser(currentUser);
        setStatus("authenticated");
      } catch {
        if (!isCurrent()) return;

        tokenService.clearAccessToken();

        setUser(null);
        setStatus("unauthenticated");
      }
    };

    void restoreSession();

    return () => {
      cancelled = true;
    };
  }, []);

  const login = async (email: string, password: string): Promise<void> => {
    if (isLoggingOut || logoutError) {
      throw new Error("Vui lòng hoàn tất đăng xuất trước.");
    }

    const currentVersion = authVersion.current;

    const authenticatedUser = await loginApi(email, password);

    if (currentVersion !== authVersion.current) {
      return;
    }

    setUser(authenticatedUser);
    setStatus("authenticated");
  };

  const logout = async (): Promise<void> => {
    authVersion.current += 1;

    setIsLoggingOut(true);
    setLogoutError(null);

    setUser(null);
    setStatus("unauthenticated");

    try {
      await logoutApi();
    } catch (error) {
      setLogoutError(
        "Chưa thể xác nhận đăng xuất trên máy chủ. Vui lòng thử lại.",
      );

      throw error;
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        status,
        isAuthenticated: status === "authenticated",
        isLoggingOut,
        logoutError,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}
