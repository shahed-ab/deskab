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
  // Signin/Signup disabled: initialize with default dev user
  const [user, setUser] = useState<UserProfile | null>(DEFAULT_DEV_USER);
  const [accessToken, setAccessToken] = useState<string | null>("dev-mock-access-token");
  const [loading, setLoading] = useState(false);

  // Optional silent check, but keep dev user if unauthenticated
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
        // Fall back to default dev user
        if (isMounted) {
          setUser(DEFAULT_DEV_USER);
          setAccessToken("dev-mock-access-token");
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
