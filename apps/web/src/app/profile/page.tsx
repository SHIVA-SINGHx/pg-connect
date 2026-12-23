"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { MapPin, Check, ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  api,
  type FoodPreference,
  type Occupation,
  type SleepSchedule,
} from "@/lib/api";
import { emitRealtimeSync } from "@/lib/realtime-store";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

export default function ProfilePage() {
  const { user, isOwner, isAuthenticated, refreshUser } = useAuth();
  const [isDiscoverable, setIsDiscoverable] = useState(true);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);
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
    setSaving(true);
    setErrorMsg("");
    try {
      const tasks: Promise<unknown>[] = [
        api.users.updateMe({ name: name.trim(), phone: phone.trim() || null }),
      ];
      if (!isOwner) {
        tasks.push(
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
          })
        );
      }
      await Promise.all(tasks);
      await refreshUser();
      if (!isOwner) emitRealtimeSync("roommates_updated");
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save changes.");
    } finally {
      setSaving(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <Card className="p-8">
          <h1 className="text-xl font-bold text-on-surface mb-2">Sign in to edit your profile</h1>
          <p className="text-xs text-on-surface-variant mb-6">
            Manage your account details and roommate preferences.
          </p>
          <Link href="/auth/login?redirect=/profile">
            <Button>
              Sign In <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </Card>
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
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-on-surface">Profile Settings</h1>
        <p className="text-sm text-on-surface-variant mt-0.5">
          Update your personal details{!isOwner ? " and roommate preferences" : ""}.
        </p>
      </div>

      {/* Header Card */}
      <Card className="p-6 mb-6 flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
        <div className="w-20 h-20 rounded-full bg-primary flex items-center justify-center text-white font-bold text-2xl shrink-0">
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 justify-between">
            <h2 className="text-xl font-bold text-on-surface truncate">{name || user?.name}</h2>
            <Badge variant={isOwner ? "default" : "success"}>
              {isOwner ? "PG Owner" : "Seeker"}
            </Badge>
          </div>
          <p className="text-sm text-on-surface-variant mt-1">{user?.email}</p>
          <div className="flex items-center justify-center sm:justify-start gap-1 text-xs text-on-surface-variant mt-2">
            <MapPin className="w-3.5 h-3.5 text-primary" />
            <span>Gurgaon, India</span>
          </div>
        </div>
      </Card>

      {loading ? (
        <div className="py-12 text-center">
          <div className="w-7 h-7 border-3 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      ) : (
        <form onSubmit={handleSave} className="flex flex-col gap-6">
          {/* Basic Account Info (Both Owner & Seeker) */}
          <Card className="p-6 space-y-4">
            <h3 className="text-base font-bold text-on-surface">Account Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">Full Name</label>
                <Input value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">Phone Number</label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
              </div>
            </div>
          </Card>

          {/* Seeker Lifestyle Preferences */}
          {!isOwner && (
            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-on-surface">Roommate Preferences</h3>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Helps match you with compatible flatmates in Gurgaon.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-medium text-on-surface-variant">
                    {isDiscoverable ? "Visible" : "Hidden"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsDiscoverable(!isDiscoverable)}
                    className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                      isDiscoverable ? "bg-primary" : "bg-outline-variant"
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full bg-white shadow-xs absolute top-0.5 transition-all ${
                        isDiscoverable ? "left-5.5" : "left-0.5"
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">Occupation</label>
                  <select
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value as Occupation)}
                    className="h-10 w-full rounded-lg border border-border-subtle bg-pure-white px-3 text-sm text-on-surface"
                  >
                    <option value="WORKING_PROFESSIONAL">Working Professional</option>
                    <option value="STUDENT">Student</option>
                    <option value="SELF_EMPLOYED">Self Employed</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">Company / College</label>
                  <Input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="e.g. Deloitte, NCU" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">Preferred Areas</label>
                  <Input value={targetArea} onChange={(e) => setTargetArea(e.target.value)} placeholder="Cyber City, Sector 22" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">Food Preference</label>
                  <select
                    value={diet}
                    onChange={(e) => setDiet(e.target.value as FoodPreference)}
                    className="h-10 w-full rounded-lg border border-border-subtle bg-pure-white px-3 text-sm text-on-surface"
                  >
                    <option value="VEGETARIAN">Vegetarian</option>
                    <option value="NON_VEGETARIAN">Non-Vegetarian</option>
                    <option value="EGGETARIAN">Eggetarian</option>
                    <option value="ANY">Any</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">Min Budget (₹)</label>
                  <Input type="number" value={budgetMin} onChange={(e) => setBudgetMin(e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">Max Budget (₹)</label>
                  <Input type="number" value={budgetMax} onChange={(e) => setBudgetMax(e.target.value)} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">About You</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Share a quick note about your routine and what you are looking for..."
                  className="w-full rounded-lg border border-border-subtle bg-pure-white px-3 py-2 text-sm text-on-surface placeholder:text-outline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 resize-none"
                />
              </div>
            </Card>
          )}

          {errorMsg && (
            <p className="text-xs font-semibold text-accent-rose">{errorMsg}</p>
          )}

          <div className="flex items-center justify-between gap-4">
            {savedSuccess ? (
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-secondary">
                <Check className="w-4 h-4" /> Changes saved
              </span>
            ) : (
              <span />
            )}
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
