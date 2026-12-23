"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import {
  X,
  Building2,
  Users,
  LogOut,
  User,
  Bookmark,
  MessageSquare,
  Bell,
  LayoutDashboard,
  PlusCircle,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const router = useRouter();
  const { user, role, logout, isOwner } = useAuth();
  const [activeTab, setActiveTab] = useState<"user" | "owner">("user");

  if (!isOpen) return null;

  const initials =
    user?.name
      ?.split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("") || "P";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-pure-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-border-subtle relative flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-on-surface-variant hover:text-on-surface p-1.5 rounded-full hover:bg-surface-subtle transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Brand Logo Header — NO technical DB badges */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-white border border-border-subtle flex items-center justify-center overflow-hidden shrink-0">
            <img
              src="/pgconnect-icon.svg"
              alt="PGConnect"
              className="w-7 h-7 object-contain"
            />
          </div>
          <span className="font-extrabold text-lg text-on-surface tracking-tight">
            PGConnect
          </span>
        </div>

        {/* LOGGED-IN VIEW: Clean Airbnb-style Account & Profile Menu */}
        {user ? (
          <>
            <div className="p-4 rounded-xl bg-surface-subtle border border-border-subtle flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center font-bold text-base shrink-0">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-on-surface truncate">
                  {user.name}
                </div>
                <div className="text-xs text-on-surface-variant truncate">
                  {user.email}
                </div>
                <Badge variant={isOwner ? "default" : "success"} className="mt-1.5">
                  {role === "PG_OWNER" ? "PG Owner" : role === "ADMIN" ? "Admin" : "Seeker"}
                </Badge>
              </div>
            </div>

            <div className="flex flex-col divide-y divide-border-subtle rounded-xl border border-border-subtle overflow-hidden">
              <Link
                href="/profile"
                onClick={onClose}
                className="flex items-center justify-between px-4 py-3 bg-pure-white hover:bg-surface-subtle transition-colors text-sm font-semibold text-on-surface"
              >
                <span className="flex items-center gap-3">
                  <User className="w-4 h-4 text-primary" />
                  <span>My Profile &amp; Edit Details</span>
                </span>
                <ChevronRight className="w-4 h-4 text-outline" />
              </Link>

              {isOwner ? (
                <>
                  <Link
                    href="/owner/dashboard"
                    onClick={onClose}
                    className="flex items-center justify-between px-4 py-3 bg-pure-white hover:bg-surface-subtle transition-colors text-sm font-medium text-on-surface"
                  >
                    <span className="flex items-center gap-3">
                      <LayoutDashboard className="w-4 h-4 text-on-surface-variant" />
                      <span>Owner Dashboard &amp; Inquiries</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-outline" />
                  </Link>
                  <Link
                    href="/list-your-pg"
                    onClick={onClose}
                    className="flex items-center justify-between px-4 py-3 bg-pure-white hover:bg-surface-subtle transition-colors text-sm font-medium text-on-surface"
                  >
                    <span className="flex items-center gap-3">
                      <PlusCircle className="w-4 h-4 text-on-surface-variant" />
                      <span>List New PG</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-outline" />
                  </Link>
                </>
              ) : (
                <Link
                  href="/saved"
                  onClick={onClose}
                  className="flex items-center justify-between px-4 py-3 bg-pure-white hover:bg-surface-subtle transition-colors text-sm font-medium text-on-surface"
                >
                  <span className="flex items-center gap-3">
                    <Bookmark className="w-4 h-4 text-on-surface-variant" />
                    <span>Saved PGs</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-outline" />
                </Link>
              )}

              <Link
                href="/messages"
                onClick={onClose}
                className="flex items-center justify-between px-4 py-3 bg-pure-white hover:bg-surface-subtle transition-colors text-sm font-medium text-on-surface"
              >
                <span className="flex items-center gap-3">
                  <MessageSquare className="w-4 h-4 text-on-surface-variant" />
                  <span>Messages</span>
                </span>
                <ChevronRight className="w-4 h-4 text-outline" />
              </Link>

              <Link
                href="/notifications"
                onClick={onClose}
                className="flex items-center justify-between px-4 py-3 bg-pure-white hover:bg-surface-subtle transition-colors text-sm font-medium text-on-surface"
              >
                <span className="flex items-center gap-3">
                  <Bell className="w-4 h-4 text-on-surface-variant" />
                  <span>Notifications</span>
                </span>
                <ChevronRight className="w-4 h-4 text-outline" />
              </Link>
            </div>

            <Button
              variant="destructive"
              onClick={async () => {
                await logout();
                onClose();
                router.push("/");
              }}
              className="w-full"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </Button>
          </>
        ) : (
          /* LOGGED-OUT VIEW: Role Sign In / Register */
          <>
            <div>
              <h2 className="text-xl font-bold text-on-surface">Welcome to PGConnect</h2>
              <p className="text-xs text-on-surface-variant mt-1">
                Choose whether you are looking for a stay or listing your PG.
              </p>
            </div>

            <div className="grid grid-cols-2 p-1 bg-surface-subtle rounded-xl border border-border-subtle">
              <button
                type="button"
                onClick={() => setActiveTab("user")}
                className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  activeTab === "user"
                    ? "bg-pure-white text-on-surface shadow-xs"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Seeker</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("owner")}
                className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  activeTab === "owner"
                    ? "bg-pure-white text-on-surface shadow-xs"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <Building2 className="w-4 h-4" />
                <span>PG Owner</span>
              </button>
            </div>

            <div className="p-4 rounded-xl bg-surface-subtle border border-border-subtle">
              <div className="text-sm font-bold text-on-surface">
                {activeTab === "owner" ? "Manage Your PG" : "Find a PG or Roommate"}
              </div>
              <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                {activeTab === "owner"
                  ? "List rooms, manage availability, and respond to tenant inquiries."
                  : "Browse verified PGs, see who else is interested, and chat directly."}
              </p>
              <div className="grid grid-cols-2 gap-2.5 mt-4">
                <Link
                  href={`/auth/login?role=${activeTab === "owner" ? "owner" : "seeker"}`}
                  onClick={onClose}
                >
                  <Button variant="outline" className="w-full">Sign In</Button>
                </Link>
                <Link
                  href={`/auth/register?role=${activeTab === "owner" ? "owner" : "seeker"}`}
                  onClick={onClose}
                >
                  <Button className="w-full">Create Account</Button>
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
