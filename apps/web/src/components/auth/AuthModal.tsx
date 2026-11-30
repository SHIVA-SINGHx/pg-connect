"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { X, ShieldCheck, UserCheck, Home, ArrowRight, Building2, Users } from "lucide-react";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const { loginAsDemo, user, role, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<"user" | "owner">("user");

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-pure-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-border-subtle relative flex flex-col gap-5">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-on-surface-variant hover:text-on-surface p-1.5 rounded-xl hover:bg-surface-subtle transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-xl text-primary">PGConnect</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-primary-fixed text-primary font-bold">Gurgaon</span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-on-surface mt-1">
            {user ? "Manage Account & Switch Role" : "Sign In to PGConnect"}
          </h2>
          <p className="text-xs text-on-surface-variant">
            Distinct experiences for Roommate/PG Seekers and PG Owners.
          </p>
        </div>

        {/* Tab Selection */}
        <div className="grid grid-cols-2 p-1 bg-surface-subtle rounded-2xl border border-border-subtle">
          <button
            type="button"
            onClick={() => setActiveTab("user")}
            className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === "user"
                ? "bg-pure-white text-secondary shadow-xs ring-1 ring-secondary/20"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Seeker Mode</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("owner")}
            className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === "owner"
                ? "bg-pure-white text-primary shadow-xs ring-1 ring-primary/20"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>PG Owner Mode</span>
          </button>
        </div>

        {/* Mode Description & Actions */}
        <div className="p-4 rounded-2xl bg-surface-subtle/70 border border-border-subtle flex flex-col gap-3">
          <div className="flex items-start gap-2.5">
            <div
              className={`p-2 rounded-xl text-pure-white ${
                activeTab === "owner" ? "bg-primary" : "bg-secondary"
              }`}
            >
              {activeTab === "owner" ? <Building2 className="w-5 h-5" /> : <Users className="w-5 h-5" />}
            </div>
            <div>
              <div className="text-xs font-black text-on-surface">
                {activeTab === "owner" ? "PG Owner Workspace" : "Seeker & Roommate Workspace"}
              </div>
              <p className="text-[11px] text-on-surface-variant mt-0.5">
                {activeTab === "owner"
                  ? "List PG properties, track bed occupancy, and chat directly with verified tenant leads."
                  : "Discover verified PGs across Cyber City & Sector 22, and match with compatible flatmates."}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border-subtle">
            <Link
              href={`/auth/login?role=${activeTab}`}
              onClick={onClose}
              className="py-2.5 px-3 rounded-xl bg-pure-white border border-border-subtle hover:border-primary text-center text-xs font-bold text-on-surface transition-all"
            >
              Sign In
            </Link>
            <Link
              href={`/auth/register?role=${activeTab}`}
              onClick={onClose}
              className="py-2.5 px-3 rounded-xl bg-primary hover:bg-primary-container text-center text-xs font-bold text-on-primary shadow-xs transition-all"
            >
              Register
            </Link>
          </div>
        </div>

        {/* Demo role switchers */}
        <div className="flex flex-col gap-2 p-3 bg-surface-subtle rounded-2xl border border-border-subtle">
          <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
            ⚡ Quick 1-Click Demo Login
          </span>
          <div className="grid grid-cols-1 gap-1.5">
            <button
              type="button"
              onClick={() => {
                loginAsDemo("user");
                onClose();
              }}
              className="flex items-center justify-between p-2.5 rounded-xl bg-pure-white border border-border-subtle hover:border-secondary transition-all text-left group"
            >
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-secondary" />
                <span className="text-xs font-bold text-on-surface">Aarav Mehta (Seeker)</span>
              </div>
              <span className="text-[11px] font-bold text-secondary">Switch →</span>
            </button>

            <button
              type="button"
              onClick={() => {
                loginAsDemo("owner");
                onClose();
              }}
              className="flex items-center justify-between p-2.5 rounded-xl bg-pure-white border border-border-subtle hover:border-primary transition-all text-left group"
            >
              <div className="flex items-center gap-2">
                <Home className="w-4 h-4 text-primary" />
                <span className="text-xs font-bold text-on-surface">Rajesh Sharma (PG Owner)</span>
              </div>
              <span className="text-[11px] font-bold text-primary">Switch →</span>
            </button>
          </div>
        </div>

        {user && (
          <div className="flex items-center justify-between pt-2 border-t border-border-subtle">
            <span className="text-xs text-on-surface-variant">
              Logged in as <strong className="text-on-surface">{user.name}</strong> ({role})
            </span>
            <button
              onClick={() => {
                logout();
                onClose();
              }}
              className="text-xs font-bold text-accent-rose hover:underline"
            >
              Sign Out
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
