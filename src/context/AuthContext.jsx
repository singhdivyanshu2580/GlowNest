import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AuthServiceError,
  fetchCsrfToken,
  fetchCurrentUser,
  loginUser,
  logoutUser,
  signupUser,
} from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);

  const verifySession = useCallback(async () => {
    try {
      const data = await fetchCurrentUser();
      setUser(data?.user || null);
      return data?.user || null;
    } catch (error) {
      if (error instanceof AuthServiceError && error.status === 401) {
        setUser(null);
        return null;
      }
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function initializeAuth() {
      try {
        await Promise.allSettled([fetchCsrfToken(), verifySession()]);
      } finally {
        if (isMounted) {
          setIsInitializing(false);
        }
      }
    }

    initializeAuth();

    return () => {
      isMounted = false;
    };
  }, [verifySession]);

  const signup = useCallback(async ({ email, password, confirmPassword }) => {
    return signupUser({ email, password, confirmPassword });
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const data = await loginUser({ email, password });
    setUser(data?.user || null);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      const data = await logoutUser();
      setUser(null);
      return data;
    } catch (error) {
      // If session already expired (401), clear client auth state as well
      if (error instanceof AuthServiceError && error.status === 401) {
        setUser(null);
        return { success: true };
      }
      throw error;
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isInitializing,
      signup,
      login,
      logout,
      verifySession,
    }),
    [user, isInitializing, signup, login, logout, verifySession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
