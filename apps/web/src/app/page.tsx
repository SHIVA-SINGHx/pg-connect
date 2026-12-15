"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Users,
  Search,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  MessageSquare,
  TrendingUp,
  ChevronRight,
  PlusCircle,
  Inbox,
  Flame,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  api,
  type PGListingRead,
  type MatchResult,
  type OwnerInquiryRead,
} from "@/lib/api";
import { subscribeRealtime } from "@/lib/realtime-store";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80";

export default function HomePage() {
  const router = useRouter();
  const { user, isAuthenticated, isOwner, isSeeker } = useAuth();

  const [activeTab, setActiveTab] = useState<"pg" | "roommate">("pg");
  const [locality, setLocality] = useState("");
  const [budget, setBudget] = useState("20000");
  const [diet, setDiet] = useState("All");

  const [featuredPGs, setFeaturedPGs] = useState<PGListingRead[]>([]);
  const [totalPGs, setTotalPGs] = useState(0);
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [ownerListings, setOwnerListings] = useState<PGListingRead[]>([]);
  const [inquiries, setInquiries] = useState<OwnerInquiryRead[]>([]);

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        const res = await api.pgs.search({ page_size: 6 });
        if (active) {
          setFeaturedPGs(res.items || []);
          setTotalPGs(res.total || 0);
        }
      } catch {
        if (active) setFeaturedPGs([]);
      }

      if (isSeeker) {
        try {
          const m = await api.roommates.getMatches({ limit: 4, min_score: 0 });
          if (active) setMatches(m.items || []);
        } catch {
          if (active) setMatches([]);
        }
      }

      if (isOwner) {
        try {
          const [ol, inq] = await Promise.all([
            api.owner.getListings(),
            api.owner.getInquiries(),
          ]);
          if (active) {
            setOwnerListings(ol || []);
            setInquiries(inq || []);
          }
        } catch {
          // ignore
        }
      }
    };

    loadData();
    const unsub = subscribeRealtime(() => loadData());
    return () => {
      active = false;
      unsub();
    };
  }, [isSeeker, isOwner]);

  const popularAreas = [
    { name: "Cyber City", tag: "Tech Hub", href: "/pgs?area=Cyber%20City" },
    { name: "Sector 22", tag: "Student & IT", href: "/pgs?area=Sector%2022" },
    { name: "DLF Phase 3", tag: "Rapid Metro", href: "/pgs?area=DLF%20Phase%203" },
    { name: "Udyog Vihar", tag: "Corporate", href: "/pgs?area=Udyog%20Vihar" },
    { name: "Golf Course Rd", tag: "Luxury", href: "/pgs?area=Golf%20Course" },
  ];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === "pg") {
      const params = new URLSearchParams();
      if (locality.trim()) params.set("q", locality.trim());
      if (budget) params.set("maxBudget", budget);
      router.push(`/pgs?${params.toString()}`);
    } else {
      const params = new URLSearchParams();
      if (locality.trim()) params.set("q", locality.trim());
      if (diet !== "All") params.set("diet", diet);
      router.push(`/roommates?${params.toString()}`);
    }
  };

  const handleStartRoommateChat = async (targetUserId: string) => {
    try {
      const conv = await api.messages.startRoommateConversation(targetUserId);
      router.push(`/messages?convId=${conv.id}`);
    } catch {
      router.push("/messages");
    }
  };

  // ============================================================================
  // OWNER HOME VIEW
  // ============================================================================
  if (isOwner) {
    const newInquiriesCount = inquiries.filter((i) => i.status === "PENDING").length;
    return (
      <main className="w-full flex flex-col overflow-x-hidden">
        <section className="relative px-4 sm:px-6 lg:px-8 pt-10 pb-14 hero-glow hero-pattern">
          <div className="max-w-6xl mx-auto flex flex-col gap-8 animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-pure-white border border-primary/25 shadow-xs text-xs font-bold text-primary mb-4">
                  <span className="w-2 h-2 rounded-full bg-secondary animate-pulse-glow" />
                  <span>PG Owner Studio · Welcome, {user?.name}</span>
                </div>
                <h1 className="text-3xl sm:text-5xl font-black text-on-surface tracking-tight leading-tight">
                  Upload PGs &amp; manage{" "}
                  <span className="genz-gradient-text">real user inquiries</span>.
                </h1>
                <p className="text-sm sm:text-base text-on-surface-variant mt-3 leading-relaxed">
                  Every PG you upload saves directly to PostgreSQL and goes live immediately for verified Gurgaon Seekers.
                </p>
                <div className="flex flex-wrap gap-3 mt-6">
                  <Link
                    href="/list-your-pg"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-primary to-primary-container text-white text-sm font-bold shadow-lg hover:shadow-xl active:scale-95 transition-all"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>+ List New PG Property</span>
                  </Link>
                  <Link
                    href="/owner/dashboard"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl glass-panel text-on-surface text-sm font-bold hover:border-primary transition-all"
                  >
                    <Inbox className="w-4 h-4 text-primary" />
                    <span>Manage Inquiries ({newInquiriesCount} Pending)</span>
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-4 w-full md:w-auto md:min-w-[320px]">
                <div className="glass-panel rounded-2xl p-4 card-shine">
                  <Building2 className="w-5 h-5 text-primary mb-2" />
                  <div className="text-2xl font-black text-on-surface">{ownerListings.length}</div>
                  <div className="text-xs text-on-surface-variant font-medium">Your PGs in DB</div>
                </div>
                <div className="glass-panel rounded-2xl p-4 card-shine">
                  <Inbox className="w-5 h-5 text-secondary mb-2" />
                  <div className="text-2xl font-black text-on-surface">{inquiries.length}</div>
                  <div className="text-xs text-on-surface-variant font-medium">
                    Total Inquiries ({newInquiriesCount} new)
                  </div>
                </div>
                <div className="glass-panel rounded-2xl p-4 card-shine col-span-2 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-primary uppercase tracking-wider">
                      Zero Commission
                    </div>
                    <div className="text-sm font-bold text-on-surface mt-0.5">
                      Direct Tenant Messaging
                    </div>
                  </div>
                  <Link
                    href="/messages"
                    className="px-3.5 py-2 rounded-xl bg-primary-fixed text-primary text-xs font-bold hover:bg-primary hover:text-white transition-colors"
                  >
                    Open Chat
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Recent Inquiries Queue */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-on-surface">
                Incoming User Inquiries
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Live inquiries submitted by registered Seekers
              </p>
            </div>
            <Link href="/owner/dashboard" className="text-xs sm:text-sm font-bold text-primary hover:underline flex items-center gap-1">
              <span>Full Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {inquiries.length === 0 ? (
            <div className="bg-pure-white rounded-3xl border border-border-subtle p-10 text-center">
              <Inbox className="w-10 h-10 text-outline mx-auto mb-2" />
              <p className="text-sm font-bold text-on-surface">No inquiries received yet</p>
              <p className="text-xs text-on-surface-variant mt-1">
                Once you list a PG and Seekers send inquiries, they will appear here in real time.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {inquiries.slice(0, 3).map((inq) => (
                <div
                  key={inq.id}
                  className="bg-pure-white rounded-2xl border border-border-subtle p-5 card-shine flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-bold text-sm text-on-surface">{inq.seeker_name}</span>
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-primary-fixed text-primary">
                        {inq.status.replace("_", " ")}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-primary mb-1">{inq.pg_name}</div>
                    <p className="text-xs text-on-surface-variant line-clamp-2">{inq.message}</p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-border-subtle">
                    <span className="text-[11px] font-medium text-on-surface-variant">{inq.sharing_type}</span>
                    <Link href="/owner/dashboard" className="text-xs font-bold text-primary hover:underline">
                      Manage →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    );
  }

  // ============================================================================
  // GUEST OR SEEKER HOME VIEW
  // ============================================================================
  return (
    <main className="w-full flex flex-col overflow-x-hidden">
      <section className="relative px-4 sm:px-6 lg:px-8 pt-10 pb-16 sm:pt-14 sm:pb-20 hero-glow hero-pattern">
        <div className="max-w-6xl mx-auto flex flex-col items-center text-center gap-6 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-panel shadow-xs text-xs font-bold text-primary">
            <span className="w-2 h-2 rounded-full bg-secondary animate-pulse-glow" />
            <span>
              {isSeeker
                ? `Welcome ${user?.name.split(" ")[0]} 👋 · Live PostgreSQL Inventory`
                : "Gurgaon's #1 Zero-Brokerage PG & Roommate Ecosystem"}
            </span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-on-surface tracking-tight leading-[1.1]">
            Find your{" "}
            <span className="genz-gradient-text">dream PG</span>.
            <br className="hidden sm:block" /> Vibe with your{" "}
            <span className="bg-gradient-to-r from-secondary to-primary bg-clip-text text-transparent">
              crew
            </span>
            .
          </h1>

          <p className="max-w-2xl text-sm sm:text-base lg:text-lg text-on-surface-variant leading-relaxed">
            Real PG listings uploaded by verified Owners, real registered Seekers interested in each PG, and real-time roommate matchmaking.
          </p>

          {/* Role Entry Cards when Logged Out */}
          {!isAuthenticated ? (
            <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 mt-2 text-left">
              <div className="glass-panel rounded-3xl p-6 card-shine flex flex-col justify-between gap-5 border-2 border-secondary/30">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-11 h-11 rounded-2xl bg-secondary/15 text-secondary flex items-center justify-center">
                      <Users className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] font-extrabold px-3 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed">
                      FOR SEEKERS
                    </span>
                  </div>
                  <h2 className="text-xl font-black text-on-surface">
                    Looking for PG &amp; Roommates?
                  </h2>
                  <p className="text-xs sm:text-sm text-on-surface-variant mt-1.5 leading-relaxed">
                    Register or sign in to explore live owner-uploaded PGs, see who else is interested, connect &amp; chat.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/auth/login?role=seeker"
                    className="py-2.5 px-4 rounded-xl bg-surface-subtle hover:bg-surface-muted border border-border-subtle text-center text-xs font-bold text-on-surface transition-all"
                  >
                    Seeker Sign In
                  </Link>
                  <Link
                    href="/auth/register?role=seeker"
                    className="py-2.5 px-4 rounded-xl bg-secondary hover:bg-secondary-container text-center text-xs font-bold text-white shadow-sm transition-all"
                  >
                    Register as Seeker
                  </Link>
                </div>
              </div>

              <div className="glass-panel rounded-3xl p-6 card-shine flex flex-col justify-between gap-5 border-2 border-primary/30">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-11 h-11 rounded-2xl bg-primary/15 text-primary flex items-center justify-center">
                      <Building2 className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] font-extrabold px-3 py-1 rounded-full bg-primary-fixed text-primary">
                      FOR PG OWNERS
                    </span>
                  </div>
                  <h2 className="text-xl font-black text-on-surface">
                    Own a PG in Gurgaon?
                  </h2>
                  <p className="text-xs sm:text-sm text-on-surface-variant mt-1.5 leading-relaxed">
                    Register or sign in as a PG Owner to upload properties and manage incoming Seeker inquiries.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/auth/login?role=owner"
                    className="py-2.5 px-4 rounded-xl bg-surface-subtle hover:bg-surface-muted border border-border-subtle text-center text-xs font-bold text-on-surface transition-all"
                  >
                    Owner Sign In
                  </Link>
                  <Link
                    href="/auth/register?role=owner"
                    className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-primary to-primary-container text-center text-xs font-bold text-white shadow-sm transition-all"
                  >
                    Register as Owner
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSearch}
              className="w-full max-w-3xl glass-panel rounded-3xl shadow-xl p-3 sm:p-5 text-left mt-2"
            >
              <div className="inline-grid grid-cols-2 p-1 bg-surface-subtle rounded-2xl mb-4 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setActiveTab("pg")}
                  className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    activeTab === "pg"
                      ? "bg-pure-white text-primary shadow-sm"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <Building2 className="w-4 h-4" />
                  <span>Explore PGs</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("roommate")}
                  className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    activeTab === "roommate"
                      ? "bg-pure-white text-primary shadow-sm"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Find Roommates</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                <div className="sm:col-span-6 relative">
                  <MapPin className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    placeholder={
                      activeTab === "pg"
                        ? "Search Cyber City, Sector 22, DLF Phase 3..."
                        : "Target area, company, or lifestyle..."
                    }
                    className="w-full pl-10 pr-4 py-3 rounded-2xl bg-surface-subtle/80 border border-border-subtle text-xs sm:text-sm font-medium text-on-surface focus:outline-none focus:border-primary focus:bg-pure-white"
                  />
                </div>

                <div className="sm:col-span-3">
                  {activeTab === "pg" ? (
                    <select
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      className="w-full px-3.5 py-3 rounded-2xl bg-surface-subtle/80 border border-border-subtle text-xs sm:text-sm font-semibold text-on-surface"
                    >
                      <option value="10000">Under ₹10,000</option>
                      <option value="15000">Under ₹15,000</option>
                      <option value="20000">Under ₹20,000</option>
                      <option value="30000">Any Budget</option>
                    </select>
                  ) : (
                    <select
                      value={diet}
                      onChange={(e) => setDiet(e.target.value)}
                      className="w-full px-3.5 py-3 rounded-2xl bg-surface-subtle/80 border border-border-subtle text-xs sm:text-sm font-semibold text-on-surface"
                    >
                      <option value="All">Any Diet</option>
                      <option value="Vegetarian">Vegetarian</option>
                      <option value="Non-Vegetarian">Non-Vegetarian</option>
                    </select>
                  )}
                </div>

                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    className="w-full py-3 px-5 rounded-2xl bg-gradient-to-r from-primary to-primary-container hover:shadow-lg text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
                  >
                    <Search className="w-4 h-4" />
                    <span>Explore</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Live DB Metrics */}
          <div className="grid grid-cols-3 gap-4 sm:gap-10 pt-4 text-center">
            <div>
              <div className="text-xl sm:text-2xl font-black text-on-surface">{totalPGs}</div>
              <div className="text-[11px] sm:text-xs font-medium text-on-surface-variant">Live PGs Uploaded</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black text-primary">0%</div>
              <div className="text-[11px] sm:text-xs font-medium text-on-surface-variant">Brokerage Fee</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black text-secondary">100%</div>
              <div className="text-[11px] sm:text-xs font-medium text-on-surface-variant">Real PostgreSQL Data</div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Hubs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-on-surface">Popular Gurgaon Hubs</h2>
            <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
              Click any hub to filter live owner-listed PGs
            </p>
          </div>
          <Link href="/pgs" className="text-xs sm:text-sm font-bold text-primary hover:underline flex items-center gap-1">
            <span>View all</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {popularAreas.map((area) => (
            <Link
              key={area.name}
              href={area.href}
              className="group p-4 rounded-2xl bg-pure-white border border-border-subtle card-shine flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-xl bg-primary-fixed text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors">
                  <MapPin className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-surface-subtle text-on-surface-variant">
                  {area.tag}
                </span>
              </div>
              <div className="font-bold text-sm text-on-surface group-hover:text-primary transition-colors">
                {area.name}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Live PGs from Supabase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-secondary uppercase tracking-wider mb-1">
              <Flame className="w-3.5 h-3.5" />
              Uploaded by Registered PG Owners
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-on-surface">Live Verified PGs</h2>
          </div>
          <Link href="/pgs" className="text-xs sm:text-sm font-bold text-primary hover:underline flex items-center gap-1">
            <span>Explore all PGs</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {featuredPGs.length === 0 ? (
          <div className="bg-pure-white rounded-3xl border border-border-subtle p-10 text-center">
            <Building2 className="w-10 h-10 text-outline mx-auto mb-3" />
            <h3 className="text-base font-bold text-on-surface">No PGs Uploaded Yet</h3>
            <p className="text-xs text-on-surface-variant mt-1 max-w-md mx-auto">
              Dummy data has been cleared. Register a PG Owner account and upload your first PG to see it live here!
            </p>
            {!isAuthenticated && (
              <Link
                href="/auth/register?role=owner"
                className="inline-flex items-center gap-2 mt-4 px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold"
              >
                <span>Register as PG Owner</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {featuredPGs.map((pg) => (
              <Link
                key={pg.id}
                href={`/pgs/${pg.id}`}
                className="group bg-pure-white rounded-3xl border border-border-subtle overflow-hidden card-shine flex flex-col"
              >
                <div className="relative h-48 overflow-hidden bg-surface-muted">
                  <img
                    src={(pg.media && pg.media[0]?.storage_path) || FALLBACK_IMAGE}
                    alt={pg.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                  <div className="absolute top-3 left-3 flex gap-1.5">
                    {pg.is_verified && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-[11px] font-bold text-emerald-700">
                        <ShieldCheck className="w-3.5 h-3.5" /> Verified
                      </span>
                    )}
                    <span className="px-2.5 py-1 rounded-full bg-slate-900/80 text-white text-[11px] font-bold">
                      {pg.gender_preference === "MALE" ? "Boys" : pg.gender_preference === "FEMALE" ? "Girls" : "Unisex"}
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
                    <div className="text-lg font-black">
                      ₹{pg.price_from.toLocaleString()}
                      <span className="text-xs font-normal opacity-80">/mo</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-black/50 text-[11px] font-bold">
                      🔥 {pg.interested_count ?? 0} Interested
                    </span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-base text-on-surface group-hover:text-primary transition-colors line-clamp-1">
                      {pg.name}
                    </h3>
                    <p className="text-xs text-on-surface-variant flex items-center gap-1 mt-1">
                      <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span className="truncate">{pg.area}</span>
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Registered Roommates (Seeker Only) */}
      {isSeeker && (
        <section className="bg-surface-subtle/60 border-y border-border-subtle py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-primary uppercase tracking-wider mb-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  Registered Seekers in Database
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-on-surface">
                  Compatible Roommates
                </h2>
              </div>
              <Link href="/roommates" className="text-xs sm:text-sm font-bold text-primary hover:underline flex items-center gap-1">
                <span>Browse all matches</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {matches.length === 0 ? (
              <div className="bg-pure-white rounded-2xl border border-border-subtle p-8 text-center">
                <Users className="w-8 h-8 text-outline mx-auto mb-2" />
                <p className="text-sm font-bold text-on-surface">No other Seekers registered yet</p>
                <p className="text-xs text-on-surface-variant mt-1">
                  Register a second Seeker account in another tab to test live compatibility matching!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                {matches.map((m) => {
                  const candidate = m.candidate;
                  const u = candidate.user;
                  if (!u) return null;
                  return (
                    <div
                      key={candidate.id}
                      className="bg-pure-white rounded-2xl border border-border-subtle p-5 card-shine flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between"
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-primary-container text-white flex items-center justify-center font-black text-lg shrink-0">
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-base text-on-surface">{u.name}</h3>
                            <span className="px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[11px] font-bold">
                              {m.score}% Match
                            </span>
                          </div>
                          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
                            {candidate.company_or_college || "Gurgaon NCR"}
                          </p>
                          <p className="text-xs text-primary font-semibold mt-1">
                            {(candidate.preferred_areas || ["Gurgaon"]).join(", ")} · ₹{(candidate.budget_min || 8000).toLocaleString()}-₹{(candidate.budget_max || 18000).toLocaleString()}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleStartRoommateChat(u.id)}
                        className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-primary-fixed hover:bg-primary text-primary hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all shrink-0 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Chat Now</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {!isAuthenticated && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
          <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-purple-950 p-6 sm:p-10 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs font-bold text-indigo-200 mb-3">
                <TrendingUp className="w-3.5 h-3.5" />
                For PG &amp; Co-Living Owners
              </div>
              <h2 className="text-2xl sm:text-3xl font-black leading-tight text-white">
                Own a PG in Gurgaon? Publish directly to Supabase DB.
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
                Create an Owner account, upload your PG in 2 minutes, and manage real Seeker inquiries from your Owner Studio.
              </p>
              <div className="flex flex-wrap gap-3 mt-5">
                <Link
                  href="/auth/register?role=owner"
                  className="px-5 py-3 rounded-xl bg-white text-slate-900 font-bold text-xs sm:text-sm hover:bg-indigo-100 transition-colors inline-flex items-center gap-2"
                >
                  <span>Register as PG Owner</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 w-full md:w-auto">
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 mb-2" />
                <div className="text-lg font-black text-white">Real DB</div>
                <div className="text-[11px] text-slate-300">Instant Persistence</div>
              </div>
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15">
                <ShieldCheck className="w-5 h-5 text-indigo-300 mb-2" />
                <div className="text-lg font-black text-white">Verified</div>
                <div className="text-[11px] text-slate-300">Direct Inquiry Queue</div>
              </div>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
