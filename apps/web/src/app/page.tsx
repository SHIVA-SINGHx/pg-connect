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
  Star,
  Zap,
  MessageSquare,
  TrendingUp,
  ChevronRight,
  PlusCircle,
  Inbox,
  Flame,
  UserPlus,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  getCustomPGs,
  getCustomRoommates,
  getPGInterests,
  getPGInquiries,
  subscribeRealtime,
  type LivePGItem,
  type LiveRoommateItem,
  type PGInterestedSeeker,
  type PGInquiry,
} from "@/lib/realtime-store";

const DEFAULT_FEATURED_PGS: LivePGItem[] = [
  {
    id: "pg-cyber-hub-1",
    name: "Stanza Living — Cyber Hub Haven",
    area: "Cyber City, DLF Phase 2",
    price: 11500,
    sharing: ["Twin", "Single"],
    gender: "Unisex",
    verified: true,
    rating: 4.8,
    reviewsCount: 38,
    amenities: ["WiFi", "3 Meals", "Power Backup", "AC"],
    image: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80",
    distanceToMetro: "350m from Sikanderpur Metro",
    status: "ACTIVE",
  },
  {
    id: "pg-sector-22-1",
    name: "Urban Nest Luxury Men's PG",
    area: "Sector 22 (Near Maruti Gate 2)",
    price: 8500,
    sharing: ["Twin", "Triple"],
    gender: "Male",
    verified: true,
    rating: 4.6,
    reviewsCount: 22,
    amenities: ["WiFi", "Attached Washroom", "Power Backup"],
    image: "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=800&q=80",
    distanceToMetro: "1.2 km from IndusInd Metro",
    status: "ACTIVE",
  },
  {
    id: "pg-udyog-vihar-1",
    name: "Zolo Serene — Premium Co-Living",
    area: "Udyog Vihar Phase 4",
    price: 13200,
    sharing: ["Single", "Twin"],
    gender: "Female",
    verified: true,
    rating: 4.9,
    reviewsCount: 47,
    amenities: ["WiFi", "Cook + Maid", "24/7 Security", "Gym"],
    image: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80",
    distanceToMetro: "800m from Moulsari Ave",
    status: "ACTIVE",
  },
];

const DEFAULT_ROOMMATES: LiveRoommateItem[] = [
  {
    id: "rm-1",
    name: "Aman Sharma",
    age: 24,
    gender: "Male",
    profession: "Software Engineer",
    company: "Zomato @ Cyber City",
    targetArea: "Cyber City / DLF Phase 3",
    budgetMin: 10000,
    budgetMax: 14000,
    moveInDate: "Immediate",
    matchScore: 95,
    matchReasons: ["Cyber City", "Non-smoker", "Early Bird"],
    diet: "Vegetarian",
    sleepSchedule: "Early Bird",
    workMode: "Hybrid",
    smoking: "Non-Smoker",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
    bio: "Looking for a clean, chill flatmate to share a 2BHK or Twin PG near Cyber Hub.",
  },
  {
    id: "rm-2",
    name: "Pooja Verma",
    age: 25,
    gender: "Female",
    profession: "Product Designer",
    company: "MakeMyTrip @ DLF Phase 2",
    targetArea: "Sector 22 / DLF Phase 2",
    budgetMin: 12000,
    budgetMax: 16000,
    moveInDate: "Next 15 Days",
    matchScore: 92,
    matchReasons: ["Quiet hours", "Vegetarian", "WFH"],
    diet: "Vegetarian",
    sleepSchedule: "Night Owl",
    workMode: "WFH",
    smoking: "Non-Smoker",
    avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80",
    bio: "Seeking a calm, creative roomie. Keep common areas tidy and love cooking chai.",
  },
];

