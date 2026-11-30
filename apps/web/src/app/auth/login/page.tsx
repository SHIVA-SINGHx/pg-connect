"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Building2,
  Users,
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  CheckCircle,
} from "lucide-react";
import { useAuth, UserRole } from "@/lib/auth-context";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect");
  const initialRole = searchParams.get("role") === "owner" ? "PG_OWNER" : "USER";

  const { login, loginAsDemo } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMsg("Please enter your email");
      return;
    }
    setIsLoading(true);
    setErrorMsg("");

    try {
      await login(email, password, selectedRole);
      if (redirectUrl) {
        router.push(redirectUrl);
      } else if (selectedRole === "PG_OWNER") {
        router.push("/owner/dashboard");
      } else {
        router.push("/pgs");
      }
    } catch {
      setErrorMsg("Authentication failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = (roleType: "user" | "owner") => {
    loginAsDemo(roleType);
    if (redirectUrl) {
      router.push(redirectUrl);
    } else if (roleType === "owner") {
      router.push("/owner/dashboard");
    } else {
      router.push("/pgs");
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12 hero-glow">
      <div className="w-full max-w-md bg-pure-white rounded-3xl border border-border-subtle shadow-xl p-6 sm:p-8 flex flex-col gap-6 animate-fade-in">
        {/* Brand Header */}
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2 group mb-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary to-primary-container flex items-center justify-center text-on-primary font-black text-xl shadow-xs">
              P
            </div>
            <span className="font-extrabold text-2xl text-on-surface tracking-tight">PGConnect</span>
          </Link>
          <h1 className="text-xl sm:text-2xl font-black text-on-surface">Welcome Back</h1>
          <p className="text-xs text-on-surface-variant mt-1">
            Choose your role to access your dedicated workspace
          </p>
        </div>

        {/* Role Switcher Tabs */}
        <div className="grid grid-cols-2 p-1.5 bg-surface-subtle rounded-2xl border border-border-subtle">
          <button
            type="button"
            onClick={() => setSelectedRole("USER")}
            className={`py-3 px-3 rounded-xl text-xs font-bold flex flex-col items-center gap-1 transition-all ${
              selectedRole === "USER"
                ? "bg-pure-white text-primary shadow-xs ring-1 ring-primary/20"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Find PG / Roomie</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedRole("PG_OWNER")}
            className={`py-3 px-3 rounded-xl text-xs font-bold flex flex-col items-center gap-1 transition-all ${
              selectedRole === "PG_OWNER"
                ? "bg-pure-white text-primary shadow-xs ring-1 ring-primary/20"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>PG Owner Portal</span>
          </button>
        </div>

        {/* Role Highlight Notice */}
        <div
          className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
            selectedRole === "PG_OWNER"
              ? "bg-primary-fixed/40 text-primary border border-primary/20"
              : "bg-secondary-fixed/50 text-secondary border border-secondary/20"
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>
            {selectedRole === "PG_OWNER"
              ? "Signing in to PG Owner Workspace: Manage listings & leads."
              : "Signing in as Seeker: Discover verified PGs & chat with roomies."}
          </span>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-accent-rose/10 border border-accent-rose/20 text-accent-rose text-xs font-semibold text-center">
            {errorMsg}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={selectedRole === "PG_OWNER" ? "owner@stanzaliving.com" : "aarav.mehta@example.com"}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-medium text-on-surface focus:outline-none focus:border-primary focus:bg-pure-white transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-medium text-on-surface focus:outline-none focus:border-primary focus:bg-pure-white transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-primary to-primary-container text-on-primary font-bold text-xs shadow-md hover:shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer mt-1"
          >
            <span>{isLoading ? "Signing in..." : `Sign In as ${selectedRole === "PG_OWNER" ? "Owner" : "Seeker"}`}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Quick Demo Login Option */}
        <div className="pt-2 border-t border-border-subtle flex flex-col gap-2">
          <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider text-center">
            ⚡ Quick 1-Click Demo Login
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleDemoLogin("user")}
              className="p-2.5 rounded-xl border border-border-subtle hover:border-secondary hover:bg-secondary-fixed/20 text-left transition-all"
            >
              <div className="text-[11px] font-bold text-on-surface">Seeker Demo</div>
              <div className="text-[10px] text-on-surface-variant">Aarav (Looking in Sec 22)</div>
            </button>
            <button
              type="button"
              onClick={() => handleDemoLogin("owner")}
              className="p-2.5 rounded-xl border border-border-subtle hover:border-primary hover:bg-primary-fixed/20 text-left transition-all"
            >
              <div className="text-[11px] font-bold text-on-surface">Owner Demo</div>
              <div className="text-[10px] text-on-surface-variant">Rajesh (PG Host)</div>
            </button>
          </div>
        </div>

        {/* Link to Register */}
        <p className="text-center text-xs text-on-surface-variant">
          Don&apos;t have an account yet?{" "}
          <Link
            href={`/auth/register?role=${selectedRole === "PG_OWNER" ? "owner" : "seeker"}`}
            className="font-bold text-primary hover:underline"
          >
            Register as {selectedRole === "PG_OWNER" ? "PG Owner" : "Seeker"}
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-xs text-on-surface-variant">Loading login...</div>}>
      <LoginForm />
    </Suspense>
  );
}
