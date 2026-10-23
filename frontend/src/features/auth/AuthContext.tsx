import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, LoginCredentials, SignupCredentials } from '../../types/auth';
import { apiClient } from '../../services/apiClient';

export interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<User>;
  signup: (credentials: SignupCredentials) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setTokenState] = useState<string | null>(() => apiClient.getToken());
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const logout = useCallback(() => {
    apiClient.clearToken();
    setTokenState(null);
    setUser(null);
  }, []);

  // Hydrate session on initial load
  useEffect(() => {
    let isMounted = true;
    const initialToken = apiClient.getToken();

    if (!initialToken) {
      setIsLoading(false);
      return;
    }

    apiClient.getCurrentUser()
      .then((currentUser) => {
        if (isMounted) {
          setUser(currentUser);
          setTokenState(initialToken);
        }
      })
      .catch(() => {
        if (isMounted) {
          logout();
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    // Wire up global 401 handler
    apiClient.onUnauthorized(() => {
      logout();
    });

    return () => {
      isMounted = false;
    };
  }, [logout]);

  const login = async (credentials: LoginCredentials): Promise<User> => {
    setIsLoading(true);
    try {
      const response = await apiClient.login(credentials);
      setUser(response.user);
      setTokenState(response.access_token);
      return response.user;
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (credentials: SignupCredentials): Promise<User> => {
    setIsLoading(true);
    try {
      const response = await apiClient.signup(credentials);
      setUser(response.user);
      setTokenState(response.access_token);
      return response.user;
    } finally {
      setIsLoading(false);
    }
  };

  const value: AuthContextType = {
    user,
    token,
    isLoading,
    isAuthenticated: Boolean(user && token),
    login,
    signup,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
