"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Building2,
  Users,
  Lock,
  Mail,
  User,
  Phone,
  MapPin,
  ArrowRight,
  ShieldCheck,
  CheckCircle,
  Sparkles,
} from "lucide-react";
import { useAuth, UserRole } from "@/lib/auth-context";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole = searchParams.get("role") === "owner" ? "PG_OWNER" : "USER";

  const { register } = useAuth();
  const [role, setRole] = useState<UserRole>(initialRole);

  // Common fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");

  // Seeker specific fields
  const [targetArea, setTargetArea] = useState("Cyber City");
  const [budget, setBudget] = useState("12000");
  const [diet, setDiet] = useState("Vegetarian");

  // Owner specific fields
  const [propertyName, setPropertyName] = useState("");
  const [ownerCityArea, setOwnerCityArea] = useState("Sector 22");

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setErrorMsg("Please fill in required fields");
      return;
    }
    setIsLoading(true);
    setErrorMsg("");

    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone.trim() || "+91 98765 43210",
        role,
        propertyName: role === "PG_OWNER" ? propertyName.trim() || `${name}'s PG` : undefined,
        targetArea: role === "PG_OWNER" ? ownerCityArea : targetArea,
        budget: role === "USER" ? budget : undefined,
        diet: role === "USER" ? diet : undefined,
      });

      if (role === "PG_OWNER") {
        router.push("/owner/dashboard");
      } else {
        router.push("/pgs");
      }
    } catch {
      setErrorMsg("Registration failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12 hero-glow">
      <div className="w-full max-w-lg bg-pure-white rounded-3xl border border-border-subtle shadow-xl p-6 sm:p-8 flex flex-col gap-6 animate-fade-in">
        {/* Brand Header */}
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2 group mb-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary to-primary-container flex items-center justify-center text-on-primary font-black text-xl shadow-xs">
              P
            </div>
            <span className="font-extrabold text-2xl text-on-surface tracking-tight">PGConnect</span>
          </Link>
          <h1 className="text-xl sm:text-2xl font-black text-on-surface">Create an Account</h1>
          <p className="text-xs text-on-surface-variant mt-1">
            Separate, specialized onboarding for Seekers and PG Owners
          </p>
        </div>

        {/* Role Selection Tabs */}
        <div className="grid grid-cols-2 p-1.5 bg-surface-subtle rounded-2xl border border-border-subtle">
          <button
            type="button"
            onClick={() => setRole("USER")}
            className={`py-3 px-3 rounded-xl text-xs font-bold flex flex-col items-center gap-1 transition-all ${
              role === "USER"
                ? "bg-pure-white text-primary shadow-xs ring-1 ring-primary/20"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>I Need PG / Roommate</span>
          </button>
          <button
            type="button"
            onClick={() => setRole("PG_OWNER")}
            className={`py-3 px-3 rounded-xl text-xs font-bold flex flex-col items-center gap-1 transition-all ${
              role === "PG_OWNER"
                ? "bg-pure-white text-primary shadow-xs ring-1 ring-primary/20"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>I am a PG Owner</span>
          </button>
        </div>

        {/* Role Banner */}
        <div
          className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
            role === "PG_OWNER"
              ? "bg-primary-fixed/40 text-primary border border-primary/20"
              : "bg-secondary-fixed/50 text-secondary border border-secondary/20"
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>
            {role === "PG_OWNER"
              ? "Owner Account: List properties in Gurgaon with zero broker fees and get direct tenant inquiries."
              : "Seeker Account: Search verified spaces, connect with lifestyle-matched flatmates, and chat directly."}
          </span>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-accent-rose/10 border border-accent-rose/20 text-accent-rose text-xs font-semibold text-center">
            {errorMsg}
          </div>
        )}

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                {role === "PG_OWNER" ? "Owner / Manager Name *" : "Full Name *"}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={role === "PG_OWNER" ? "e.g. Rajesh Sharma" : "e.g. Aarav Mehta"}
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-medium text-on-surface focus:outline-none focus:border-primary focus:bg-pure-white transition-all"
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
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-medium text-on-surface focus:outline-none focus:border-primary focus:bg-pure-white transition-all"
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
                placeholder={role === "PG_OWNER" ? "owner@brand.com" : "you@example.com"}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-medium text-on-surface focus:outline-none focus:border-primary focus:bg-pure-white transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Password *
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

          {/* Role-Specific Fields */}
          {role === "PG_OWNER" ? (
            <div className="p-3.5 rounded-2xl bg-surface-subtle border border-border-subtle flex flex-col gap-3">
              <span className="text-[11px] font-bold text-primary uppercase tracking-wider">
                🏢 PG Property Information
              </span>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  PG / Property Brand Name
                </label>
                <input
                  type="text"
                  value={propertyName}
                  onChange={(e) => setPropertyName(e.target.value)}
                  placeholder="e.g. Royal Co-Living Residency"
                  className="w-full px-3 py-2 rounded-xl bg-pure-white border border-border-subtle text-xs font-medium text-on-surface focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Primary Locality in Gurgaon
                </label>
                <select
                  value={ownerCityArea}
                  onChange={(e) => setOwnerCityArea(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-pure-white border border-border-subtle text-xs font-semibold text-on-surface focus:outline-none focus:border-primary"
                >
                  <option value="Sector 22">Sector 22 (Near Maruti Gate 2)</option>
                  <option value="Cyber City">Cyber City / DLF Phase 2</option>
                  <option value="DLF Phase 3">DLF Phase 3 (Pink Town)</option>
                  <option value="Udyog Vihar">Udyog Vihar Phase 1-5</option>
                  <option value="Golf Course Road">Golf Course Road / Sec 42-43</option>
                </select>
              </div>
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
                    className="w-full px-3 py-2 rounded-xl bg-pure-white border border-border-subtle text-xs font-semibold text-on-surface focus:outline-none focus:border-primary"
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
                    Monthly Budget
                  </label>
                  <select
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-pure-white border border-border-subtle text-xs font-semibold text-on-surface focus:outline-none focus:border-primary"
                  >
                    <option value="8000">₹6,000 - ₹9,000</option>
                    <option value="12000">₹9,000 - ₹14,000</option>
                    <option value="16000">₹14,000 - ₹20,000</option>
                    <option value="25000">₹20,000+</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Food Habit Preference
                </label>
                <div className="flex gap-2">
                  {["Vegetarian", "Non-Vegetarian", "Flexible"].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setDiet(opt)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        diet === opt
                          ? "bg-secondary text-on-secondary shadow-xs"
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
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-primary to-primary-container text-on-primary font-bold text-xs shadow-md hover:shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer mt-1"
          >
            <span>{isLoading ? "Creating Account..." : `Register as ${role === "PG_OWNER" ? "PG Owner" : "Seeker"}`}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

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
