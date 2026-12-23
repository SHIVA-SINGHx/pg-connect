"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, type UserRead, type UserRole, type RegisterRequest } from "./api";
import { subscribeRealtime } from "./realtime-store";

export type { UserRole };

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone?: string | null;
  avatar_url?: string | null;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role: UserRole;
  propertyName?: string;
  targetArea?: string;
  budget?: string;
  diet?: string;
  occupation?: string;
  company?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  role: UserRole;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isOwner: boolean;
  isSeeker: boolean;
  isAdmin: boolean;
  login: (email: string, password: string, preferredRole?: UserRole) => Promise<UserRead>;
  loginWithGoogle: (credential: string, preferredRole: UserRole) => Promise<UserRead>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  unreadCount: number;
  setUnreadCount: React.Dispatch<React.SetStateAction<number>>;
}

const TOKEN_KEY = "pgconnect_auth_token";
const USER_KEY = "pgconnect_auth_user";

const AuthContext = createContext<AuthContextType>({
  user: null,
  role: "USER",
  token: null,
  isLoading: true,
  isAuthenticated: false,
  isOwner: false,
  isSeeker: false,
  isAdmin: false,
  login: async () => {
    throw new Error("AuthProvider not initialized");
  },
  loginWithGoogle: async () => {
    throw new Error("AuthProvider not initialized");
  },
  register: async () => {
    throw new Error("AuthProvider not initialized");
  },
  logout: async () => {},
  refreshUser: async () => {},
  unreadCount: 0,
  setUnreadCount: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const persistSession = (nextToken: string, nextUser: UserRead) => {
    const authUser: AuthUser = {
      id: nextUser.id,
      email: nextUser.email,
      name: nextUser.name,
      role: nextUser.role,
      phone: nextUser.phone,
      avatar_url: nextUser.avatar_url,
    };
    setToken(nextToken);
    setUser(authUser);
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(authUser));
  };

  const clearSession = () => {
    setToken(null);
    setUser(null);
    setUnreadCount(0);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  };

  const refreshUnread = useCallback(async () => {
    const tok = typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
    if (!tok) {
      setUnreadCount(0);
      return;
    }
    try {
      const res = await api.notifications.unreadCount();
      setUnreadCount(res.unread_count);
    } catch {
      // Ignore transient errors
    }
  }, []);

  // Validate saved JWT against PostgreSQL on mount
  useEffect(() => {
    let active = true;
    async function initAuth() {
      try {
        const savedToken = localStorage.getItem(TOKEN_KEY);
        if (!savedToken) {
          if (active) setIsLoading(false);
          return;
        }
        // Only trust real HS256 JWTs, clear old dev-* mock tokens
        if (savedToken.startsWith("dev-")) {
          clearSession();
          if (active) setIsLoading(false);
          return;
        }
        const me = await api.auth.me();
        if (active) {
          persistSession(savedToken, me);
          await refreshUnread();
        }
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setIsLoading(false);
      }
    }
    initAuth();
    return () => {
      active = false;
    };
  }, [refreshUnread]);

  useEffect(() => {
    if (!user) return;
    refreshUnread();
    const interval = setInterval(refreshUnread, 30000);
    const unsub = subscribeRealtime((type) => {
      if (type === "notifications_updated" || type === "inquiries_updated" || type === "messages_updated") {
        refreshUnread();
      }
    });
    return () => {
      clearInterval(interval);
      unsub();
    };
  }, [user, refreshUnread]);

  const login = async (email: string, password: string, preferredRole?: UserRole): Promise<UserRead> => {
    const res = await api.auth.login({
      email: email.trim(),
      password,
      expected_role: preferredRole || null,
    });
    persistSession(res.access_token, res.user);
    await refreshUnread();
    return res.user;
  };

  const loginWithGoogle = async (credential: string, preferredRole: UserRole): Promise<UserRead> => {
    const res = await api.auth.google(credential, preferredRole);
    persistSession(res.access_token, res.user);
    await refreshUnread();
    return res.user;
  };

  const register = async (data: RegisterData): Promise<void> => {
    const payload: RegisterRequest = {
      name: data.name.trim(),
      email: data.email.trim(),
      password: data.password,
      phone: data.phone?.trim() || null,
      role: data.role,
      target_area: data.targetArea || null,
      budget: data.budget ? parseInt(data.budget, 10) : null,
      diet: data.diet || null,
      occupation: data.occupation || null,
      company: data.company || null,
      property_name: data.propertyName || null,
    };
    await api.auth.register(payload);
  };

  const refreshUser = async () => {
    const savedToken = localStorage.getItem(TOKEN_KEY);
    if (!savedToken) return;
    const me = await api.auth.me();
    persistSession(savedToken, me);
  };

  const logout = async () => {
    clearSession();
  };

  const role = user?.role || "USER";
  const isAuthenticated = !!user && !!token;

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        token,
        isLoading,
        isAuthenticated,
        isOwner: isAuthenticated && role === "PG_OWNER",
        isSeeker: isAuthenticated && role === "USER",
        isAdmin: isAuthenticated && role === "ADMIN",
        login,
        loginWithGoogle,
        register,
        logout,
        refreshUser,
        unreadCount,
        setUnreadCount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
