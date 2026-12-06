"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { getCustomPGs, subscribeRealtime, type LivePGItem } from "@/lib/realtime-store";
import {
  Bookmark,
  Building2,
  MapPin,
  Trash2,
  MessageSquare,
  Star,
  Shield,
  Navigation,
  Heart,
  Search,
  ArrowRight,
  Sparkles,
  Users,
} from "lucide-react";

type SavedPGItem = LivePGItem & {
  phone?: string;
  address?: string;
};

interface SavedRoommateItem {
  id: string;
  name: string;
  age: number;
  gender: string;
  occupation: string;
  company: string;
  budget: number;
  preferredAreas: string[];
  lifestyle: string[];
  image: string;
}

const STATIC_PGS: SavedPGItem[] = [
  {
    id: "pg-cyber-hub-1",
    name: "Stanza Living — Cyber Hub Haven",
    area: "Cyber City, DLF Phase 2",
    price: 11500,
    gender: "Unisex",
    sharing: ["Twin", "Single"],
    rating: 4.8,
    reviewsCount: 38,
    verified: true,
    amenities: ["WiFi", "Power Backup", "Food Included", "AC", "Laundry"],
    image: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80",
    distanceToMetro: "350m from Sikanderpur Metro",
  },
  {
    id: "pg-udyog-vihar-1",
    name: "Zolo Serene — Premium Co-Living",
    area: "Udyog Vihar Phase 4",
    price: 13200,
    gender: "Female",
    sharing: ["Single", "Twin"],
    rating: 4.9,
    reviewsCount: 47,
    verified: true,
    amenities: ["WiFi", "AC", "Food Included", "Gym", "24/7 Security"],
    image: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80",
    distanceToMetro: "800m from Micromax Moulsari Ave",
  },
];

