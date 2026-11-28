import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { UserProfile, loginApi, registerApi, refreshApi, logoutApi } from "@/lib/api/auth";

interface AuthContextType {
  user: UserProfile | null;
  accessToken: string | null;
  loading: boolean;
  login: (email: string, password: string, remember?: boolean) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (updatedUser: Partial<UserProfile>) => void;
  setSession: (token: string, newUser?: UserProfile) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const DEFAULT_DEV_USER: UserProfile = {
  id: "6747209e9f8a3d1234567890",
  name: "Alex Morgan",
  email: "alex.morgan@deskab.com",
  jobTitle: "CX Lead / Admin",
  department: "Support Operations",
  timezone: "America/Los_Angeles",
  preferences: {
    showCitations: true,
    answerLength: "balanced",
    saveHistory: true,
  },
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Silent session refresh check on initial load
  useEffect(() => {
    let isMounted = true;

    const initAuth = async () => {
      try {
        const data = await refreshApi();
        if (isMounted && data?.user) {
          setUser(data.user);
          setAccessToken(data.accessToken);
        }
      } catch {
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

  // Proactive token refresh every 13 minutes (access token lifetime: 15 min)
  useEffect(() => {
    if (!accessToken) return;

    const interval = setInterval(async () => {
      try {
        const data = await refreshApi();
        if (data?.accessToken) {
          setAccessToken(data.accessToken);
          if (data.user) setUser(data.user);
        }
      } catch {
        // Token expired or revoked
        setUser(null);
        setAccessToken(null);
      }
    }, 13 * 60 * 1000);

    return () => clearInterval(interval);
  }, [accessToken]);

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

  const updateUser = useCallback((updatedUser: Partial<UserProfile>) => {
    setUser((prev) => (prev ? { ...prev, ...updatedUser } : prev));
  }, []);

  const setSession = useCallback((token: string, newUser?: UserProfile) => {
    setAccessToken(token);
    if (newUser) {
      setUser(newUser);
    } else {
      refreshApi()
        .then((data) => {
          if (data?.user) setUser(data.user);
        })
        .catch(() => {});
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
        updateUser,
        setSession,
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
