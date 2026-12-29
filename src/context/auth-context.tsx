import * as React from "react";
import { api, type AuthUser } from "@/lib/api";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  loginAsDemo: () => Promise<void>;
  loginWithEmail: (input: {
    email: string;
    name?: string;
    role?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [loading, setLoading] = React.useState(true);

  const refreshUser = React.useCallback(async () => {
    try {
      const data = await api.getMe();
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const loginAsDemo = React.useCallback(async () => {
    const res = await api.loginAsDemo();
    setUser(res.user);
  }, []);

  const loginWithEmail = React.useCallback(
    async (input: { email: string; name?: string; role?: string }) => {
      const res = await api.loginWithEmail(input);
      if (res.user) {
        setUser(res.user);
      } else {
        await refreshUser();
      }
    },
    [refreshUser]
  );

  const logout = React.useCallback(async () => {
    await api.logout();
    setUser(null);
  }, []);

  const value = React.useMemo(
    () => ({
      user,
      loading,
      refreshUser,
      loginAsDemo,
      loginWithEmail,
      logout,
    }),
    [user, loading, refreshUser, loginAsDemo, loginWithEmail, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
