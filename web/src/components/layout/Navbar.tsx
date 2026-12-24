"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";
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
  Home,
  Sun,
  Moon,
  LogIn,
  Inbox,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-context";
import { AuthModal } from "@/components/auth/AuthModal";
import { Button } from "@/components/ui/button";

export function Navbar() {
  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const pathname = usePathname();
  const { user, unreadCount, isAuthenticated, isOwner, isSeeker, isAdmin } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  useEffect(() => {
    setMounted(true);
  }, []);

  const seekerLinks = [
    { href: "/pgs", label: "Stays & PGs", icon: Building2 },
    { href: "/roommates", label: "Roommates", icon: Users },
    { href: "/messages", label: "Messages", icon: MessageSquare },
    { href: "/saved", label: "Saved", icon: Bookmark },
  ];

  const ownerLinks = [
    { href: "/owner/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/list-your-pg", label: "List PG", icon: PlusCircle },
    { href: "/messages", label: "Messages", icon: MessageSquare },
  ];

  const guestLinks = [
    { href: "/pgs", label: "Stays & PGs", icon: Building2 },
  ];

  const navLinks = !mounted ? guestLinks : isOwner ? ownerLinks : isSeeker ? seekerLinks : guestLinks;

  return (
    <>
      <header className="sticky top-0 z-40 bg-pure-white border-b border-border-subtle">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-4">
            {/* Brand Logo */}
            <Link href="/" className="flex items-center gap-2.5 shrink-0">
              <div className="relative w-9 h-9 rounded-xl overflow-hidden bg-white border border-border-subtle shrink-0">
                <Image
                  src="/pgconnect-icon.svg"
                  alt="PGConnect"
                  fill
                  sizes="36px"
                  className="object-contain p-0.5"
                  priority
                />
              </div>
              <span className="font-extrabold text-lg text-on-surface tracking-tight">
                PGConnect
              </span>
            </Link>

            {/* Desktop Navigation (Airbnb style clean links) */}
            <nav className="hidden lg:flex items-center gap-1">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive =
                  pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href));
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-surface-subtle text-on-surface font-semibold"
                        : "text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle/60"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{link.label}</span>
                  </Link>
                );
              })}

              {mounted && isAdmin && (
                <Link
                  href="/admin"
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-medium transition-colors ${
                    pathname.startsWith("/admin")
                      ? "bg-surface-subtle text-on-surface font-semibold"
                      : "text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle/60"
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Admin</span>
                </Link>
              )}
            </nav>

            {/* Right Actions */}
            <div className="flex items-center gap-2">
              {mounted && isAuthenticated && (
                <Link
                  href="/profile"
                  className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    pathname.startsWith("/profile")
                      ? "bg-primary-fixed text-primary"
                      : "text-on-surface-variant hover:bg-surface-subtle hover:text-on-surface"
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Profile</span>
                </Link>
              )}

              {/* Theme Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="p-2 rounded-full hover:bg-surface-subtle text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
              >
                {mounted && isDark ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>

              {mounted && isAuthenticated && (
                <Link
                  href="/notifications"
                  className="relative p-2 rounded-full hover:bg-surface-subtle text-on-surface-variant hover:text-on-surface transition-colors"
                  title="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-accent-rose text-[10px] font-bold text-white flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </Link>
              )}

              {mounted && isOwner && (
                <Link href="/list-your-pg" className="hidden sm:inline-flex">
                  <Button size="sm" className="rounded-full">
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>List PG</span>
                  </Button>
                </Link>
              )}

              {/* Airbnb-style Account Pill / Sign In */}
              {mounted && user ? (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="flex items-center gap-2 pl-2.5 pr-1.5 py-1 rounded-full border border-border-subtle hover:shadow-sm bg-pure-white transition-all cursor-pointer"
                >
                  <Menu className="w-3.5 h-3.5 text-on-surface-variant" />
                  <div className="w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center font-bold text-xs">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <Link href="/auth/login">
                    <Button variant="ghost" size="sm" className="rounded-full">
                      Sign In
                    </Button>
                  </Link>
                  <Link href="/auth/register" className="hidden sm:inline-flex">
                    <Button size="sm" className="rounded-full">
                      Sign Up
                    </Button>
                  </Link>
                </div>
              )}

              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-lg text-on-surface-variant hover:bg-surface-subtle cursor-pointer"
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 top-16 z-40 bg-black/40 flex flex-col animate-fade-in">
            <div className="bg-pure-white p-4 border-b border-border-subtle shadow-lg flex flex-col gap-1">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm ${
                      isActive ? "bg-primary-fixed text-primary font-semibold" : "hover:bg-surface-subtle text-on-surface"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{link.label}</span>
                  </Link>
                );
              })}

              {mounted && isAuthenticated && (
                <Link
                  href="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-surface-subtle text-on-surface font-medium text-sm"
                >
                  <User className="w-4 h-4" />
                  <span>My Profile</span>
                </Link>
              )}

              <div className="pt-2 mt-2 border-t border-border-subtle">
                {mounted && isAuthenticated ? (
                  <Button
                    variant="secondary"
                    className="w-full"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setAuthModalOpen(true);
                    }}
                  >
                    Account Settings
                  </Button>
                ) : (
                  <Link href="/auth/register" onClick={() => setMobileMenuOpen(false)}>
                    <Button className="w-full">Create Account</Button>
                  </Link>
                )}
              </div>
            </div>
            <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
          </div>
        )}
      </header>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-pure-white border-t border-border-subtle px-2 py-1.5 flex items-center justify-around">
        <Link
          href="/"
          className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-semibold ${
            pathname === "/" ? "text-primary" : "text-on-surface-variant"
          }`}
        >
          <Home className="w-5 h-5" />
          <span>Home</span>
        </Link>

        {mounted && isOwner ? (
          <>
            <Link
              href="/owner/dashboard"
              className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-semibold ${
                pathname.startsWith("/owner") ? "text-primary" : "text-on-surface-variant"
              }`}
            >
              <Inbox className="w-5 h-5" />
              <span>Inquiries</span>
            </Link>
            <Link
              href="/list-your-pg"
              className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-semibold ${
                pathname.startsWith("/list-your-pg") ? "text-primary" : "text-on-surface-variant"
              }`}
            >
              <PlusCircle className="w-5 h-5" />
              <span>List PG</span>
            </Link>
            <Link
              href="/messages"
              className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-semibold ${
                pathname.startsWith("/messages") ? "text-primary" : "text-on-surface-variant"
              }`}
            >
              <MessageSquare className="w-5 h-5" />
              <span>Chat</span>
            </Link>
            <Link
              href="/profile"
              className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-semibold ${
                pathname.startsWith("/profile") ? "text-primary" : "text-on-surface-variant"
              }`}
            >
              <User className="w-5 h-5" />
              <span>Profile</span>
            </Link>
          </>
        ) : mounted && isSeeker ? (
          <>
            <Link
              href="/pgs"
              className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-semibold ${
                pathname.startsWith("/pgs") ? "text-primary" : "text-on-surface-variant"
              }`}
            >
              <Building2 className="w-5 h-5" />
              <span>PGs</span>
            </Link>
            <Link
              href="/roommates"
              className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-semibold ${
                pathname.startsWith("/roommates") ? "text-primary" : "text-on-surface-variant"
              }`}
            >
              <Users className="w-5 h-5" />
              <span>Roomies</span>
            </Link>
            <Link
              href="/messages"
              className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-semibold ${
                pathname.startsWith("/messages") ? "text-primary" : "text-on-surface-variant"
              }`}
            >
              <MessageSquare className="w-5 h-5" />
              <span>Chat</span>
            </Link>
            <Link
              href="/profile"
              className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-semibold ${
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
              className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-semibold ${
                pathname.startsWith("/pgs") ? "text-primary" : "text-on-surface-variant"
              }`}
            >
              <Building2 className="w-5 h-5" />
              <span>Explore</span>
            </Link>
            <Link
              href="/auth/login"
              className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-semibold ${
                pathname.startsWith("/auth/login") ? "text-primary" : "text-on-surface-variant"
              }`}
            >
              <LogIn className="w-5 h-5" />
              <span>Sign In</span>
            </Link>
          </>
        )}
      </nav>

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </>
  );
}