export default function SavedPage() {
  const { isAuthenticated, isOwner } = useAuth();
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [savedPGs, setSavedPGs] = useState<SavedPGItem[]>([]);
  const [savedRoommates, setSavedRoommates] = useState<SavedRoommateItem[]>([]);
  const [activeTab, setActiveTab] = useState<"pgs" | "roommates">("pgs");

  const loadAll = () => {
    try {
      const ids: string[] = JSON.parse(localStorage.getItem("pgconnect_saved_pgs_ids") || "[]");
      setSavedIds(ids);
      const fullData: Record<string, SavedPGItem> = JSON.parse(localStorage.getItem("pgconnect_saved_pgs_full") || "{}");
      const customPGs = getCustomPGs();
      const merged: SavedPGItem[] = ids
        .map((id) => {
          if (fullData[id]) return fullData[id];
          const custom = customPGs.find((p) => p.id === id);
          if (custom) return custom;
          const stat = STATIC_PGS.find((p) => p.id === id);
          if (stat) return stat;
          return null;
        })
        .filter(Boolean) as SavedPGItem[];
      setSavedPGs(merged);

      const rmRaw = localStorage.getItem("pgconnect_saved_roommates");
      if (rmRaw) {
        setSavedRoommates(JSON.parse(rmRaw));
      }
    } catch {
      setSavedIds([]);
      setSavedPGs([]);
    }
  };

  useEffect(() => {
    try {
      const existing = localStorage.getItem("pgconnect_saved_pgs_ids");
      if (!existing) {
        const demoIds = ["pg-cyber-hub-1", "pg-udyog-vihar-1"];
        localStorage.setItem("pgconnect_saved_pgs_ids", JSON.stringify(demoIds));
        const fullData: Record<string, SavedPGItem> = {};
        STATIC_PGS.forEach((pg) => {
          fullData[pg.id] = pg;
        });
        localStorage.setItem("pgconnect_saved_pgs_full", JSON.stringify(fullData));
      }
    } catch {}
    loadAll();
    const unsub = subscribeRealtime(() => loadAll());
    return unsub;
  }, []);

  const removeSavedPG = (id: string) => {
    try {
      const updated = savedIds.filter((s) => s !== id);
      localStorage.setItem("pgconnect_saved_pgs_ids", JSON.stringify(updated));
      const fullData = JSON.parse(localStorage.getItem("pgconnect_saved_pgs_full") || "{}");
      delete fullData[id];
      localStorage.setItem("pgconnect_saved_pgs_full", JSON.stringify(fullData));
    } catch {}
    loadAll();
  };

  const removeSavedRoommate = (id: string) => {
    const next = savedRoommates.filter((r) => r.id !== id);
    setSavedRoommates(next);
    try {
      localStorage.setItem("pgconnect_saved_roommates", JSON.stringify(next));
    } catch {}
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-[75vh] bg-surface flex items-center justify-center p-6 animate-fade-in">
        <div className="max-w-sm w-full text-center bg-pure-white rounded-3xl border border-border-subtle p-8 shadow-lg">
          <div className="w-16 h-16 rounded-2xl bg-primary-fixed text-primary flex items-center justify-center mx-auto mb-5">
            <Bookmark className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-on-surface mb-2">Your Saved Shortlist</h2>
          <p className="text-xs text-on-surface-variant mb-6">
            Sign in as a Seeker to access your shortlisted PGs and roommate profiles.
          </p>
          <Link
            href="/auth/login?role=seeker&redirect=/saved"
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primary to-primary-container text-white rounded-xl font-bold text-xs"
          >
            Sign In to Continue <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  if (isOwner) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center animate-fade-in">
        <div className="w-16 h-16 rounded-3xl bg-primary-fixed text-primary flex items-center justify-center mx-auto mb-4">
          <Building2 className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-black text-on-surface mb-2">PG Owner Account Active</h1>
        <p className="text-sm text-on-surface-variant mb-6">
          Saved shortlists are for Seeker accounts. Manage your listed PGs and incoming user inquiries from your Owner Studio.
        </p>
        <Link
          href="/owner/dashboard"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold"
        >
          <span>Go to Owner Dashboard</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full animate-fade-in">
      {/* Header */}
      <div className="pb-6 border-b border-border-subtle mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary-container flex items-center justify-center text-white">
            <Heart className="w-5 h-5 fill-white" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-on-surface">Saved Shortlist</h1>
            <p className="text-xs text-on-surface-variant">Your bookmarked PGs and roommate picks</p>
          </div>
        </div>

        <div className="flex gap-2 mt-5">
          {(["pgs", "roommates"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activeTab === tab
                  ? "bg-gradient-to-r from-primary to-primary-container text-white shadow-sm"
                  : "bg-surface-subtle text-on-surface-variant hover:text-on-surface border border-border-subtle"
              }`}
            >
              {tab === "pgs"
                ? `PG Listings (${savedPGs.length})`
                : `Saved Roommates (${savedRoommates.length})`}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "pgs" && (
        <>
          {savedPGs.length === 0 ? (
            <div className="text-center py-16 bg-pure-white rounded-3xl border border-border-subtle">
              <Search className="w-12 h-12 text-outline mx-auto mb-3" />
              <h3 className="text-lg font-bold text-on-surface mb-1">No saved PGs yet</h3>
              <p className="text-xs text-on-surface-variant mb-6">
                Browse PG listings and tap the heart icon to save them here.
              </p>
              <Link
                href="/pgs"
                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primary to-primary-container text-white rounded-xl font-bold text-xs"
              >
                <Building2 className="w-4 h-4" /> Browse PGs
              </Link>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {savedPGs.map((pg) => (
                <div
                  key={pg.id}
                  className="group bg-pure-white border border-border-subtle rounded-3xl overflow-hidden card-shine flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-44 overflow-hidden bg-surface-muted">
                      <img
                        src={pg.image}
                        alt={pg.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                      {pg.verified && (
                        <div className="absolute top-3 left-3 flex items-center gap-1 bg-emerald-500 text-white text-[10px] font-bold px-2.5 py-1 rounded-full">
                          <Shield className="w-3 h-3" /> Verified
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => removeSavedPG(pg.id)}
                        className="absolute top-3 right-3 p-2 rounded-full bg-black/50 backdrop-blur-sm hover:bg-rose-500 text-white transition-all cursor-pointer"
                        title="Remove from saved"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <div className="absolute bottom-3 left-3 flex items-center gap-1 bg-black/70 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                        <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                        {pg.rating} ({pg.reviewsCount})
                      </div>
                    </div>

                    <div className="p-5">
                      <h3 className="font-bold text-on-surface text-base mb-1 line-clamp-1">{pg.name}</h3>
                      <div className="flex items-center gap-1.5 text-on-surface-variant text-xs mb-3">
                        <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span className="line-clamp-1">{pg.area}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {pg.amenities.slice(0, 3).map((a) => (
                          <span
                            key={a}
                            className="text-[11px] px-2 py-0.5 rounded-md bg-surface-subtle text-on-surface-variant border border-border-subtle"
                          >
                            {a}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5 text-secondary text-xs font-medium">
                        <Navigation className="w-3 h-3" />
                        {pg.distanceToMetro}
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-border-subtle flex items-center justify-between">
                    <div>
                      <span className="text-xl font-black text-primary">₹{pg.price.toLocaleString()}</span>
                      <span className="text-on-surface-variant text-xs">/mo</span>
                    </div>
                    <div className="flex gap-2">
                      <Link
                        href={`/messages?to=${encodeURIComponent(pg.ownerId || pg.id)}&name=${encodeURIComponent(pg.ownerName || "Owner")}&type=owner&subtitle=${encodeURIComponent(pg.name)}`}
                        className="p-2 rounded-xl bg-surface-subtle hover:bg-primary-fixed text-on-surface hover:text-primary border border-border-subtle transition-all"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </Link>
                      <Link
                        href={`/pgs/${pg.id}`}
                        className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold"
                      >
                        View
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {savedPGs.length > 0 && (
            <div className="mt-8 text-center">
              <Link href="/pgs" className="inline-flex items-center gap-2 text-xs font-bold text-primary hover:underline">
                <Sparkles className="w-4 h-4" />
                Discover more PGs
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}
        </>
      )}

      {activeTab === "roommates" && (
        <>
          {savedRoommates.length === 0 ? (
            <div className="text-center py-16 bg-pure-white rounded-3xl border border-border-subtle">
              <Users className="w-12 h-12 text-outline mx-auto mb-3" />
              <h3 className="text-lg font-bold text-on-surface mb-1">No saved roommates yet</h3>
              <p className="text-xs text-on-surface-variant mb-6">
                Connect or save roommates from the Roommates discovery page.
              </p>
              <Link
                href="/roommates"
                className="inline-flex items-center gap-2 px-6 py-3 bg-secondary text-white rounded-xl font-bold text-xs"
              >
                Find Roommates <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-5">
              {savedRoommates.map((rm) => (
                <div
                  key={rm.id}
                  className="bg-pure-white border border-border-subtle rounded-3xl p-5 card-shine flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <img
                      src={rm.image}
                      alt={rm.name}
                      className="w-14 h-14 rounded-2xl object-cover border border-border-subtle shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="font-bold text-on-surface truncate">
                        {rm.name}, {rm.age}
                      </h3>
                      <p className="text-xs text-primary font-semibold truncate">
                        {rm.occupation} · {rm.company}
                      </p>
                      <p className="text-[11px] text-on-surface-variant mt-0.5">
                        Budget up to ₹{rm.budget?.toLocaleString()}/mo
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={`/messages?to=${encodeURIComponent(rm.id)}&name=${encodeURIComponent(rm.name)}&type=roommate`}
                      className="px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-bold"
                    >
                      Chat
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeSavedRoommate(rm.id)}
                      className="p-2 rounded-xl bg-surface-subtle text-accent-rose hover:bg-rose-500/15 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
