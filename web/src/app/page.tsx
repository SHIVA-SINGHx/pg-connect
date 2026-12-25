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
  ArrowRight,
  MessageSquare,
  ChevronRight,
  PlusCircle,
  Inbox,
  Home,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  api,
  type PGListingRead,
  type MatchResult,
  type OwnerInquiryRead,
} from "@/lib/api";
import { subscribeRealtime } from "@/lib/realtime-store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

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
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [ownerListings, setOwnerListings] = useState<PGListingRead[]>([]);
  const [inquiries, setInquiries] = useState<OwnerInquiryRead[]>([]);

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        const res = await api.pgs.search({ page_size: 6 });
        if (active) setFeaturedPGs(res.items || []);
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
    { name: "Golf Course Rd", tag: "Premium", href: "/pgs?area=Golf%20Course" },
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

  // OWNER HOME VIEW
  if (isOwner) {
    const newInquiriesCount = inquiries.filter((i) => i.status === "PENDING").length;
    return (
      <main className="w-full flex flex-col">
        <section className="border-b border-border-subtle bg-surface-subtle/50">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="max-w-xl">
              <Badge variant="default" className="mb-3">Owner Workspace</Badge>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight leading-tight">
                Welcome back, {user?.name}
              </h1>
              <p className="text-sm sm:text-base text-on-surface-variant mt-2">
                Manage your Gurgaon PG listings, availability, and tenant inquiries in one place.
              </p>
              <div className="flex flex-wrap gap-3 mt-6">
                <Link href="/list-your-pg">
                  <Button size="lg" className="rounded-full">
                    <PlusCircle className="w-4 h-4" />
                    <span>List New PG</span>
                  </Button>
                </Link>
                <Link href="/owner/dashboard">
                  <Button variant="outline" size="lg" className="rounded-full">
                    <Inbox className="w-4 h-4" />
                    <span>View Inquiries ({newInquiriesCount} Pending)</span>
                  </Button>
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 w-full md:w-auto md:min-w-[300px]">
              <Card className="p-5">
                <Building2 className="w-5 h-5 text-primary mb-2" />
                <div className="text-2xl font-bold text-on-surface">{ownerListings.length}</div>
                <div className="text-xs text-on-surface-variant">Active Listings</div>
              </Card>
              <Card className="p-5">
                <Inbox className="w-5 h-5 text-secondary mb-2" />
                <div className="text-2xl font-bold text-on-surface">{inquiries.length}</div>
                <div className="text-xs text-on-surface-variant">Total Inquiries</div>
              </Card>
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-bold text-on-surface">Recent Inquiries</h2>
            <Link href="/owner/dashboard" className="text-sm font-semibold text-primary hover:underline flex items-center gap-1">
              <span>See all</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {inquiries.length === 0 ? (
            <Card className="p-10 text-center">
              <Inbox className="w-9 h-9 text-outline mx-auto mb-2" />
              <p className="text-sm font-semibold text-on-surface">No inquiries yet</p>
              <p className="text-xs text-on-surface-variant mt-1">
                New tenant visit requests and inquiries will appear here.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {inquiries.slice(0, 3).map((inq) => (
                <Card key={inq.id} className="p-5 flex flex-col justify-between gap-3 card-shine">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="font-bold text-sm text-on-surface">{inq.seeker_name}</span>
                      <Badge variant="default">{inq.status.replace("_", " ")}</Badge>
                    </div>
                    <div className="text-xs font-medium text-primary mb-1">{inq.pg_name}</div>
                    <p className="text-xs text-on-surface-variant line-clamp-2">{inq.message}</p>
                  </div>
                  <Link href="/owner/dashboard" className="text-xs font-semibold text-primary hover:underline pt-2 border-t border-border-subtle">
                    Manage inquiry →
                  </Link>
                </Card>
              ))}
            </div>
          )}
        </section>
      </main>
    );
  }

  // GUEST OR SEEKER HOME VIEW (Airbnb / Goibibo Inspired)
  return (
    <main className="w-full flex flex-col">
      {/* Clean Hero + Floating Pill Search Bar */}
      <section className="border-b border-border-subtle bg-pure-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-12 text-center flex flex-col items-center gap-5">
          <h1 className="text-3xl sm:text-5xl font-extrabold text-on-surface tracking-tight leading-tight">
            Find your next stay in Gurgaon
          </h1>
          <p className="max-w-xl text-sm sm:text-base text-on-surface-variant">
            Verified PGs with zero brokerage. See who else is interested, match with roommates, and book a visit directly with owners.
          </p>

          {/* Airbnb-style Segmented Tabs */}
          <div className="inline-flex items-center gap-6 border-b border-border-subtle mt-1">
            <button
              type="button"
              onClick={() => setActiveTab("pg")}
              className={`pb-2.5 text-sm font-semibold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
                activeTab === "pg"
                  ? "border-primary text-on-surface"
                  : "border-transparent text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <Home className="w-4 h-4" />
              <span>PGs &amp; Stays</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("roommate")}
              className={`pb-2.5 text-sm font-semibold flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
                activeTab === "roommate"
                  ? "border-primary text-on-surface"
                  : "border-transparent text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Roommates</span>
            </button>
          </div>

          {/* Airbnb-style Pill Search Bar */}
          <form
            onSubmit={handleSearch}
            className="w-full max-w-3xl bg-pure-white border border-border-subtle rounded-2xl sm:rounded-full shadow-md p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
          >
            <div className="flex-1 flex items-center gap-2.5 px-4 py-2">
              <Search className="w-4 h-4 text-on-surface-variant shrink-0" />
              <input
                type="text"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                placeholder={
                  activeTab === "pg"
                    ? "Search locality (e.g. Cyber City, Sector 22)"
                    : "Search area, company, or college"
                }
                className="w-full bg-transparent text-sm text-on-surface placeholder:text-outline focus:outline-none"
              />
            </div>

            <div className="hidden sm:block h-7 w-px bg-border-subtle" />

            <div className="px-4 py-2 sm:w-44">
              {activeTab === "pg" ? (
                <select
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full bg-transparent text-sm font-medium text-on-surface focus:outline-none cursor-pointer"
                >
                  <option value="10000">Under ₹10,000</option>
                  <option value="15000">Under ₹15,000</option>
                  <option value="20000">Under ₹20,000</option>
                  <option value="30000">Any budget</option>
                </select>
              ) : (
                <select
                  value={diet}
                  onChange={(e) => setDiet(e.target.value)}
                  className="w-full bg-transparent text-sm font-medium text-on-surface focus:outline-none cursor-pointer"
                >
                  <option value="All">Any diet</option>
                  <option value="Vegetarian">Vegetarian</option>
                  <option value="Non-Vegetarian">Non-Vegetarian</option>
                </select>
              )}
            </div>

            <Button type="submit" size="lg" className="rounded-xl sm:rounded-full px-7 shrink-0">
              Search
            </Button>
          </form>

          {/* Compact Role CTAs for Guests */}
          {!isAuthenticated && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-xs">
              <Link href="/auth/register?role=seeker">
                <Button variant="secondary" size="sm" className="rounded-full">
                  Join as Seeker
                </Button>
              </Link>
              <Link href="/auth/register?role=owner">
                <Button variant="outline" size="sm" className="rounded-full">
                  List your PG
                </Button>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Locality Strip (Goibibo / Airbnb category bar) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-4 w-full">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg sm:text-xl font-bold text-on-surface">Popular localities</h2>
          <Link href="/pgs" className="text-xs sm:text-sm font-semibold text-primary hover:underline flex items-center gap-1">
            <span>View all</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {popularAreas.map((area) => (
            <Link
              key={area.name}
              href={area.href}
              className="group p-4 rounded-xl bg-pure-white border border-border-subtle hover:border-primary/50 transition-colors flex items-center justify-between gap-2"
            >
              <div>
                <div className="font-semibold text-sm text-on-surface group-hover:text-primary transition-colors">
                  {area.name}
                </div>
                <div className="text-xs text-on-surface-variant">{area.tag}</div>
              </div>
              <MapPin className="w-4 h-4 text-outline group-hover:text-primary shrink-0" />
            </Link>
          ))}
        </div>
      </section>

      {/* Featured PGs Grid (Airbnb card style) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-on-surface">Verified PGs in Gurgaon</h2>
            <p className="text-xs text-on-surface-variant mt-0.5">Direct from owners, zero brokerage</p>
          </div>
          <Link href="/pgs" className="text-xs sm:text-sm font-semibold text-primary hover:underline flex items-center gap-1">
            <span>Explore all</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {featuredPGs.length === 0 ? (
          <Card className="p-10 text-center">
            <Building2 className="w-9 h-9 text-outline mx-auto mb-2.5" />
            <h3 className="text-base font-bold text-on-surface">No PGs listed yet</h3>
            <p className="text-xs text-on-surface-variant mt-1 max-w-sm mx-auto">
              Are you a PG owner in Gurgaon? List your property to get discovered directly by seekers.
            </p>
            {!isAuthenticated && (
              <Link href="/auth/register?role=owner" className="inline-block mt-4">
                <Button size="sm">List your PG</Button>
              </Link>
            )}
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredPGs.map((pg) => (
              <Link
                key={pg.id}
                href={`/pgs/${pg.id}`}
                className="group flex flex-col gap-2.5"
              >
                <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-surface-muted border border-border-subtle">
                  <img
                    src={(pg.media && pg.media[0]?.storage_path) || FALLBACK_IMAGE}
                    alt={pg.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                  />
                  {pg.is_verified && (
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-[11px] font-semibold text-zinc-900 shadow-xs">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Verified
                    </span>
                  )}
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/65 text-white text-[11px] font-semibold">
                    {pg.gender_preference === "MALE" ? "Boys" : pg.gender_preference === "FEMALE" ? "Girls" : "Unisex"}
                  </span>
                </div>

                <div className="px-0.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-[15px] text-on-surface group-hover:text-primary transition-colors line-clamp-1">
                      {pg.name}
                    </h3>
                    <span className="text-xs font-medium text-on-surface-variant shrink-0">
                      {pg.interested_count ?? 0} interested
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-0.5 line-clamp-1">{pg.area}</p>
                  <p className="mt-1 text-sm text-on-surface">
                    <span className="font-bold">₹{pg.price_from.toLocaleString()}</span>
                    <span className="text-on-surface-variant font-normal"> / month</span>
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Roommate Matches (Seeker only) */}
      {isSeeker && (
        <section className="border-t border-border-subtle bg-surface-subtle/50 py-10 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-on-surface">Compatible Roommates</h2>
                <p className="text-xs text-on-surface-variant mt-0.5">Matched by locality, budget, and habits</p>
              </div>
              <Link href="/roommates" className="text-xs sm:text-sm font-semibold text-primary hover:underline flex items-center gap-1">
                <span>See all</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {matches.length === 0 ? (
              <Card className="p-8 text-center">
                <Users className="w-8 h-8 text-outline mx-auto mb-2" />
                <p className="text-sm font-semibold text-on-surface">No roommate matches yet</p>
                <p className="text-xs text-on-surface-variant mt-1">
                  Update your preferences in Profile to improve matching.
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {matches.map((m) => {
                  const candidate = m.candidate;
                  const u = candidate.user;
                  if (!u) return null;
                  return (
                    <Card key={candidate.id} className="p-5 flex items-center justify-between gap-4 card-shine">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center font-bold text-base shrink-0">
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-sm text-on-surface truncate">{u.name}</h3>
                            <Badge variant="success">{m.score}% match</Badge>
                          </div>
                          <p className="text-xs text-on-surface-variant truncate mt-0.5">
                            {(candidate.preferred_areas || ["Gurgaon"]).join(", ")} · ₹{(candidate.budget_min || 8000).toLocaleString()}–₹{(candidate.budget_max || 18000).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <Button size="sm" variant="secondary" onClick={() => handleStartRoommateChat(u.id)}>
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Chat</span>
                      </Button>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
