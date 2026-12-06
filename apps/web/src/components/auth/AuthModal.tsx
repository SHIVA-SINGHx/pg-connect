"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { X, UserCheck, Home, Building2, Users, LogOut } from "lucide-react";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const router = useRouter();
  const { loginAsDemo, user, role, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<"user" | "owner">("user");

  if (!isOpen) return null;

  const handleQuickDemo = (demoRole: "user" | "owner") => {
    loginAsDemo(demoRole);
    onClose();
    if (demoRole === "owner") {
      router.push("/owner/dashboard");
    } else {
      router.push("/pgs");
    }
  };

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
              Gurgaon
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-on-surface mt-1">
            {user ? "Account & Role Switcher" : "Welcome to PGConnect"}
          </h2>
          <p className="text-xs text-on-surface-variant">
            Separate workspaces for PG/Roommate Seekers and PG Owners.
          </p>
        </div>

        {/* Role Selection Tabs */}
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

        {/* Mode Description & Auth Links */}
        <div className="p-4 rounded-2xl bg-surface-subtle/70 border border-border-subtle flex flex-col gap-3">
          <div className="flex items-start gap-2.5">
            <div
              className={`p-2 rounded-xl text-white ${
                activeTab === "owner" ? "bg-primary" : "bg-secondary"
              }`}
            >
              {activeTab === "owner" ? <Building2 className="w-5 h-5" /> : <Users className="w-5 h-5" />}
            </div>
            <div>
              <div className="text-xs font-black text-on-surface">
                {activeTab === "owner" ? "PG Owner Studio" : "Seeker & Roommate Hub"}
              </div>
              <p className="text-[11px] text-on-surface-variant mt-0.5 leading-relaxed">
                {activeTab === "owner"
                  ? "List your PG properties, manage incoming user inquiries, and chat directly with leads."
                  : "Browse verified PGs, see who else is interested in a PG, send connections & find roommates."}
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

        {/* Demo role switchers */}
        <div className="flex flex-col gap-2 p-3 bg-surface-subtle rounded-2xl border border-border-subtle">
          <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
            ⚡ Instant 1-Click Demo Access
          </span>
          <div className="grid grid-cols-1 gap-1.5">
            <button
              type="button"
              onClick={() => handleQuickDemo("user")}
              className="flex items-center justify-between p-2.5 rounded-xl bg-pure-white border border-border-subtle hover:border-secondary transition-all text-left cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-secondary" />
                <div>
                  <div className="text-xs font-bold text-on-surface">Aarav Mehta (User / Seeker)</div>
                  <div className="text-[10px] text-on-surface-variant">Sees only PGs, Interested Seekers &amp; Roommates</div>
                </div>
              </div>
              <span className="text-[11px] font-bold text-secondary">Enter →</span>
            </button>

            <button
              type="button"
              onClick={() => handleQuickDemo("owner")}
              className="flex items-center justify-between p-2.5 rounded-xl bg-pure-white border border-border-subtle hover:border-primary transition-all text-left cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Home className="w-4 h-4 text-primary" />
                <div>
                  <div className="text-xs font-bold text-on-surface">Rajesh Sharma (PG Owner)</div>
                  <div className="text-[10px] text-on-surface-variant">Lists PGs &amp; manages user inquiries</div>
                </div>
              </div>
              <span className="text-[11px] font-bold text-primary">Enter →</span>
            </button>
          </div>
        </div>

        {user && (
          <div className="flex items-center justify-between pt-2 border-t border-border-subtle">
            <span className="text-xs text-on-surface-variant">
              Active: <strong className="text-on-surface">{user.name}</strong> ({role === "PG_OWNER" ? "Owner" : "Seeker"})
            </span>
            <button
              onClick={() => {
                logout();
                onClose();
                router.push("/");
              }}
              className="inline-flex items-center gap-1 text-xs font-bold text-accent-rose hover:underline cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
