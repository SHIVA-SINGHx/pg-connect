"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { X, Building2, Users, LogOut, ShieldCheck } from "lucide-react";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const router = useRouter();
  const { user, role, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<"user" | "owner">("user");

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-pure-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-border-subtle relative flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-on-surface-variant hover:text-on-surface p-1.5 rounded-xl hover:bg-surface-subtle transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-xl genz-gradient-text">PGConnect</span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-primary-fixed text-primary font-bold">
              PostgreSQL Auth
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-on-surface mt-1">
            {user ? "Your Account" : "Sign In or Register"}
          </h2>
          <p className="text-xs text-on-surface-variant">
            Separate workspaces for PG Seekers and PG Owners.
          </p>
        </div>

        {user && (
          <div className="p-4 rounded-2xl bg-surface-subtle border border-border-subtle flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-black text-on-surface">{user.name}</div>
              <div className="text-xs text-on-surface-variant">{user.email}</div>
              <span className="inline-flex items-center gap-1 mt-1.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-primary-fixed text-primary">
                <ShieldCheck className="w-3 h-3" />
                {role === "PG_OWNER" ? "PG Owner Account" : role === "ADMIN" ? "Admin" : "Seeker Account"}
              </span>
            </div>
            <button
              onClick={async () => {
                await logout();
                onClose();
                router.push("/");
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/10 text-accent-rose hover:bg-rose-500/20 text-xs font-bold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        )}

        {/* Role Switch Tabs */}
        <div className="grid grid-cols-2 p-1 bg-surface-subtle rounded-2xl border border-border-subtle">
          <button
            type="button"
            onClick={() => setActiveTab("user")}
            className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === "user"
                ? "bg-pure-white text-secondary shadow-xs ring-1 ring-secondary/30"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Seeker (User)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("owner")}
            className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === "owner"
                ? "bg-pure-white text-primary shadow-xs ring-1 ring-primary/30"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>PG Owner</span>
          </button>
        </div>

        {/* Role Description & Auth Links */}
        <div className="p-4 rounded-2xl bg-surface-subtle/70 border border-border-subtle flex flex-col gap-3">
          <div className="flex items-start gap-2.5">
            <div className={`p-2 rounded-xl text-white ${activeTab === "owner" ? "bg-primary" : "bg-secondary"}`}>
              {activeTab === "owner" ? <Building2 className="w-5 h-5" /> : <Users className="w-5 h-5" />}
            </div>
            <div>
              <div className="text-xs font-black text-on-surface">
                {activeTab === "owner" ? "PG Owner Studio" : "Seeker & Roommate Hub"}
              </div>
              <p className="text-[11px] text-on-surface-variant mt-0.5 leading-relaxed">
                {activeTab === "owner"
                  ? "Register or sign in as a PG Owner to upload PGs and manage user inquiries."
                  : "Register or sign in as a Seeker to browse PGs, connect with interested peers & chat."}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border-subtle">
            <Link
              href={`/auth/login?role=${activeTab === "owner" ? "owner" : "seeker"}`}
              onClick={onClose}
              className="py-2.5 px-3 rounded-xl bg-pure-white border border-border-subtle hover:border-primary text-center text-xs font-bold text-on-surface transition-all"
            >
              Sign In
            </Link>
            <Link
              href={`/auth/register?role=${activeTab === "owner" ? "owner" : "seeker"}`}
              onClick={onClose}
              className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-primary to-primary-container text-center text-xs font-bold text-white shadow-xs transition-all"
            >
              Register
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
