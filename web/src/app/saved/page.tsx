"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { api, type PGListingRead } from "@/lib/api";
import {
  Bookmark,
  Building2,
  MapPin,
  Trash2,
  MessageSquare,
  Shield,
  Heart,
  Search,
  ArrowRight,
  Sparkles,
} from "lucide-react";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80";

export default function SavedPage() {
  const router = useRouter();
  const { isAuthenticated, isOwner } = useAuth();
  const [savedPGs, setSavedPGs] = useState<PGListingRead[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSaved = async () => {
    if (!isAuthenticated || isOwner) {
      setLoading(false);
      return;
    }
    try {
      const list = await api.pgs.listSaved();
      setSavedPGs(list || []);
    } catch {
      setSavedPGs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSaved();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, isOwner]);

  const removeSavedPG = async (id: string) => {
    try {
      await api.pgs.unsave(id);
      setSavedPGs((prev) => prev.filter((p) => p.id !== id));
    } catch {
      // ignore
    }
  };

  const handleChatOwner = async (listingId: string) => {
    try {
      const conv = await api.messages.startOwnerConversation(listingId);
      router.push(`/messages?convId=${conv.id}`);
    } catch {
      router.push("/messages");
    }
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
            Sign in as a Seeker to view your saved PGs.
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
      <div className="pb-6 border-b border-border-subtle mb-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary-container flex items-center justify-center text-white">
            <Heart className="w-5 h-5 fill-white" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-on-surface">Saved PGs</h1>
            <p className="text-xs text-on-surface-variant">
              Your shortlisted properties ({savedPGs.length})
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      ) : savedPGs.length === 0 ? (
        <div className="text-center py-16 bg-pure-white rounded-3xl border border-border-subtle">
          <Search className="w-12 h-12 text-outline mx-auto mb-3" />
          <h3 className="text-lg font-bold text-on-surface mb-1">No saved PGs yet</h3>
          <p className="text-xs text-on-surface-variant mb-6">
            Browse owner-uploaded PG listings and tap the heart icon to save them here.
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
                    src={(pg.media && pg.media[0]?.storage_path) || FALLBACK_IMAGE}
                    alt={pg.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  {pg.is_verified && (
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
                </div>

                <div className="p-5">
                  <h3 className="font-bold text-on-surface text-base mb-1 line-clamp-1">{pg.name}</h3>
                  <div className="flex items-center gap-1.5 text-on-surface-variant text-xs mb-3">
                    <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="line-clamp-1">{pg.area}</span>
                  </div>
                  {pg.amenities && pg.amenities.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {pg.amenities.slice(0, 3).map((a) => (
                        <span
                          key={a}
                          className="text-[11px] px-2 py-0.5 rounded-md bg-surface-subtle text-on-surface-variant border border-border-subtle"
                        >
                          {a}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="px-5 pb-5 pt-3 border-t border-border-subtle flex items-center justify-between">
                <div>
                  <span className="text-xl font-black text-primary">₹{pg.price_from.toLocaleString()}</span>
                  <span className="text-on-surface-variant text-xs">/mo</span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleChatOwner(pg.id)}
                    className="p-2 rounded-xl bg-surface-subtle hover:bg-primary-fixed text-on-surface hover:text-primary border border-border-subtle transition-all cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </button>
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
    </div>
  );
}
