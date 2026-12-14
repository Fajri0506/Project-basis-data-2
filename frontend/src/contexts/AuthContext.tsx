import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, setCsrfToken } from '../services/api';
import { AuthUser } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  registerUser: (payload: {
    fullName: string;
    email: string;
    nipNim: string;
    phone: string;
    password: string;
    tenantId?: number | null;
    isNewTenant?: boolean;
    newStudyProgramName?: string | null;
    degreeLevel?: string | null;
    departmentId?: number | null;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshMe = async () => {
    try {
      const res = await api.get('/auth/me');
      setCsrfToken(res.data.data.csrfToken);
      setUser(res.data.data.user);
    } catch {
      setUser(null);
      setCsrfToken(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshMe();
  }, []);

  const login = async (email: string, password: string): Promise<AuthUser> => {
    const res = await api.post('/auth/login', { email, password });
    setCsrfToken(res.data.data.csrfToken);
    setUser(res.data.data.user);
    return res.data.data.user as AuthUser;
  };

  const registerUser = async (payload: {
    fullName: string;
    email: string;
    nipNim: string;
    phone: string;
    password: string;
    tenantId?: number | null;
    isNewTenant?: boolean;
    newStudyProgramName?: string | null;
    degreeLevel?: string | null;
    departmentId?: number | null;
  }): Promise<AuthUser> => {
    const res = await api.post('/auth/register', payload);
    setCsrfToken(res.data.data.csrfToken);
    setUser(res.data.data.user);
    return res.data.data.user as AuthUser;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
      setCsrfToken(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, registerUser, logout, refreshMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider');
  return ctx;
}
