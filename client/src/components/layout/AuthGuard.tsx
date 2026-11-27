import React, { createContext, useContext, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";

interface AuthContextType {
  isAuthenticated: boolean;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  } | null;
  login: () => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  isAuthenticated: true,
  user: {
    id: "user-1",
    name: "Alex Morgan",
    email: "alex.morgan@example.com",
    role: "CX Lead / Admin",
  },
  login: () => {},
  logout: () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Mock auth state for App Shell scaffolding (defaults to authenticated)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true);
  const user = isAuthenticated
    ? {
        id: "user-1",
        name: "Alex Morgan",
        email: "alex.morgan@example.com",
        role: "CX Lead / Admin",
      }
    : null;

  const login = () => setIsAuthenticated(true);
  const logout = () => setIsAuthenticated(false);

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const AuthGuard: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  return <Outlet />;
};