export default function HomePage() {
  const router = useRouter();
  const { user, isAuthenticated, isOwner, isSeeker, loginAsDemo } = useAuth();

  const [activeTab, setActiveTab] = useState<"pg" | "roommate">("pg");
  const [locality, setLocality] = useState("");
  const [budget, setBudget] = useState("20000");
  const [diet, setDiet] = useState("All");

  const [featuredPGs, setFeaturedPGs] = useState<LivePGItem[]>(DEFAULT_FEATURED_PGS);
  const [featuredRoommates, setFeaturedRoommates] = useState<LiveRoommateItem[]>(DEFAULT_ROOMMATES);
  const [interests, setInterests] = useState<PGInterestedSeeker[]>([]);
  const [inquiries, setInquiries] = useState<PGInquiry[]>([]);

  useEffect(() => {
    const syncData = () => {
      const customPGs = getCustomPGs().filter((p) => p.status !== "FULL");
      setFeaturedPGs([...customPGs, ...DEFAULT_FEATURED_PGS].slice(0, 6));

      const customRoomies = getCustomRoommates();
      setFeaturedRoommates([...customRoomies, ...DEFAULT_ROOMMATES].slice(0, 4));

      setInterests(getPGInterests());
      setInquiries(getPGInquiries());
    };

    syncData();
    return subscribeRealtime((type) => {
      if (
        type === "pgs_updated" ||
        type === "roommates_updated" ||
        type === "pg_interests_updated" ||
        type === "inquiries_updated"
      ) {
        syncData();
      }
    });
  }, []);

  const popularAreas = [
    { name: "Cyber City", count: "64+ PGs", tag: "Tech Hub", href: "/pgs?area=Cyber%20City" },
    { name: "Sector 22", count: "48+ PGs", tag: "Student & IT", href: "/pgs?area=Sector%2022" },
    { name: "DLF Phase 3", count: "73+ PGs", tag: "Rapid Metro", href: "/pgs?area=DLF%20Phase%203" },
    { name: "Udyog Vihar", count: "52+ PGs", tag: "Corporate", href: "/pgs?area=Udyog%20Vihar" },
    { name: "Golf Course Rd", count: "39+ PGs", tag: "Luxury", href: "/pgs?area=Golf%20Course" },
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

  // ============================================================================
  // OWNER HOME VIEW (Strict Owner Separation)
  // ============================================================================
  if (isOwner) {
    const newInquiriesCount = inquiries.filter((i) => i.status === "NEW").length;
    return (
      <main className="w-full flex flex-col overflow-x-hidden">
        <section className="relative px-4 sm:px-6 lg:px-8 pt-10 pb-14 hero-glow hero-pattern">
          <div className="max-w-6xl mx-auto flex flex-col gap-8 animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-pure-white border border-primary/25 shadow-xs text-xs font-bold text-primary mb-4">
                  <span className="w-2 h-2 rounded-full bg-secondary animate-pulse-glow" />
                  <span>PG Owner Studio · Welcome back, {user?.name}</span>
                </div>
                <h1 className="text-3xl sm:text-5xl font-black text-on-surface tracking-tight leading-tight">
                  List your PG &amp; manage{" "}
                  <span className="genz-gradient-text">live user inquiries</span>.
                </h1>
                <p className="text-sm sm:text-base text-on-surface-variant mt-3 leading-relaxed">
                  Publish verified PG beds in Gurgaon and respond directly to incoming tenant visits, room requests, and real-time messages.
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
                    <span>Manage Inquiries ({newInquiriesCount} New)</span>
                  </Link>
                </div>
              </div>

              {/* Bento KPIs */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 w-full md:w-auto md:min-w-[320px]">
                <div className="glass-panel rounded-2xl p-4 card-shine">
                  <Building2 className="w-5 h-5 text-primary mb-2" />
                  <div className="text-2xl font-black text-on-surface">
                    {featuredPGs.length}
                  </div>
                  <div className="text-xs text-on-surface-variant font-medium">Live Properties</div>
                </div>
                <div className="glass-panel rounded-2xl p-4 card-shine">
                  <Inbox className="w-5 h-5 text-secondary mb-2" />
                  <div className="text-2xl font-black text-on-surface">
                    {inquiries.length}
                  </div>
                  <div className="text-xs text-on-surface-variant font-medium">
                    User Inquiries ({newInquiriesCount} new)
                  </div>
                </div>
                <div className="glass-panel rounded-2xl p-4 card-shine col-span-2 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-primary uppercase tracking-wider">
                      Zero Commission
                    </div>
                    <div className="text-sm font-bold text-on-surface mt-0.5">
                      Direct Seeker-to-Owner Chat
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

        {/* Recent Inquiries Quick Queue */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-on-surface">
                Latest User Inquiries
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Accept, schedule visits, or reply directly in real-time
              </p>
            </div>
            <Link
              href="/owner/dashboard"
              className="text-xs sm:text-sm font-bold text-primary hover:underline flex items-center gap-1"
            >
              <span>Full Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {inquiries.slice(0, 3).map((inq) => (
              <div
                key={inq.id}
                className="bg-pure-white rounded-2xl border border-border-subtle p-5 card-shine flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-bold text-sm text-on-surface">{inq.seekerName}</span>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-primary-fixed text-primary">
                      {inq.status.replace("_", " ")}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-primary mb-1">{inq.pgName}</div>
                  <p className="text-xs text-on-surface-variant line-clamp-2">{inq.message}</p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-border-subtle">
                  <span className="text-[11px] font-medium text-on-surface-variant">
                    {inq.sharingType}
                  </span>
                  <Link
                    href="/owner/dashboard"
                    className="text-xs font-bold text-primary hover:underline"
                  >
                    Manage →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    );
  }

  // ============================================================================
  // UNAUTHENTICATED OR SEEKER HOME VIEW
  // ============================================================================
  return (
    <main className="w-full flex flex-col overflow-x-hidden">
      {/* 1. Gen-Z Aesthetic Hero Section */}
      <section className="relative px-4 sm:px-6 lg:px-8 pt-10 pb-16 sm:pt-14 sm:pb-20 hero-glow hero-pattern">
        <div className="max-w-6xl mx-auto flex flex-col items-center text-center gap-6 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-panel shadow-xs text-xs font-bold text-primary">
            <span className="w-2 h-2 rounded-full bg-secondary animate-pulse-glow" />
            <span>
              {isSeeker
                ? `Hey ${user?.name.split(" ")[0]} 👋 · Find PGs, Interested Seekers & Roomies`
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
            Discover verified Gurgaon PGs, see who else is interested in the exact same PG, send connections &amp; chat before you even book a visit.
          </p>

          {/* Role-First Auth Entry Cards when NOT logged in */}
          {!isAuthenticated ? (
            <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 mt-2 text-left">
              {/* Seeker Auth Card */}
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
                    Browse verified PGs, see who else is interested in a PG, connect with fellow seekers &amp; chat in real-time.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5">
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
                      Join as Seeker
                    </Link>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      loginAsDemo("user");
                      router.push("/pgs");
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-secondary-fixed/60 hover:bg-secondary-fixed text-on-secondary-fixed text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>1-Click Seeker Demo (Aarav)</span>
                  </button>
                </div>
              </div>

              {/* PG Owner Auth Card */}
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
                    Dedicated Owner Studio: List your PG properties in 2 minutes, receive direct user inquiries &amp; manage visits effortlessly.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5">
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
                      List Your PG
                    </Link>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      loginAsDemo("owner");
                      router.push("/owner/dashboard");
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-primary-fixed/60 hover:bg-primary-fixed text-primary text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>1-Click Owner Demo (Rajesh)</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Seeker Search Glass Box */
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
                    className="w-full pl-10 pr-4 py-3 rounded-2xl bg-surface-subtle/80 border border-border-subtle text-xs sm:text-sm font-medium text-on-surface focus:outline-none focus:border-primary focus:bg-pure-white transition-all"
                  />
                </div>

                <div className="sm:col-span-3">
                  {activeTab === "pg" ? (
                    <select
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      className="w-full px-3.5 py-3 rounded-2xl bg-surface-subtle/80 border border-border-subtle text-xs sm:text-sm font-semibold text-on-surface focus:outline-none focus:border-primary"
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
                      className="w-full px-3.5 py-3 rounded-2xl bg-surface-subtle/80 border border-border-subtle text-xs sm:text-sm font-semibold text-on-surface focus:outline-none focus:border-primary"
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
                    className="w-full py-3 px-5 rounded-2xl bg-gradient-to-r from-primary to-primary-container hover:shadow-lg text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 active:scale-95 transition-all duration-200 cursor-pointer"
                  >
                    <Search className="w-4 h-4" />
                    <span>Explore</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 mt-3.5 pt-3 border-t border-border-subtle/60">
                <span className="text-[11px] font-bold text-on-surface-variant">Trending:</span>
                {["Cyber City", "Sector 22", "DLF Phase 3", "Udyog Vihar"].map((area) => (
                  <button
                    key={area}
                    type="button"
                    onClick={() => setLocality(area)}
                    className="px-2.5 py-1 rounded-full bg-surface-subtle hover:bg-primary-fixed/50 text-[11px] font-semibold text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
                  >
                    {area}
                  </button>
                ))}
              </div>
            </form>
          )}

          {/* Trust Metrics */}
          <div className="grid grid-cols-3 gap-4 sm:gap-10 pt-4 text-center">
            <div>
              <div className="text-xl sm:text-2xl font-black text-on-surface">1,200+</div>
              <div className="text-[11px] sm:text-xs font-medium text-on-surface-variant">Verified Beds</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black text-primary">0%</div>
              <div className="text-[11px] sm:text-xs font-medium text-on-surface-variant">Brokerage Fee</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black text-secondary">{interests.length}+</div>
              <div className="text-[11px] sm:text-xs font-medium text-on-surface-variant">Active PG Seekers</div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Popular Gurgaon Hubs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-on-surface">Popular Gurgaon Hubs</h2>
            <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
              High-demand neighborhoods near Rapid Metro &amp; tech parks
            </p>
          </div>
          <Link
            href="/pgs"
            className="text-xs sm:text-sm font-bold text-primary hover:underline flex items-center gap-1"
          >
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
              <div>
                <div className="font-bold text-sm text-on-surface group-hover:text-primary transition-colors">
                  {area.name}
                </div>
                <div className="text-xs text-on-surface-variant font-medium mt-0.5">{area.count}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Live Featured PGs with Interested Seekers Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-secondary uppercase tracking-wider mb-1">
              <Flame className="w-3.5 h-3.5" />
              Live Inventory + Interested Seekers
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-on-surface">Featured Verified PGs</h2>
          </div>
          <Link
            href="/pgs"
            className="text-xs sm:text-sm font-bold text-primary hover:underline flex items-center gap-1"
          >
            <span>Explore PGs &amp; Interested Seekers</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {featuredPGs.map((pg) => {
            const pgInterested = interests.filter((i) => i.pgId === pg.id);
            return (
              <Link
                key={pg.id}
                href={`/pgs/${pg.id}`}
                className="group bg-pure-white rounded-3xl border border-border-subtle overflow-hidden card-shine flex flex-col"
              >
                <div className="relative h-48 overflow-hidden bg-surface-muted">
                  <img
                    src={pg.image}
                    alt={pg.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                  <div className="absolute top-3 left-3 flex gap-1.5">
                    {pg.verified && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-[11px] font-bold text-emerald-700 shadow-xs">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Verified
                      </span>
                    )}
                    <span className="px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-xs text-white text-[11px] font-bold">
                      {pg.gender}
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
                    <div className="text-lg font-black">
                      ₹{pg.price.toLocaleString()}
                      <span className="text-xs font-normal opacity-80">/mo</span>
                    </div>
                    <div className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-black/50 backdrop-blur-xs text-xs font-bold">
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      <span>{pg.rating}</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-base text-on-surface group-hover:text-primary transition-colors line-clamp-1">
                      {pg.name}
                    </h3>
                    <p className="text-xs text-on-surface-variant flex items-center gap-1 mt-1">
                      <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span className="truncate">{pg.area}</span>
                    </p>
                  </div>

                  {/* Interested seekers preview strip */}
                  <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-surface-subtle border border-border-subtle">
                    <div className="flex items-center gap-2">
                      {pgInterested.length > 0 ? (
                        <div className="flex -space-x-2">
                          {pgInterested.slice(0, 3).map((person) => (
                            <img
                              key={person.id}
                              src={person.avatar}
                              alt={person.userName}
                              className="w-6 h-6 rounded-full object-cover ring-2 ring-pure-white"
                            />
                          ))}
                        </div>
                      ) : (
                        <UserPlus className="w-4 h-4 text-primary" />
                      )}
                      <span className="text-[11px] font-bold text-on-surface">
                        {pgInterested.length > 0
                          ? `${pgInterested.length} seeker${pgInterested.length > 1 ? "s" : ""} interested`
                          : "Be the 1st interested"}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-primary">Connect →</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. Compatible Roommates (Live Synced) */}
      <section className="bg-surface-subtle/60 border-y border-border-subtle py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-primary uppercase tracking-wider mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                Live Roommate Pool
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-on-surface">
                Compatible Roommates Nearby
              </h2>
            </div>
            <Link
              href="/roommates"
              className="text-xs sm:text-sm font-bold text-primary hover:underline flex items-center gap-1"
            >
              <span>Browse all matches</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {featuredRoommates.map((rm) => (
              <div
                key={rm.id}
                className="bg-pure-white rounded-2xl border border-border-subtle p-5 card-shine flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between"
              >
                <div className="flex items-start gap-4">
                  <img
                    src={rm.avatar}
                    alt={rm.name}
                    className="w-14 h-14 rounded-2xl object-cover border border-border-subtle shrink-0"
                  />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-base text-on-surface">{rm.name}</h3>
                      <span className="px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[11px] font-bold">
                        {rm.matchScore}% Match
                      </span>
                      {rm.isNew && (
                        <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-primary text-[10px] font-bold">
                          NEW
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-on-surface-variant font-medium mt-0.5">
                      {rm.profession} · {rm.company}
                    </p>
                    <p className="text-xs text-primary font-semibold mt-1">
                      {rm.targetArea} · ₹{(rm.budgetMin / 1000).toFixed(0)}k-{(rm.budgetMax / 1000).toFixed(0)}k/mo
                    </p>
                  </div>
                </div>

                <Link
                  href={`/messages?to=${encodeURIComponent(rm.id)}&name=${encodeURIComponent(rm.name)}&type=roommate&subtitle=${encodeURIComponent(`${rm.targetArea} · ${rm.matchScore}% Match`)}`}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-primary-fixed/60 hover:bg-primary text-primary hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all shrink-0"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Chat Now</span>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Owner CTA only shown to Guests (hidden from logged-in Seekers for strict separation) */}
      {!isAuthenticated && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
          <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-purple-950 p-6 sm:p-10 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl relative overflow-hidden">
            <div className="relative z-10 max-w-xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs font-bold text-indigo-200 mb-3">
                <TrendingUp className="w-3.5 h-3.5" />
                For PG &amp; Co-Living Owners
              </div>
              <h2 className="text-2xl sm:text-3xl font-black leading-tight text-white">
                Own a PG in Gurgaon? Fill beds 3x faster with zero commission.
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
                Publish your property in 2 minutes and receive direct user inquiries in your Owner Dashboard.
              </p>
              <div className="flex flex-wrap gap-3 mt-5">
                <Link
                  href="/auth/register?role=owner"
                  className="px-5 py-3 rounded-xl bg-white text-slate-900 font-bold text-xs sm:text-sm hover:bg-indigo-100 transition-colors inline-flex items-center gap-2"
                >
                  <span>Register as PG Owner</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/auth/login?role=owner"
                  className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm transition-colors"
                >
                  Owner Sign In
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 w-full md:w-auto relative z-10">
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 mb-2" />
                <div className="text-lg font-black text-white">Instant</div>
                <div className="text-[11px] text-slate-300">Live PG Sync</div>
              </div>
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15">
                <ShieldCheck className="w-5 h-5 text-indigo-300 mb-2" />
                <div className="text-lg font-black text-white">Verified</div>
                <div className="text-[11px] text-slate-300">Inquiry Management</div>
              </div>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
