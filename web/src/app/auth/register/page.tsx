"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Building2, Users, Lock, Mail, User, Phone, ArrowRight, Sparkles } from "lucide-react";
import { useAuth, UserRole } from "@/lib/auth-context";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { api } from "@/lib/api";
import { APIError } from "@pgconnect/api-client";

function RegisterForm() {
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect");
  const initialRole = searchParams.get("role") === "owner" ? "PG_OWNER" : "USER";

  const { register } = useAuth();
  const [role, setRole] = useState<UserRole>(initialRole);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");

  // Seeker preferences
  const [targetArea, setTargetArea] = useState("Cyber City");
  const [budget, setBudget] = useState("12000");
  const [diet, setDiet] = useState("Vegetarian");
  const [company, setCompany] = useState("");

  // Owner preferences
  const [propertyName, setPropertyName] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [resendMessage, setResendMessage] = useState("");
  const [verificationSent, setVerificationSent] = useState(false);
  const [verificationNotice, setVerificationNotice] = useState("");
  const [resending, setResending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || password.length < 4) {
      setErrorMsg("Please fill name, valid email, and password (min 4 characters).");
      return;
    }
    setIsLoading(true);
    setErrorMsg("");

    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone.trim(),
        role,
        propertyName: role === "PG_OWNER" ? propertyName.trim() : undefined,
        targetArea: role === "USER" ? targetArea : undefined,
        budget: role === "USER" ? budget : undefined,
        diet: role === "USER" ? diet : undefined,
        company: role === "USER" ? company.trim() || "Gurgaon NCR" : undefined,
      });

      setVerificationNotice(`We sent a verification link to ${email.trim()}.`);
      setVerificationSent(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Registration failed. Please try again.";
      if (
        err instanceof APIError &&
        err.status === 503 &&
        err.detail.startsWith("Your account was created,")
      ) {
        setVerificationNotice("Your account was created, but we couldn't deliver the email. Try resending below.");
        setVerificationSent(true);
        return;
      }
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12 hero-glow">
      <div className="w-full max-w-lg bg-pure-white rounded-3xl border border-border-subtle shadow-xl p-6 sm:p-8 flex flex-col gap-6 animate-fade-in">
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
          <h1 className="text-xl sm:text-2xl font-bold text-on-surface">Create Account</h1>
          <p className="text-xs text-on-surface-variant mt-1">
            Join PGConnect as a Seeker or PG Owner
          </p>
        </div>

        {/* Role Selection Tabs */}
        <div className="grid grid-cols-2 p-1.5 bg-surface-subtle rounded-2xl border border-border-subtle">
          <button
            type="button"
            onClick={() => {
              setRole("USER");
              setErrorMsg("");
            }}
            className={`py-3 px-3 rounded-xl text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
              role === "USER"
                ? "bg-pure-white text-secondary shadow-xs ring-1 ring-secondary/30"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>I Need PG / Roommate</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRole("PG_OWNER");
              setErrorMsg("");
            }}
            className={`py-3 px-3 rounded-xl text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
              role === "PG_OWNER"
                ? "bg-pure-white text-primary shadow-xs ring-1 ring-primary/30"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>I am a PG Owner</span>
          </button>
        </div>

        <div
          className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
            role === "PG_OWNER"
              ? "bg-primary-fixed text-primary border border-primary/20"
              : "bg-secondary-fixed text-on-secondary-fixed border border-secondary/20"
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>
            {role === "PG_OWNER"
              ? "Owner Account: Upload PG properties & manage direct seeker inquiries."
              : "Seeker Account: Explore PGs, match with registered roommates & chat live."}
          </span>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-accent-rose text-xs font-semibold text-center">
            {errorMsg}
          </div>
        )}

        {verificationSent && (
          <div className="rounded-2xl border border-secondary/20 bg-secondary-fixed p-4 text-center">
            <p className="font-bold text-on-secondary-fixed">Verify your email to finish signing up.</p>
            <p className="mt-1 text-xs text-on-surface-variant">
              {verificationNotice}
            </p>
            <button
              type="button"
              disabled={resending}
              onClick={async () => {
                setResending(true);
                setErrorMsg("");
                try {
                  const result = await api.auth.resendVerification(email.trim());
                  setResendMessage(result.message);
                } catch (error) {
                  setErrorMsg(error instanceof Error ? error.message : "Could not resend the email.");
                } finally {
                  setResending(false);
                }
              }}
              className="mt-3 text-xs font-bold text-primary underline disabled:opacity-60"
            >
              {resending ? "Sending..." : "Resend verification email"}
            </button>
            {resendMessage && (
              <p className="mt-2 text-xs text-on-surface-variant">{resendMessage}</p>
            )}
          </div>
        )}

        {!verificationSent && <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                {role === "PG_OWNER" ? "Owner Name *" : "Full Name *"}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={role === "PG_OWNER" ? "Rajesh Sharma" : "Aarav Mehta"}
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-medium text-on-surface focus:outline-none focus:border-primary focus:bg-pure-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Mobile Number *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98112 23344"
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-medium text-on-surface focus:outline-none focus:border-primary focus:bg-pure-white"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Email Address *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-medium text-on-surface focus:outline-none focus:border-primary focus:bg-pure-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Password * (min 4 chars)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={4}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-medium text-on-surface focus:outline-none focus:border-primary focus:bg-pure-white"
              />
            </div>
          </div>

          {role === "PG_OWNER" ? (
            <div className="p-3.5 rounded-2xl bg-surface-subtle border border-border-subtle flex flex-col gap-3">
              <span className="text-[11px] font-bold text-primary uppercase tracking-wider">
                🏢 PG Brand / Residency Info
              </span>
              <input
                type="text"
                value={propertyName}
                onChange={(e) => setPropertyName(e.target.value)}
                placeholder="Property / Residency Name (optional)"
                className="w-full px-3 py-2 rounded-xl bg-pure-white border border-border-subtle text-xs font-medium text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
          ) : (
            <div className="p-3.5 rounded-2xl bg-surface-subtle border border-border-subtle flex flex-col gap-3">
              <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">
                🎯 Seeker &amp; Roommate Preferences
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Target Locality
                  </label>
                  <select
                    value={targetArea}
                    onChange={(e) => setTargetArea(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-pure-white border border-border-subtle text-xs font-semibold text-on-surface"
                  >
                    <option value="Cyber City">Cyber City / DLF Phase 2</option>
                    <option value="Sector 22">Sector 22</option>
                    <option value="DLF Phase 3">DLF Phase 3</option>
                    <option value="Udyog Vihar">Udyog Vihar</option>
                    <option value="Golf Course Road">Golf Course Road</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Monthly Budget (₹)
                  </label>
                  <select
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-pure-white border border-border-subtle text-xs font-semibold text-on-surface"
                  >
                    <option value="8000">₹6,000 - ₹9,000</option>
                    <option value="12000">₹9,000 - ₹15,000</option>
                    <option value="16000">₹14,000 - ₹20,000</option>
                    <option value="22000">₹20,000+</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Company / College
                </label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Deloitte, Zomato, NCU..."
                  className="w-full px-3 py-2 rounded-xl bg-pure-white border border-border-subtle text-xs font-medium text-on-surface"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Diet Preference
                </label>
                <div className="flex flex-wrap gap-2">
                  {["Vegetarian", "Non-Vegetarian", "Any"].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setDiet(opt)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        diet === opt
                          ? "bg-secondary text-white shadow-xs"
                          : "bg-pure-white border border-border-subtle text-on-surface-variant"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white font-bold text-xs shadow-md hover:shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer mt-1 disabled:opacity-60"
          >
            <span>{isLoading ? "Creating Account..." : `Register as ${role === "PG_OWNER" ? "PG Owner" : "Seeker"}`}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>}

        {!verificationSent && (
          <>
            <div className="flex items-center gap-3 text-[10px] font-semibold text-on-surface-variant">
              <span className="h-px flex-1 bg-border-subtle" />
              OR
              <span className="h-px flex-1 bg-border-subtle" />
            </div>
            <GoogleSignInButton
              role={role}
              redirectUrl={redirectUrl}
              onError={setErrorMsg}
            />
          </>
        )}

        <p className="text-center text-xs text-on-surface-variant">
          Already have an account?{" "}
          <Link
            href={`/auth/login?role=${role === "PG_OWNER" ? "owner" : "seeker"}`}
            className="font-bold text-primary hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-xs text-on-surface-variant">Loading registration...</div>}>
      <RegisterForm />
    </Suspense>
  );
}
