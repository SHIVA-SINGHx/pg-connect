"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import {
  Building2,
  Users,
  MessageSquare,
  Bookmark,
  Menu,
  X,
  PlusCircle,
  Bell,
  LayoutDashboard,
  ShieldCheck,
  User,
  Sparkles,
  Home,
  Sun,
  Moon,
  LogIn,
  Inbox,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-context";
import { AuthModal } from "@/components/auth/AuthModal";

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const pathname = usePathname();
  const { user, role, unreadCount, isAuthenticated, isOwner, isSeeker, isAdmin } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const seekerLinks = [
    { href: "/pgs", label: "Explore PGs", icon: Building2 },
    { href: "/roommates", label: "Roommates", icon: Users },
    { href: "/messages", label: "Messages", icon: MessageSquare },
    { href: "/saved", label: "Saved", icon: Bookmark },
  ];

  const ownerLinks = [
    { href: "/owner/dashboard", label: "Dashboard & Inquiries", icon: LayoutDashboard },
    { href: "/list-your-pg", label: "List PG", icon: PlusCircle },
    { href: "/messages", label: "Tenant Chat", icon: MessageSquare },
  ];

  const guestLinks = [
    { href: "/pgs", label: "Explore PGs", icon: Building2 },
    { href: "/auth/login", label: "Sign In", icon: LogIn },
  ];

  const navLinks = isOwner ? ownerLinks : isSeeker ? seekerLinks : guestLinks;
  const isOwnerOrAdmin = isOwner || isAdmin;

  return (
    <>
      <header className="sticky top-0 z-50 glass-nav transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-3">
            {/* Brand Logo */}
            <Link href="/" className="flex items-center gap-2.5 group shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary via-primary-container to-pink-500 flex items-center justify-center text-white font-black text-lg shadow-sm group-hover:scale-105 group-hover:rotate-3 transition-all duration-300">
                P
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-lg sm:text-xl text-on-surface tracking-tight">
                    PGConnect
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary-fixed text-primary tracking-wide">
                    NCR
                  </span>
                </div>
                <span className="text-[10px] text-on-surface-variant hidden sm:block font-medium">
                  {isOwner ? "PG Owner Studio" : "Verified Spaces & Roommates"}
                </span>
              </div>
            </Link>

            {/* Desktop Pill Navigation */}
            <nav className="hidden lg:flex items-center gap-1 bg-surface-subtle/90 p-1 rounded-full border border-border-subtle">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive =
                  pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href));
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 ${
                      isActive
                        ? "bg-pure-white text-primary shadow-xs"
                        : "text-on-surface-variant hover:text-on-surface hover:bg-pure-white/60"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{link.label}</span>
                  </Link>
                );
              })}

              {isAdmin && (
                <Link
                  href="/admin"
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 ${
                    pathname.startsWith("/admin")
                      ? "bg-pure-white text-primary shadow-xs"
                      : "text-on-surface-variant hover:text-on-surface hover:bg-pure-white/60"
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Admin</span>
                </Link>
              )}
            </nav>

            {/* Right Actions */}
            <div className="flex items-center gap-2 sm:gap-2.5">
              {/* Role Badge Pill (when logged in) */}
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                    isOwner
                      ? "bg-primary-fixed text-primary border-primary/30"
                      : "bg-secondary-fixed text-on-secondary-fixed border-secondary/30"
                  }`}
                  title="Click to switch account or sign out"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{isOwner ? "PG Owner Mode" : isAdmin ? "Admin" : "Seeker Mode"}</span>
                </button>
              )}

              {/* Dark / Light Mode Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
                className="p-2 rounded-full bg-surface-subtle hover:bg-surface-muted border border-border-subtle text-on-surface-variant hover:text-on-surface transition-all active:scale-90 cursor-pointer"
              >
                {isDark ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-primary" />
                )}
              </button>

              {/* Notifications (authenticated only) */}
              {isAuthenticated && (
                <Link
                  href="/notifications"
                  className="relative p-2 rounded-full hover:bg-surface-subtle text-on-surface-variant hover:text-on-surface transition-colors"
                  title="Notifications"
                >
                  <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-accent-rose text-[10px] font-bold text-white flex items-center justify-center shadow-xs">
                      {unreadCount}
                    </span>
                  )}
                </Link>
              )}

              {/* Owner Quick List CTA OR Guest Join Free CTA */}
              {isOwner ? (
                <Link
                  href="/list-your-pg"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold shadow-xs hover:shadow-md active:scale-95 transition-all duration-200"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>List PG</span>
                </Link>
              ) : !isAuthenticated ? (
                <Link
                  href="/auth/register"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold shadow-xs hover:shadow-md active:scale-95 transition-all duration-200"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Get Started</span>
                </Link>
              ) : null}

              {/* User Avatar / Sign In */}
              {user ? (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full bg-surface-subtle hover:bg-primary-fixed/40 border border-border-subtle transition-all cursor-pointer"
                  title={`${user.name} (${user.role})`}
                >
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-primary-container flex items-center justify-center font-bold text-xs text-white">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-xs font-semibold text-on-surface hidden sm:inline max-w-[85px] truncate">
                    {user.name.split(" ")[0]}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="px-3.5 py-1.5 rounded-full bg-surface-subtle hover:bg-surface-muted text-on-surface text-xs font-bold border border-border-subtle transition-all cursor-pointer"
                >
                  Sign In
                </button>
              )}

              {/* Mobile Hamburger */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-xl text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle transition-colors"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 top-16 z-40 bg-inverse-surface/40 backdrop-blur-xs flex flex-col animate-fade-in">
            <div className="bg-pure-white p-4 border-b border-border-subtle shadow-2xl flex flex-col gap-2 max-h-[80vh] overflow-y-auto">
              {/* Theme & Role Bar */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-surface-subtle border border-border-subtle mb-1">
                <div className="flex items-center gap-2 text-xs font-bold text-on-surface">
                  <Sparkles className="w-3.5 h-3.5 text-primary" />
                  <span>
                    {isAuthenticated
                      ? isOwner
                        ? "PG Owner Mode"
                        : isAdmin
                        ? "Admin Mode"
                        : "Seeker Mode"
                      : "Guest Mode"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pure-white border border-border-subtle text-xs font-bold text-on-surface"
                >
                  {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-primary" />}
                  <span>{isDark ? "Light" : "Dark"}</span>
                </button>
              </div>

              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl font-semibold text-sm transition-colors ${
                      isActive ? "bg-primary-fixed/40 text-primary" : "hover:bg-surface-subtle text-on-surface"
                    }`}
                  >
                    <Icon className="w-4 h-4 text-primary" />
                    <span>{link.label}</span>
                  </Link>
                );
              })}

              {isSeeker && (
                <Link
                  href="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-surface-subtle text-on-surface font-semibold text-sm transition-colors"
                >
                  <User className="w-4 h-4 text-primary" />
                  <span>My Profile</span>
                </Link>
              )}

              {isAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-surface-subtle text-on-surface font-semibold text-sm transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-primary" />
                  <span>Admin Moderation</span>
                </Link>
              )}

              <div className="pt-3 border-t border-border-subtle flex flex-col gap-2">
                {isOwner && (
                  <Link
                    href="/list-your-pg"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-primary text-white text-sm font-bold shadow-xs hover:bg-primary-container transition-colors"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>List New PG</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAuthModalOpen(true);
                  }}
                  className="w-full py-2.5 px-4 rounded-xl border border-border-subtle text-on-surface font-semibold text-xs text-center hover:bg-surface-subtle"
                >
                  {isAuthenticated ? "Switch Account / Sign Out" : "Sign In / Register"}
                </button>
              </div>
            </div>
            <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
          </div>
        )}
      </header>

      {/* Mobile Bottom Navigation Bar — Adapts cleanly by Role */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 glass-nav border-t border-border-subtle px-2 py-1.5 flex items-center justify-around">
        <Link
          href="/"
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold transition-colors ${
            pathname === "/" ? "text-primary" : "text-on-surface-variant"
          }`}
        >
          <Home className="w-5 h-5" />
          <span>Home</span>
        </Link>

        {isOwner ? (
          <>
            <Link
              href="/owner/dashboard"
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold transition-colors ${
                pathname.startsWith("/owner") ? "text-primary" : "text-on-surface-variant"
              }`}
            >
              <Inbox className="w-5 h-5" />
              <span>Inquiries</span>
            </Link>
            <Link
              href="/list-your-pg"
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold transition-colors ${
                pathname.startsWith("/list-your-pg") ? "text-primary" : "text-on-surface-variant"
              }`}
            >
              <PlusCircle className="w-5 h-5" />
              <span>List PG</span>
            </Link>
            <Link
              href="/messages"
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold transition-colors ${
                pathname.startsWith("/messages") ? "text-primary" : "text-on-surface-variant"
              }`}
            >
              <MessageSquare className="w-5 h-5" />
              <span>Chat</span>
            </Link>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold text-on-surface-variant"
            >
              <LayoutDashboard className="w-5 h-5" />
              <span>Account</span>
            </button>
          </>
        ) : isSeeker ? (
          <>
            <Link
              href="/pgs"
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold transition-colors ${
                pathname.startsWith("/pgs") ? "text-primary" : "text-on-surface-variant"
              }`}
            >
              <Building2 className="w-5 h-5" />
              <span>PGs</span>
            </Link>
            <Link
              href="/roommates"
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold transition-colors ${
                pathname.startsWith("/roommates") ? "text-primary" : "text-on-surface-variant"
              }`}
            >
              <Users className="w-5 h-5" />
              <span>Roomies</span>
            </Link>
            <Link
              href="/messages"
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold transition-colors ${
                pathname.startsWith("/messages") ? "text-primary" : "text-on-surface-variant"
              }`}
            >
              <MessageSquare className="w-5 h-5" />
              <span>Chat</span>
            </Link>
            <Link
              href="/profile"
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold transition-colors ${
                pathname.startsWith("/profile") ? "text-primary" : "text-on-surface-variant"
              }`}
            >
              <User className="w-5 h-5" />
              <span>Profile</span>
            </Link>
          </>
        ) : (
          <>
            <Link
              href="/pgs"
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold transition-colors ${
                pathname.startsWith("/pgs") ? "text-primary" : "text-on-surface-variant"
              }`}
            >
              <Building2 className="w-5 h-5" />
              <span>Explore</span>
            </Link>
            <Link
              href="/auth/login"
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold transition-colors ${
                pathname.startsWith("/auth/login") ? "text-primary" : "text-on-surface-variant"
              }`}
            >
              <LogIn className="w-5 h-5" />
              <span>Sign In</span>
            </Link>
            <Link
              href="/auth/register"
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold transition-colors ${
                pathname.startsWith("/auth/register") ? "text-primary" : "text-on-surface-variant"
              }`}
            >
              <Sparkles className="w-5 h-5" />
              <span>Join</span>
            </Link>
          </>
        )}
      </nav>

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </>
  );
}
