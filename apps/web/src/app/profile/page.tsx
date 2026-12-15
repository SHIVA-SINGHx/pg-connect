"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { MapPin, ShieldCheck, Check, Building2, ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  api,
  type FoodPreference,
  type Occupation,
  type SleepSchedule,
} from "@/lib/api";
import { emitRealtimeSync } from "@/lib/realtime-store";

export default function ProfilePage() {
  const { user, isOwner, isAuthenticated, refreshUser } = useAuth();
  const [isDiscoverable, setIsDiscoverable] = useState(true);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [occupation, setOccupation] = useState<Occupation>("WORKING_PROFESSIONAL");
  const [targetArea, setTargetArea] = useState("Cyber City");
  const [budgetMin, setBudgetMin] = useState("10000");
  const [budgetMax, setBudgetMax] = useState("16000");
  const [diet, setDiet] = useState<FoodPreference>("VEGETARIAN");
  const [sleepSchedule, setSleepSchedule] = useState<SleepSchedule>("FLEXIBLE");
  const [bio, setBio] = useState("");

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone || "");
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      if (!isAuthenticated || isOwner) {
        setLoading(false);
        return;
      }
      try {
        const p = await api.profiles.getMyProfile();
        if (active && p) {
          if (p.occupation) setOccupation(p.occupation);
          if (p.company_or_college) setCompany(p.company_or_college);
          if (p.preferred_areas && p.preferred_areas.length > 0) {
            setTargetArea(p.preferred_areas.join(", "));
          }
          if (p.budget_min) setBudgetMin(String(p.budget_min));
          if (p.budget_max) setBudgetMax(String(p.budget_max));
          if (p.food_preference) setDiet(p.food_preference);
          if (p.sleep_schedule) setSleepSchedule(p.sleep_schedule);
          if (p.bio) setBio(p.bio);
          setIsDiscoverable(p.is_discoverable ?? true);
        }
      } catch {
        // ignore
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProfile();
    return () => {
      active = false;
    };
  }, [isAuthenticated, isOwner]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await Promise.all([
        api.users.updateMe({ name: name.trim(), phone: phone.trim() || null }),
        api.profiles.updateProfile({
          bio: bio.trim() || null,
          occupation,
          company_or_college: company.trim() || null,
          preferred_areas: targetArea
            .split(",")
            .map((a) => a.trim())
            .filter(Boolean),
          budget_min: parseInt(budgetMin, 10) || 8000,
          budget_max: parseInt(budgetMax, 10) || 18000,
          food_preference: diet,
          sleep_schedule: sleepSchedule,
          is_discoverable: isDiscoverable,
        }),
      ]);
      await refreshUser();
      emitRealtimeSync("roommates_updated");
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch {
      // ignore
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center animate-fade-in">
        <div className="bg-pure-white rounded-3xl border border-border-subtle p-8 shadow-lg">
          <h1 className="text-xl font-black text-on-surface mb-2">Sign In to Manage Profile</h1>
          <p className="text-xs text-on-surface-variant mb-6">
            Customize your roommate match preferences stored in PostgreSQL.
          </p>
          <Link
            href="/auth/login?role=seeker&redirect=/profile"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold"
          >
            <span>Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  if (isOwner) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center animate-fade-in">
        <div className="bg-pure-white rounded-3xl border border-border-subtle p-8 shadow-lg">
          <div className="w-16 h-16 rounded-2xl bg-primary-fixed text-primary flex items-center justify-center mx-auto mb-4">
            <Building2 className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-on-surface mb-2">{user?.name}</h1>
          <p className="text-xs font-bold text-primary mb-4">Verified PG Owner Account</p>
          <p className="text-sm text-on-surface-variant mb-6">
            Manage your PG listings and incoming tenant inquiries inside your Owner Studio.
          </p>
          <Link
            href="/owner/dashboard"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold"
          >
            <span>Open Owner Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  const initials =
    (name || user?.name || "PG")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "PG";

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full animate-fade-in">
      <div className="bg-pure-white rounded-3xl border border-border-subtle p-6 shadow-xs mb-6 flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
        <div className="relative">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary to-primary-container flex items-center justify-center text-white font-black text-3xl shadow-md">
            {initials}
          </div>
          <span className="absolute bottom-0 right-0 p-1.5 rounded-full bg-secondary text-white shadow-xs">
            <ShieldCheck className="w-4 h-4" />
          </span>
        </div>

        <div className="flex-1">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h1 className="text-2xl font-black text-on-surface">{name || user?.name}</h1>
              <p className="text-xs text-primary font-semibold mt-0.5">
                {occupation.replace("_", " ")} · {company || "Gurgaon NCR"}
              </p>
            </div>
            <span className="self-center sm:self-auto px-3 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed text-xs font-bold">
              ✓ Real DB Profile
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-on-surface-variant mt-3">
            <span>{user?.email}</span>
            {phone && (
              <>
                <span>•</span>
                <span>{phone}</span>
              </>
            )}
            <span>•</span>
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-primary" />
              Gurgaon, India
            </span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      ) : (
        <form onSubmit={handleSave} className="flex flex-col gap-6">
          <div className="bg-pure-white rounded-3xl border border-border-subtle p-6 shadow-xs">
            <div className="flex items-center justify-between mb-5 gap-4">
              <div>
                <h3 className="text-base font-black text-on-surface">
                  Roommate Matching &amp; Lifestyle Preferences
                </h3>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Updates your PostgreSQL profile used by the compatibility engine.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-bold text-on-surface">
                  {isDiscoverable ? "Discoverable" : "Hidden"}
                </span>
                <button
                  type="button"
                  onClick={() => setIsDiscoverable(!isDiscoverable)}
                  className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                    isDiscoverable ? "bg-secondary" : "bg-outline/40"
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full bg-white shadow-xs absolute top-0.5 transition-all ${
                      isDiscoverable ? "left-6" : "left-0.5"
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-surface-subtle p-3.5 rounded-xl border border-border-subtle">
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-transparent text-xs font-bold text-on-surface focus:outline-none"
                />
              </div>

              <div className="bg-surface-subtle p-3.5 rounded-xl border border-border-subtle">
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 ..."
                  className="w-full bg-transparent text-xs font-bold text-on-surface focus:outline-none"
                />
              </div>

              <div className="bg-surface-subtle p-3.5 rounded-xl border border-border-subtle">
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Company / College
                </label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="w-full bg-transparent text-xs font-bold text-on-surface focus:outline-none"
                />
              </div>

              <div className="bg-surface-subtle p-3.5 rounded-xl border border-border-subtle">
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Preferred Areas (comma separated)
                </label>
                <input
                  type="text"
                  value={targetArea}
                  onChange={(e) => setTargetArea(e.target.value)}
                  className="w-full bg-transparent text-xs font-bold text-on-surface focus:outline-none"
                />
              </div>

              <div className="bg-surface-subtle p-3.5 rounded-xl border border-border-subtle">
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Max Monthly Budget (₹)
                </label>
                <input
                  type="number"
                  value={budgetMax}
                  onChange={(e) => setBudgetMax(e.target.value)}
                  className="w-full bg-transparent text-xs font-bold text-on-surface focus:outline-none"
                />
              </div>

              <div className="bg-surface-subtle p-3.5 rounded-xl border border-border-subtle">
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Food Preference
                </label>
                <select
                  value={diet}
                  onChange={(e) => setDiet(e.target.value as FoodPreference)}
                  className="w-full bg-transparent text-xs font-bold text-on-surface focus:outline-none cursor-pointer"
                >
                  <option value="VEGETARIAN">Vegetarian</option>
                  <option value="NON_VEGETARIAN">Non-Vegetarian</option>
                  <option value="EGGETARIAN">Eggetarian</option>
                  <option value="ANY">Any</option>
                </select>
              </div>
            </div>

            <div className="mt-4 bg-surface-subtle p-3.5 rounded-xl border border-border-subtle">
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Short Bio
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full bg-transparent text-xs font-medium text-on-surface focus:outline-none resize-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            {savedSuccess ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-secondary">
                <Check className="w-4 h-4" /> Profile saved to Supabase PostgreSQL!
              </span>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold shadow-md cursor-pointer"
            >
              Save Profile to Database
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
