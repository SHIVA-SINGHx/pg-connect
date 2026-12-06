"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { isSupabaseConfigured, supabase } from "./supabase";
import {
  getLiveNotifications,
  subscribeRealtime,
  upsertLiveRoommate,
} from "./realtime-store";

export type UserRole = "USER" | "PG_OWNER" | "ADMIN";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone?: string;
  avatar_url?: string;
  propertyName?: string;
  targetArea?: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password?: string;
  phone?: string;
  role: UserRole;
  propertyName?: string;
  targetArea?: string;
  budget?: string;
  diet?: string;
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
  login: (email: string, password?: string, preferredRole?: UserRole) => Promise<boolean>;
  register: (data: RegisterData) => Promise<boolean>;
  loginAsDemo: (roleType: "user" | "owner" | "admin") => void;
  switchRole: (newRole: UserRole) => void;
  logout: () => Promise<void>;
  unreadCount: number;
  setUnreadCount: React.Dispatch<React.SetStateAction<number>>;
}

const defaultDemoUser: AuthUser = {
  id: "demo-roommate-aarav",
  email: "aarav.mehta@pgconnect.local",
  name: "Aarav Mehta",
  role: "USER",
  phone: "+91 98223 34455",
  targetArea: "Cyber City / Sector 22",
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  role: "USER",
  token: null,
  isLoading: true,
  isAuthenticated: false,
  isOwner: false,
  isSeeker: false,
  isAdmin: false,
  login: async () => true,
  register: async () => true,
  loginAsDemo: () => {},
  switchRole: () => {},
  logout: async () => {},
  unreadCount: 0,
  setUnreadCount: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  // Hydrate saved auth session cleanly on client mount
  useEffect(() => {
    try {
      const savedUser = localStorage.getItem("pgconnect_auth_user");
      const savedToken = localStorage.getItem("pgconnect_auth_token");
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      }
      if (savedToken) {
        setToken(savedToken);
      }
    } catch {
      // ignore invalid storage
    }

    if (isSupabaseConfigured) {
      supabase.auth
        .getSession()
        .then(({ data: { session } }) => {
          if (session) {
            const u = session.user;
            const role = (u.user_metadata?.role || "USER").toUpperCase() as UserRole;
            const authUser: AuthUser = {
              id: u.id,
              email: u.email || "",
              name: u.user_metadata?.full_name || u.user_metadata?.name || u.email?.split("@")[0] || "User",
              role,
              phone: u.user_metadata?.phone,
              propertyName: u.user_metadata?.property_name,
              targetArea: u.user_metadata?.target_area,
            };
            setUser(authUser);
            setToken(session.access_token);
          }
          setIsLoading(false);
        })
        .catch(() => setIsLoading(false));

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session) {
          const u = session.user;
          const role = (u.user_metadata?.role || "USER").toUpperCase() as UserRole;
          const authUser: AuthUser = {
            id: u.id,
            email: u.email || "",
            name: u.user_metadata?.full_name || u.user_metadata?.name || "User",
            role,
            phone: u.user_metadata?.phone,
            propertyName: u.user_metadata?.property_name,
            targetArea: u.user_metadata?.target_area,
          };
          setUser(authUser);
          setToken(session.access_token);
        }
      });

      return () => subscription.unsubscribe();
    } else {
      setIsLoading(false);
    }
  }, []);

  // Keep notification unread count synced in real-time per role
  useEffect(() => {
    const syncUnread = () => {
      if (!user) {
        setUnreadCount(0);
        return;
      }
      const list = getLiveNotifications().filter(
        (n) => !n.read && (!n.targetRole || n.targetRole === "ALL" || n.targetRole === user.role)
      );
      setUnreadCount(list.length);
    };

    syncUnread();
    return subscribeRealtime((type) => {
      if (type === "notifications_updated" || type === "inquiries_updated" || type === "connections_updated") {
        syncUnread();
      }
    });
  }, [user]);

  const login = async (email: string, _password?: string, preferredRole?: UserRole): Promise<boolean> => {
    const role: UserRole = preferredRole || (email.toLowerCase().includes("owner") ? "PG_OWNER" : "USER");
    const name = email.split("@")[0].replace(/[._-]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    const generatedToken =
      role === "PG_OWNER"
        ? `dev-owner-${name.toLowerCase().replace(/\s+/g, "")}`
        : `dev-roommate-${name.toLowerCase().replace(/\s+/g, "")}`;
    const loggedUser: AuthUser = {
      id: role === "PG_OWNER" ? "demo-owner-rajesh" : `usr-${Date.now()}`,
      email,
      name,
      role,
      phone: "+91 98765 43210",
      targetArea: "Cyber City / Sector 22",
      propertyName: role === "PG_OWNER" ? `${name}'s Residency` : undefined,
    };

    setUser(loggedUser);
    setToken(generatedToken);
    localStorage.setItem("pgconnect_auth_user", JSON.stringify(loggedUser));
    localStorage.setItem("pgconnect_auth_token", generatedToken);

    if (role === "USER") {
      upsertLiveRoommate({
        id: loggedUser.id,
        name: loggedUser.name,
        age: 24,
        gender: "Male",
        profession: "Corporate Professional",
        company: "Gurgaon Hub",
        targetArea: "Cyber City / Sector 22",
        budgetMin: 10000,
        budgetMax: 16000,
        moveInDate: "Immediate",
        matchScore: 94,
        matchReasons: ["Active Seeker", "Verified Profile", "Cyber City"],
        diet: "Vegetarian",
        sleepSchedule: "Early Bird",
        workMode: "Hybrid",
        smoking: "Non-Smoker",
        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
        bio: `Hi! I'm ${loggedUser.name}, looking for a verified PG or compatible flatmate in Gurgaon.`,
      });
    }

    return true;
  };

  const register = async (data: RegisterData): Promise<boolean> => {
    const generatedToken =
      data.role === "PG_OWNER"
        ? `dev-owner-${data.name.toLowerCase().replace(/\s+/g, "") || "host"}`
        : `dev-roommate-${data.name.toLowerCase().replace(/\s+/g, "") || "user"}`;

    const newUser: AuthUser = {
      id: data.role === "PG_OWNER" ? `owner-${Date.now()}` : `usr-${Date.now()}`,
      email: data.email,
      name: data.name,
      role: data.role,
      phone: data.phone || "+91 98765 43210",
      propertyName: data.propertyName,
      targetArea: data.targetArea || "Cyber City / Sector 22",
    };

    setUser(newUser);
    setToken(generatedToken);
    localStorage.setItem("pgconnect_auth_user", JSON.stringify(newUser));
    localStorage.setItem("pgconnect_auth_token", generatedToken);

    if (data.role === "USER") {
      upsertLiveRoommate({
        id: newUser.id,
        name: newUser.name,
        age: 24,
        gender: "Male",
        profession: "Seeker",
        company: "Gurgaon Tech",
        targetArea: data.targetArea || "Cyber City / Sector 22",
        budgetMin: parseInt(data.budget || "10000") || 10000,
        budgetMax: (parseInt(data.budget || "15000") || 15000) + 4000,
        moveInDate: "Immediate",
        matchScore: 97,
        matchReasons: ["New Registered Seeker", "Verified Locality", data.diet || "Vegetarian"],
        diet: data.diet || "Vegetarian",
        sleepSchedule: "Flexible",
        workMode: "Hybrid",
        smoking: "Non-Smoker",
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
        bio: `Hi! I'm ${newUser.name}. Looking for a PG or roommate near ${data.targetArea || "Gurgaon"}.`,
      });
    }

    return true;
  };

  const switchRole = (newRole: UserRole) => {
    if (!user) return;
    const updatedUser: AuthUser = { ...user, role: newRole };
    const devToken =
      newRole === "PG_OWNER"
        ? "dev-owner-rajesh"
        : newRole === "ADMIN"
        ? "dev-admin"
        : "dev-roommate-aarav";
    setUser(updatedUser);
    setToken(devToken);
    localStorage.setItem("pgconnect_auth_user", JSON.stringify(updatedUser));
    localStorage.setItem("pgconnect_auth_token", devToken);
  };

  const loginAsDemo = (roleType: "user" | "owner" | "admin") => {
    let demoUser: AuthUser;
    let devToken: string;

    if (roleType === "owner") {
      demoUser = {
        id: "demo-owner-rajesh",
        email: "rajesh.sharma@pgconnect.local",
        name: "Rajesh Sharma",
        role: "PG_OWNER",
        phone: "+91 98112 23344",
        propertyName: "Zolo Cyber Hub Luxury Living",
        targetArea: "Cyber City & Sector 22",
      };
      devToken = "dev-owner-rajesh";
    } else if (roleType === "admin") {
      demoUser = {
        id: "demo-admin-gurgaon",
        email: "admin@pgconnect.in",
        name: "PGConnect Admin",
        role: "ADMIN",
      };
      devToken = "dev-admin";
    } else {
      demoUser = defaultDemoUser;
      devToken = "dev-roommate-aarav";
    }

    setUser(demoUser);
    setToken(devToken);
    localStorage.setItem("pgconnect_auth_user", JSON.stringify(demoUser));
    localStorage.setItem("pgconnect_auth_token", devToken);

    if (demoUser.role === "USER") {
      upsertLiveRoommate({
        id: demoUser.id,
        name: demoUser.name,
        age: 24,
        gender: "Male",
        profession: "Software Developer",
        company: "Cyber City Gurgaon",
        targetArea: "Cyber City / Sector 22",
        budgetMin: 10000,
        budgetMax: 16000,
        moveInDate: "Immediate",
        matchScore: 96,
        matchReasons: ["Recently Active", "Verified Account", "Cyber City"],
        diet: "Vegetarian",
        sleepSchedule: "Early Bird",
        workMode: "Hybrid",
        smoking: "Non-Smoker",
        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
        bio: `Hi! I'm ${demoUser.name}, looking for a clean PG or flatmate in Gurgaon.`,
      });
    }
  };

  const logout = async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut().catch(() => {});
    }
    setUser(null);
    setToken(null);
    localStorage.removeItem("pgconnect_auth_user");
    localStorage.removeItem("pgconnect_auth_token");
  };

  const role = user?.role || "USER";
  const isAuthenticated = !!user;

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
        register,
        loginAsDemo,
        switchRole,
        logout,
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
