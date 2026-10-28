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
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const USER_STORAGE_KEY = 'planova_user';

function getStoredUser(): User | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setStoredUser(user: User | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (user) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  } catch {
    // Local storage unavailable
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<User | null>(getStoredUser);
  const [token, setTokenState] = useState<string | null>(() => apiClient.getToken());
  const [isLoading, setIsLoading] = useState<boolean>(() => {
    const initialToken = apiClient.getToken();
    const storedUser = getStoredUser();
    if (initialToken && storedUser) return false;
    if (initialToken) return true;
    return false;
  });

  const setUser = useCallback((u: User | null) => {
    setUserState(u);
    setStoredUser(u);
  }, []);

  const logout = useCallback(() => {
    apiClient.clearToken();
    setStoredUser(null);
    setTokenState(null);
    setUserState(null);
  }, []);

  // Hydrate & verify session on initial load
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
      .catch((err: unknown) => {
        if (isMounted) {
          if (err && typeof err === 'object' && 'status' in err && (err as { status: number }).status === 401) {
            logout();
          }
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
  }, [logout, setUser]);

  const login = async (credentials: LoginCredentials): Promise<User> => {
    const response = await apiClient.login(credentials);
    setUser(response.user);
    setTokenState(response.access_token);
    return response.user;
  };

  const signup = async (credentials: SignupCredentials): Promise<User> => {
    const response = await apiClient.signup(credentials);
    setUser(response.user);
    setTokenState(response.access_token);
    return response.user;
  };

  const updateUser = useCallback((updatedUser: User) => {
    setUser(updatedUser);
  }, [setUser]);

  const value: AuthContextType = {
    user,
    token,
    isLoading,
    isAuthenticated: Boolean(user && token),
    login,
    signup,
    logout,
    updateUser,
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
