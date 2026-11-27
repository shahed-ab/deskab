import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { UserProfile, loginApi, registerApi, refreshApi, logoutApi } from "@/lib/api/auth";

interface AuthContextType {
  user: UserProfile | null;
  accessToken: string | null;
  loading: boolean;
  login: (email: string, password: string, remember?: boolean) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Silent token refresh on initial app load
  useEffect(() => {
    let isMounted = true;

    const initAuth = async () => {
      try {
        const data = await refreshApi();
        if (isMounted) {
          setUser(data.user);
          setAccessToken(data.accessToken);
        }
      } catch {
        // User not logged in or cookie expired
        if (isMounted) {
          setUser(null);
          setAccessToken(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    initAuth();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string, remember?: boolean) => {
    const data = await loginApi({ email, password, remember });
    setUser(data.user);
    setAccessToken(data.accessToken);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const data = await registerApi({ name, email, password });
    setUser(data.user);
    setAccessToken(data.accessToken);
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutApi();
    } finally {
      setUser(null);
      setAccessToken(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        loading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
