"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { getCustomPGs, subscribeRealtime, LivePGItem } from "@/lib/realtime-store";
import {
  Bookmark,
  Building2,
  MapPin,
  Trash2,
  MessageSquare,
  Star,
  Shield,
  Wifi,
  Navigation,
  Heart,
  Search,
  ArrowRight,
  Sparkles,
} from "lucide-react";

type SavedPGItem = LivePGItem & {
  phone?: string;
  address?: string;
};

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
  const { isAuthenticated } = useAuth();
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [allPGs, setAllPGs] = useState<SavedPGItem[]>([]);
  const [activeTab, setActiveTab] = useState<"pgs" | "roommates">("pgs");
  const [removingId, setRemovingId] = useState<string | null>(null);

  const loadAll = () => {
    try {
      const ids: string[] = JSON.parse(localStorage.getItem("pgconnect_saved_pgs_ids") || "[]");
      setSavedIds(ids);
      // Merge from full saved data + custom PGs + static PGs
      const fullData: Record<string, SavedPGItem> = JSON.parse(localStorage.getItem("pgconnect_saved_pgs_full") || "{}");
      const customPGs = getCustomPGs();
      const merged: SavedPGItem[] = ids.map((id) => {
        if (fullData[id]) return fullData[id];
        const custom = customPGs.find((p) => p.id === id);
        if (custom) return custom;
        const stat = STATIC_PGS.find((p) => p.id === id);
        if (stat) return stat;
        return null;
      }).filter(Boolean) as SavedPGItem[];
      setAllPGs(merged);
    } catch {
      setSavedIds([]);
      setAllPGs([]);
    }
  };

  useEffect(() => {
    // On first load — seed with 2 demo saved PGs if none exist
    try {
      const existing = localStorage.getItem("pgconnect_saved_pgs_ids");
      if (!existing) {
        const demoIds = ["pg-cyber-hub-1", "pg-udyog-vihar-1"];
        localStorage.setItem("pgconnect_saved_pgs_ids", JSON.stringify(demoIds));
        const fullData: Record<string, SavedPGItem> = {};
        STATIC_PGS.forEach((pg) => { fullData[pg.id] = pg; });
        localStorage.setItem("pgconnect_saved_pgs_full", JSON.stringify(fullData));
      }
    } catch {}
    loadAll();
    const unsub = subscribeRealtime(() => loadAll());
    return unsub;
  }, []);

  const removeSaved = (id: string) => {
    setRemovingId(id);
    setTimeout(() => {
      try {
        const updated = savedIds.filter((s) => s !== id);
        localStorage.setItem("pgconnect_saved_pgs_ids", JSON.stringify(updated));
        const fullData = JSON.parse(localStorage.getItem("pgconnect_saved_pgs_full") || "{}");
        delete fullData[id];
        localStorage.setItem("pgconnect_saved_pgs_full", JSON.stringify(fullData));
      } catch {}
      loadAll();
      setRemovingId(null);
    }, 350);
  };

  const savedPGs = allPGs;

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center p-6">
        <div className="max-w-sm w-full text-center">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-violet-500/20 to-pink-500/20 border border-violet-500/30 flex items-center justify-center mx-auto mb-6">
            <Bookmark className="w-10 h-10 text-violet-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-3">Your Saved PGs</h2>
          <p className="text-gray-400 mb-8">Log in to view and manage your saved PG listings.</p>
          <Link href="/auth/login" className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-violet-600 to-pink-600 text-white rounded-xl font-semibold">
            Log In to Continue <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Header */}
      <div className="relative overflow-hidden border-b border-white/5">
        <div className="absolute inset-0 bg-gradient-to-r from-violet-600/5 to-pink-600/5" />
        <div className="max-w-6xl mx-auto px-4 py-8 relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center">
              <Heart className="w-5 h-5 text-white fill-white" />
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-white">Saved</h1>
          </div>
          <p className="text-gray-400 ml-13">Your shortlisted PGs and connections</p>

          {/* Tabs */}
          <div className="flex gap-2 mt-6">
            {(["pgs", "roommates"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-5 py-2 rounded-full text-sm font-medium transition-all ${
                  activeTab === tab
                    ? "bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-lg shadow-violet-500/25"
                    : "bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white border border-white/10"
                }`}
              >
                {tab === "pgs" ? `PG Listings (${savedPGs.length})` : "Connections (0)"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {activeTab === "pgs" && (
          <>
            {savedPGs.length === 0 ? (
              <div className="text-center py-20">
                <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-6">
                  <Search className="w-10 h-10 text-gray-600" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">No saved PGs yet</h3>
                <p className="text-gray-500 mb-6">Browse PG listings and tap the heart icon to save them here.</p>
                <Link href="/pgs" className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-violet-600 to-pink-600 text-white rounded-xl font-semibold">
                  <Building2 className="w-4 h-4" /> Browse PGs
                </Link>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {savedPGs.map((pg) => (
                  <div
                    key={pg.id}
                    className={`group relative bg-gray-900/60 backdrop-blur-sm border border-white/10 rounded-2xl overflow-hidden card-shine hover:border-violet-500/30 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-violet-500/10 ${
                      removingId === pg.id ? "opacity-0 scale-95" : "opacity-100 scale-100"
                    } transition-all duration-350`}
                  >
                    {/* Image */}
                    <div className="relative h-44 overflow-hidden">
                      <img src={pg.image} alt={pg.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      <div className="absolute inset-0 bg-gradient-to-t from-gray-900/80 via-transparent to-transparent" />
                      {pg.verified && (
                        <div className="absolute top-3 left-3 flex items-center gap-1 bg-emerald-500/90 backdrop-blur-sm text-white text-xs font-medium px-2.5 py-1 rounded-full">
                          <Shield className="w-3 h-3" /> Verified
                        </div>
                      )}
                      <button
                        onClick={() => removeSaved(pg.id)}
                        className="absolute top-3 right-3 p-1.5 rounded-full bg-black/50 backdrop-blur-sm hover:bg-rose-500/80 text-rose-400 hover:text-white transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <div className="absolute bottom-3 left-3 flex items-center gap-1 bg-black/70 backdrop-blur-sm text-white text-xs px-2 py-1 rounded-full">
                        <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                        {pg.rating} ({pg.reviewsCount})
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-5">
                      <h3 className="font-bold text-white text-base mb-1 leading-tight line-clamp-2">{pg.name}</h3>
                      <div className="flex items-center gap-1.5 text-gray-400 text-sm mb-3">
                        <MapPin className="w-3.5 h-3.5 text-violet-400 flex-shrink-0" />
                        <span className="line-clamp-1">{pg.area}</span>
                      </div>

                      {/* Amenities */}
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {pg.amenities.slice(0, 3).map((a) => (
                          <span key={a} className="text-xs px-2 py-0.5 rounded-full bg-white/5 text-gray-400 border border-white/8">{a}</span>
                        ))}
                        {pg.amenities.length > 3 && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-white/5 text-gray-500">+{pg.amenities.length - 3}</span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-gray-500 text-xs mb-4">
                        <Navigation className="w-3 h-3 text-violet-400" />
                        {pg.distanceToMetro}
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-white/5">
                        <div>
                          <span className="text-xl font-bold text-white">₹{pg.price.toLocaleString()}</span>
                          <span className="text-gray-500 text-xs">/mo</span>
                        </div>
                        <div className="flex gap-2">
                          <Link
                            href={`/messages?to=${pg.ownerId || pg.id}&name=${encodeURIComponent(pg.ownerName || "Owner")}&type=owner`}
                            className="p-2 rounded-xl bg-white/5 hover:bg-violet-500/20 text-gray-400 hover:text-violet-400 border border-white/10 hover:border-violet-500/30 transition-all"
                          >
                            <MessageSquare className="w-4 h-4" />
                          </Link>
                          <Link
                            href={`/pgs/${pg.id}`}
                            className="px-3 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-500 hover:to-pink-500 text-white text-xs font-semibold transition-all"
                          >
                            View
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {savedPGs.length > 0 && (
              <div className="mt-8 text-center">
                <Link href="/pgs" className="inline-flex items-center gap-2 text-sm text-violet-400 hover:text-violet-300 transition-colors">
                  <Sparkles className="w-4 h-4" />
                  Discover more PGs
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </>
        )}

        {activeTab === "roommates" && (
          <div className="text-center py-20">
            <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-6">
              <Wifi className="w-10 h-10 text-gray-600" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">No saved connections</h3>
            <p className="text-gray-500 mb-6">Connect with potential roommates from the Roommates section.</p>
            <Link href="/roommates" className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-violet-600 to-pink-600 text-white rounded-xl font-semibold">
              Find Roommates <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
