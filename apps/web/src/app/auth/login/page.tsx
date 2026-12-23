"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, Users, Lock, Mail, ArrowRight, Sparkles } from "lucide-react";
import { useAuth, UserRole } from "@/lib/auth-context";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect");
  const initialRole = searchParams.get("role") === "owner" ? "PG_OWNER" : "USER";

  const { login } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg("Please enter both email and password.");
      return;
    }
    setIsLoading(true);
    setErrorMsg("");

    try {
      const loggedInUser = await login(email.trim(), password, selectedRole);
      if (redirectUrl) {
        router.push(redirectUrl);
      } else if (loggedInUser.role === "PG_OWNER") {
        router.push("/owner/dashboard");
      } else {
        router.push("/pgs");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Invalid email or password.";
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12 hero-glow">
      <div className="w-full max-w-md bg-pure-white rounded-3xl border border-border-subtle shadow-xl p-6 sm:p-8 flex flex-col gap-6 animate-fade-in">
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2 group mb-3">
            <div className="w-10 h-10 rounded-2xl bg-white border border-border-subtle flex items-center justify-center shadow-xs overflow-hidden">
              <img
                src="/pgconnect-icon.svg"
                alt="PGConnect"
                className="w-8 h-8 object-contain"
              />
            </div>
            <span className="font-extrabold text-2xl text-on-surface tracking-tight">PGConnect</span>
          </Link>
          <h1 className="text-xl sm:text-2xl font-black text-on-surface">Sign In</h1>
          <p className="text-xs text-on-surface-variant mt-1">
            Select your account type to continue
          </p>
        </div>

        {/* Role Switcher Tabs */}
        <div className="grid grid-cols-2 p-1.5 bg-surface-subtle rounded-2xl border border-border-subtle">
          <button
            type="button"
            onClick={() => {
              setSelectedRole("USER");
              setErrorMsg("");
            }}
            className={`py-3 px-3 rounded-xl text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
              selectedRole === "USER"
                ? "bg-pure-white text-secondary shadow-xs ring-1 ring-secondary/30"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Seeker (User)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedRole("PG_OWNER");
              setErrorMsg("");
            }}
            className={`py-3 px-3 rounded-xl text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
              selectedRole === "PG_OWNER"
                ? "bg-pure-white text-primary shadow-xs ring-1 ring-primary/30"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>PG Owner</span>
          </button>
        </div>

        <div
          className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
            selectedRole === "PG_OWNER"
              ? "bg-primary-fixed text-primary border border-primary/20"
              : "bg-secondary-fixed text-on-secondary-fixed border border-secondary/20"
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>
            {selectedRole === "PG_OWNER"
              ? "PG Owner Login: Upload PGs and manage real user inquiries."
              : "Seeker Login: Browse owner PGs, connect with interested peers & chat."}
          </span>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-accent-rose text-xs font-semibold text-center">
            {errorMsg}
          </div>
        )}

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
                placeholder={selectedRole === "PG_OWNER" ? "owner@gmail.com" : "seeker@gmail.com"}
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
            className="w-full py-3 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white font-bold text-xs shadow-md hover:shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer mt-1 disabled:opacity-60"
          >
            <span>{isLoading ? "Signing in..." : `Sign In as ${selectedRole === "PG_OWNER" ? "PG Owner" : "Seeker"}`}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="flex items-center gap-3 text-[10px] font-semibold text-on-surface-variant">
          <span className="h-px flex-1 bg-border-subtle" />
          OR
          <span className="h-px flex-1 bg-border-subtle" />
        </div>
        <GoogleSignInButton
          role={selectedRole}
          redirectUrl={redirectUrl}
          onError={setErrorMsg}
        />

        <p className="text-center text-xs text-on-surface-variant">
          New to PGConnect?{" "}
          <Link
            href={`/auth/register?role=${selectedRole === "PG_OWNER" ? "owner" : "seeker"}`}
            className="font-bold text-primary hover:underline"
          >
            Create {selectedRole === "PG_OWNER" ? "PG Owner" : "Seeker"} Account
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
