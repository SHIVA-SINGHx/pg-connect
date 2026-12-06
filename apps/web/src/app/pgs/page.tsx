"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  MapPin,
  Search,
  Star,
  Map as MapIcon,
  LayoutGrid,
  Heart,
  Users,
  UserPlus,
  MessageSquare,
  Check,
  Flame,
  Sparkles,
  X,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  getCustomPGs,
  getPGInterests,
  togglePGInterest,
  getConnectionMap,
  sendSeekerConnection,
  subscribeRealtime,
  type PGInterestedSeeker,
  type ConnectionState,
} from "@/lib/realtime-store";

interface PGItem {
  id: string;
  name: string;
  area: string;
  price: number;
  gender: "Unisex" | "Male" | "Female";
  sharing: string[];
  rating: number;
  reviewsCount: number;
  verified: boolean;
  amenities: string[];
  image: string;
  distanceToMetro: string;
}

const ALL_PGS: PGItem[] = [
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
    id: "pg-sector-22-1",
    name: "Urban Nest Luxury Men's PG",
    area: "Sector 22 (Near Maruti Gate 2)",
    price: 8500,
    gender: "Male",
    sharing: ["Twin", "Triple"],
    rating: 4.6,
    reviewsCount: 22,
    verified: true,
    amenities: ["WiFi", "Power Backup", "Food Included", "Attached Washroom"],
    image: "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=800&q=80",
    distanceToMetro: "1.2 km from IndusInd Metro",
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
  {
    id: "pg-dlf-phase-3-1",
    name: "Housr Coliving DLF Phase 3",
    area: "DLF Phase 3, Pink Town House",
    price: 16000,
    gender: "Unisex",
    sharing: ["Single", "Twin Studio"],
    rating: 4.9,
    reviewsCount: 61,
    verified: true,
    amenities: ["WiFi", "Housekeeping", "AC", "Power Backup", "Gaming Zone"],
    image: "https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=800&q=80",
    distanceToMetro: "200m from Phase 3 Rapid Metro",
  },
  {
    id: "pg-sector-22-2",
    name: "Shree Krishna Boys Residency",
    area: "Sector 22B",
    price: 7500,
    gender: "Male",
    sharing: ["Twin", "Triple", "Four Sharing"],
    rating: 4.4,
    reviewsCount: 19,
    verified: true,
    amenities: ["WiFi", "North/South Indian Meals", "RO Water"],
    image: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80",
    distanceToMetro: "Near Palam Vihar Rd",
  },
  {
    id: "pg-golf-course-1",
    name: "Olive Suites Golf Course Road",
    area: "Sector 42-43 Metro",
    price: 17500,
    gender: "Unisex",
    sharing: ["Single Private Room"],
    rating: 4.7,
    reviewsCount: 33,
    verified: true,
    amenities: ["WiFi", "AC", "Kitchenette", "Power Backup", "Balcony"],
    image: "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80",
    distanceToMetro: "100m from Sector 42-43 Metro",
  },
];

export default function PGsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isOwner } = useAuth();

  const [pgsList, setPgsList] = useState<PGItem[]>(ALL_PGS);
  const [selectedArea, setSelectedArea] = useState<string>("All");
  const [selectedGender, setSelectedGender] = useState<string>("All");
  const [maxBudget, setMaxBudget] = useState<number>(20000);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [viewMode, setViewMode] = useState<"grid" | "map">("grid");
  const [savedIds, setSavedIds] = useState<string[]>([]);

  // Interested seekers & connections state
  const [interests, setInterests] = useState<PGInterestedSeeker[]>([]);
  const [connections, setConnections] = useState<Record<string, ConnectionState>>({});
  const [selectedPgFilter, setSelectedPgFilter] = useState<string>("All");
  const [activeInterestModalPg, setActiveInterestModalPg] = useState<PGItem | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  useEffect(() => {
    try {
      const ids = JSON.parse(localStorage.getItem("pgconnect_saved_pgs_ids") || "[]");
      setSavedIds(ids);
    } catch {
      setSavedIds([]);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const syncAll = async () => {
      const customPGs: PGItem[] = getCustomPGs()
        .filter((p) => p.status !== "FULL")
        .map((p) => ({
          id: p.id,
          name: p.name,
          area: p.area,
          price: p.price,
          gender: p.gender,
          sharing: p.sharing,
          rating: p.rating,
          reviewsCount: p.reviewsCount,
          verified: p.verified,
          amenities: p.amenities,
          image: p.image,
          distanceToMetro: p.distanceToMetro,
        }));

      if (isMounted) {
        setInterests(getPGInterests());
        setConnections(getConnectionMap());
      }

      try {
        const res = await api.pgs.search({
          area: selectedArea !== "All" ? selectedArea : undefined,
          max_price: maxBudget,
          page_size: 50,
        });
        if (isMounted && res && res.items && res.items.length > 0) {
          const mapped: PGItem[] = res.items.map((p, idx) => ({
            id: p.id,
            name: p.name,
            area: p.area,
            price: p.price_from,
            gender: (p.gender_preference === "MALE"
              ? "Male"
              : p.gender_preference === "FEMALE"
              ? "Female"
              : "Unisex") as "Male" | "Female" | "Unisex",
            sharing:
              p.room_types && p.room_types.length > 0
                ? p.room_types.map((rt) => rt.sharing_type.replace("_", " "))
                : ["Single", "Twin"],
            rating: 4.8,
            reviewsCount: 20 + idx * 3,
            verified: p.is_verified,
            amenities: ["WiFi", "Power Backup", "Food Included", "AC"],
            image:
              (p.media && p.media.length > 0 && p.media[0].storage_path) ||
              ALL_PGS[idx % ALL_PGS.length].image,
            distanceToMetro: "Near Rapid Metro Gurgaon",
          }));
          setPgsList([...customPGs, ...mapped]);
          return;
        }
      } catch {
        // Fallback to demo + custom PGs
      }

      if (isMounted) {
        setPgsList([...customPGs, ...ALL_PGS]);
      }
    };

    syncAll();
    const unsub = subscribeRealtime((type) => {
      if (
        type === "pgs_updated" ||
        type === "pg_interests_updated" ||
        type === "connections_updated"
      ) {
        syncAll();
      }
    });

    return () => {
      isMounted = false;
      unsub();
    };
  }, [selectedArea, maxBudget]);

  const toggleSavePG = (pg: PGItem, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const isSaved = savedIds.includes(pg.id);
    const nextSavedIds = isSaved ? savedIds.filter((id) => id !== pg.id) : [...savedIds, pg.id];
    setSavedIds(nextSavedIds);

    if (!pg.id.startsWith("pg-")) {
      api.pgs.save(pg.id).catch(() => {});
    }

    try {
      localStorage.setItem("pgconnect_saved_pgs_ids", JSON.stringify(nextSavedIds));
      const fullData = JSON.parse(localStorage.getItem("pgconnect_saved_pgs_full") || "{}");
      if (!isSaved) {
        fullData[pg.id] = pg;
      } else {
        delete fullData[pg.id];
      }
      localStorage.setItem("pgconnect_saved_pgs_full", JSON.stringify(fullData));
    } catch {
      // ignore storage errors
    }
  };

  const handleToggleInterest = (pg: PGItem, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated || !user) {
      router.push("/auth/login?role=seeker&redirect=/pgs");
      return;
    }
    if (isOwner) {
      showToast("Switch to a Seeker account to mark PG interest.");
      return;
    }
    const added = togglePGInterest(pg.id, pg.name, {
      userId: user.id,
      userName: user.name,
      profession: "PG Seeker",
      company: user.targetArea || "Gurgaon NCR",
      budget: pg.price,
      moveInDate: "Immediate",
      diet: "Flexible",
      vibe: "Verified Seeker",
      note: `Interested in ${pg.name} — ping me to share or visit together!`,
    });
    setInterests(getPGInterests());
    showToast(
      added
        ? `Marked interested in ${pg.name}! Other seekers can now connect with you.`
        : `Removed interest from ${pg.name}.`
    );
  };

  const handleConnect = (seeker: PGInterestedSeeker) => {
    if (!isAuthenticated || !user) {
      router.push("/auth/login?role=seeker&redirect=/pgs");
      return;
    }
    sendSeekerConnection(seeker.userId, seeker.userName, seeker.pgName);
    setConnections(getConnectionMap());
    showToast(`Connection request sent to ${seeker.userName}! You can now chat.`);
  };

  const filteredPGs = pgsList.filter((pg) => {
    if (selectedArea !== "All" && !pg.area.toLowerCase().includes(selectedArea.toLowerCase())) {
      return false;
    }
    if (selectedGender !== "All" && pg.gender !== selectedGender) {
      return false;
    }
    if (pg.price > maxBudget) {
      return false;
    }
    if (
      searchQuery &&
      !pg.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !pg.area.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const visibleInterests = interests.filter((item) => {
    if (selectedPgFilter !== "All" && item.pgId !== selectedPgFilter) return false;
    if (user && item.userId === user.id) return true;
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full animate-fade-in">
      {/* Live Toast */}
      {toastMsg && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 max-w-sm bg-pure-white border border-primary/40 shadow-2xl rounded-2xl px-4 py-3 text-xs font-bold text-on-surface flex items-center gap-2 animate-fade-in">
          <Sparkles className="w-4 h-4 text-primary shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Auth / Role Awareness Banner */}
      {!isAuthenticated ? (
        <div className="mb-6 p-4 rounded-2xl glass-panel border border-secondary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-secondary-fixed text-secondary flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs sm:text-sm font-black text-on-surface">
                Want to connect with seekers interested in these PGs?
              </div>
              <p className="text-[11px] text-on-surface-variant">
                Sign in as a Seeker to mark PGs you like, send connection requests &amp; start live conversations.
              </p>
            </div>
          </div>
          <Link
            href="/auth/login?role=seeker&redirect=/pgs"
            className="px-4 py-2 rounded-xl bg-secondary text-white text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0"
          >
            <span>Seeker Sign In</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : isOwner ? (
        <div className="mb-6 p-4 rounded-2xl glass-panel border border-primary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs sm:text-sm font-semibold text-on-surface">
            Viewing live marketplace as <strong className="text-primary">PG Owner</strong>. Manage your properties and incoming user inquiries in your Owner Dashboard.
          </div>
          <Link
            href="/owner/dashboard"
            className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold shrink-0 self-start sm:self-auto"
          >
            Go to Owner Dashboard →
          </Link>
        </div>
      ) : null}

      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs text-on-surface-variant mb-1">
            <Link href="/" className="hover:text-primary">Home</Link>
            <span>/</span>
            <span className="text-on-surface font-semibold">Gurgaon PGs</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-on-surface">
            Explore Verified PGs in Gurgaon
          </h1>
          <p className="text-xs text-on-surface-variant mt-1">
            Showing {filteredPGs.length} zero-brokerage spaces · See who else is interested &amp; connect live
          </p>
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-2 self-start md:self-auto bg-surface-subtle p-1 rounded-xl border border-border-subtle">
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === "grid"
                ? "bg-pure-white text-primary shadow-xs"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Grid View</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("map")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === "map"
                ? "bg-pure-white text-primary shadow-xs"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>Map View</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-pure-white p-4 rounded-2xl border border-border-subtle shadow-xs mb-8 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-outline" />
          <input
            type="text"
            placeholder="Search by PG name, landmark, or tech park..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-medium text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedArea}
            onChange={(e) => setSelectedArea(e.target.value)}
            className="px-3 py-2 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-semibold text-on-surface focus:outline-none cursor-pointer"
          >
            <option value="All">All Localities</option>
            <option value="Sector 22">Sector 22</option>
            <option value="Cyber City">Cyber City</option>
            <option value="Udyog Vihar">Udyog Vihar</option>
            <option value="DLF Phase 3">DLF Phase 3</option>
            <option value="Golf Course">Golf Course Rd</option>
          </select>

          <select
            value={selectedGender}
            onChange={(e) => setSelectedGender(e.target.value)}
            className="px-3 py-2 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-semibold text-on-surface focus:outline-none cursor-pointer"
          >
            <option value="All">All Genders</option>
            <option value="Unisex">Unisex / Co-ed</option>
            <option value="Male">Boys Only</option>
            <option value="Female">Girls Only</option>
          </select>

          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-surface-subtle border border-border-subtle">
            <span className="text-xs font-semibold text-on-surface-variant">Max:</span>
            <input
              type="range"
              min="6000"
              max="20000"
              step="1000"
              value={maxBudget}
              onChange={(e) => setMaxBudget(Number(e.target.value))}
              className="w-24 accent-primary cursor-pointer"
            />
            <span className="text-xs font-bold text-primary">₹{maxBudget.toLocaleString()}</span>
          </div>

          {(selectedArea !== "All" || selectedGender !== "All" || maxBudget < 20000 || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setSelectedArea("All");
                setSelectedGender("All");
                setMaxBudget(20000);
                setSearchQuery("");
              }}
              className="text-xs text-accent-rose font-bold px-2 py-1 hover:underline cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Main Content: Grid vs Map */}
      {viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPGs.map((pg) => {
            const pgInterested = interests.filter((i) => i.pgId === pg.id);
            const amIInterested = !!(user && pgInterested.some((i) => i.userId === user.id));

            return (
              <div
                key={pg.id}
                className="bg-pure-white rounded-3xl border border-border-subtle shadow-xs card-shine overflow-hidden flex flex-col group"
              >
                <div className="relative h-48 w-full overflow-hidden bg-surface-muted">
                  <img
                    src={pg.image}
                    alt={pg.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <div className="absolute top-3 left-3 flex gap-2">
                    {pg.verified && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500 text-white text-[10px] font-bold shadow-xs">
                        <ShieldCheck className="w-3 h-3" />
                        VERIFIED
                      </span>
                    )}
                    <span className="px-2.5 py-1 rounded-full bg-white/95 text-slate-900 text-[10px] font-bold shadow-xs">
                      {pg.gender}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => toggleSavePG(pg, e)}
                    title={savedIds.includes(pg.id) ? "Remove from saved" : "Save property"}
                    className={`absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center shadow-xs transition-colors hover:bg-white cursor-pointer ${
                      savedIds.includes(pg.id) ? "text-rose-500" : "text-slate-600 hover:text-rose-500"
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${savedIds.includes(pg.id) ? "fill-rose-500 text-rose-500" : ""}`} />
                  </button>
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setActiveInterestModalPg(pg)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-sm text-white text-[11px] font-bold hover:bg-primary transition-colors cursor-pointer"
                    >
                      <Flame className="w-3.5 h-3.5 text-amber-400" />
                      <span>{pgInterested.length} Interested</span>
                    </button>
                    <div className="px-2 py-0.5 rounded-md bg-white/95 text-xs font-bold text-slate-900 shadow-xs flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                      <span>{pg.rating}</span>
                      <span className="text-[10px] text-slate-500">({pg.reviewsCount})</span>
                    </div>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <h3 className="font-bold text-base text-on-surface group-hover:text-primary transition-colors line-clamp-1">
                      {pg.name}
                    </h3>
                    <div className="flex items-center gap-1 text-xs text-on-surface-variant mt-1 mb-2">
                      <MapPin className="w-3.5 h-3.5 text-outline shrink-0" />
                      <span className="truncate">{pg.area}</span>
                    </div>
                    <p className="text-[11px] text-secondary font-semibold mb-3">
                      🚇 {pg.distanceToMetro}
                    </p>

                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {pg.amenities.slice(0, 4).map((a) => (
                        <span
                          key={a}
                          className="px-2 py-0.5 rounded-md bg-surface-subtle text-[11px] text-on-surface-variant font-medium border border-border-subtle"
                        >
                          {a}
                        </span>
                      ))}
                    </div>

                    {/* Interested Seekers Strip inside Card */}
                    {!isOwner && (
                      <div className="p-2.5 rounded-xl bg-surface-subtle border border-border-subtle flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveInterestModalPg(pg)}
                          className="flex items-center gap-2 text-left min-w-0 cursor-pointer group/int"
                        >
                          {pgInterested.length > 0 ? (
                            <div className="flex -space-x-2 shrink-0">
                              {pgInterested.slice(0, 3).map((s) => (
                                <img
                                  key={s.id}
                                  src={s.avatar}
                                  alt={s.userName}
                                  className="w-6 h-6 rounded-full object-cover ring-2 ring-pure-white"
                                />
                              ))}
                            </div>
                          ) : (
                            <Users className="w-4 h-4 text-primary shrink-0" />
                          )}
                          <span className="text-[11px] font-bold text-on-surface group-hover/int:text-primary truncate">
                            {pgInterested.length > 0
                              ? `${pgInterested.length} seeking · Connect`
                              : "See interested"}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => handleToggleInterest(pg, e)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold shrink-0 transition-all cursor-pointer ${
                            amIInterested
                              ? "bg-secondary text-white"
                              : "bg-primary-fixed text-primary hover:bg-primary hover:text-white"
                          }`}
                        >
                          {amIInterested ? "✓ Interested" : "+ I'm Interested"}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-border-subtle flex items-center justify-between">
                    <div>
                      <span className="text-xl font-black text-primary">₹{pg.price.toLocaleString()}</span>
                      <span className="text-xs text-on-surface-variant">/mo</span>
                      <p className="text-[10px] text-on-surface-variant">{pg.sharing.join(" · ")}</p>
                    </div>
                    <Link
                      href={`/pgs/${pg.id}`}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold shadow-2xs hover:shadow-md transition-all"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}

          {filteredPGs.length === 0 && (
            <div className="col-span-full py-16 text-center bg-pure-white rounded-2xl border border-border-subtle">
              <Building2 className="w-12 h-12 text-outline mx-auto mb-3" />
              <h3 className="text-base font-bold text-on-surface">No PGs found matching your filters</h3>
              <p className="text-xs text-on-surface-variant mt-1">
                Try expanding your max budget or resetting locality filters
              </p>
            </div>
          )}
        </div>
      ) : (
        /* Map View */
        <div className="bg-pure-white rounded-2xl border border-border-subtle p-4 shadow-xs">
          <div className="relative w-full h-[520px] rounded-xl overflow-hidden bg-surface-muted flex flex-col items-center justify-center border border-border-subtle">
            <div className="absolute inset-0 hero-pattern opacity-60" />
            <div className="relative z-10 flex flex-col items-center text-center p-6 max-w-md bg-pure-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-border-subtle">
              <div className="w-12 h-12 rounded-2xl bg-primary-fixed flex items-center justify-center text-primary mb-3">
                <MapPin className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black text-on-surface">Interactive Gurgaon Map</h3>
              <p className="text-xs text-on-surface-variant mt-1 mb-4 leading-relaxed">
                Pinpointing {filteredPGs.length} verified listings across Sector 22, Cyber City, Udyog Vihar, and DLF Phase 3.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {filteredPGs.slice(0, 4).map((p) => (
                  <Link
                    key={p.id}
                    href={`/pgs/${p.id}`}
                    className="px-2.5 py-1 rounded-full bg-surface-container text-primary text-[11px] font-bold hover:bg-primary hover:text-white transition-colors"
                  >
                    📍 {p.area.split(",")[0]}: ₹{p.price.toLocaleString()}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DEDICATED SECTION: Who's Interested in These PGs (Connect & Start Conversation) */}
      {!isOwner && (
        <section className="mt-14 pt-10 border-t border-border-subtle">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[11px] font-bold mb-2">
                <Users className="w-3.5 h-3.5" />
                PG Community · Find Future Roommates Before Booking
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-on-surface">
                Who&apos;s Interested in Gurgaon PGs?
              </h2>
              <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
                See real seekers eyeing the same PGs right now. Send a connection request and start a conversation!
              </p>
            </div>

            <select
              value={selectedPgFilter}
              onChange={(e) => setSelectedPgFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-pure-white border border-border-subtle text-xs font-bold text-on-surface focus:outline-none focus:border-primary cursor-pointer self-start md:self-auto"
            >
              <option value="All">All PGs ({interests.length} interested)</option>
              {pgsList.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({interests.filter((i) => i.pgId === p.id).length})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleInterests.map((seeker) => {
              const isMe = user?.id === seeker.userId;
              const connState = connections[seeker.userId];
              return (
                <div
                  key={seeker.id}
                  className="bg-pure-white rounded-3xl border border-border-subtle p-5 card-shine flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start gap-3.5">
                      <img
                        src={seeker.avatar}
                        alt={seeker.userName}
                        className="w-12 h-12 rounded-2xl object-cover border border-border-subtle shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-sm text-on-surface truncate">
                            {seeker.userName} {isMe && "(You)"}
                          </h3>
                          <span className="px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[10px] font-bold">
                            {seeker.moveInDate}
                          </span>
                        </div>
                        <p className="text-xs text-on-surface-variant truncate mt-0.5">
                          {seeker.profession} · {seeker.company}
                        </p>
                        <Link
                          href={`/pgs/${seeker.pgId}`}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline mt-1"
                        >
                          <Building2 className="w-3 h-3 shrink-0" />
                          <span className="truncate">{seeker.pgName}</span>
                        </Link>
                      </div>
                    </div>

                    <p className="mt-3 text-xs text-on-surface-variant bg-surface-subtle p-3 rounded-xl border border-border-subtle leading-relaxed">
                      &ldquo;{seeker.note}&rdquo;
                    </p>

                    <div className="flex flex-wrap gap-1.5 mt-3">
                      <span className="px-2 py-0.5 rounded-full bg-surface-subtle text-[10px] font-bold text-on-surface-variant border border-border-subtle">
                        ₹{seeker.budget.toLocaleString()}/mo
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-surface-subtle text-[10px] font-bold text-on-surface-variant border border-border-subtle">
                        {seeker.diet}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-primary text-[10px] font-bold">
                        {seeker.vibe}
                      </span>
                    </div>
                  </div>

                  {!isMe && (
                    <div className="grid grid-cols-2 gap-2 pt-3 border-t border-border-subtle">
                      <button
                        type="button"
                        onClick={() => handleConnect(seeker)}
                        disabled={Boolean(connState)}
                        className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          connState
                            ? "bg-secondary-fixed text-on-secondary-fixed cursor-default"
                            : "bg-primary-fixed hover:bg-primary text-primary hover:text-white"
                        }`}
                      >
                        {connState ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Request Sent</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Connect</span>
                          </>
                        )}
                      </button>

                      <Link
                        href={`/messages?to=${encodeURIComponent(seeker.userId)}&name=${encodeURIComponent(seeker.userName)}&type=roommate&subtitle=${encodeURIComponent(`Interested in ${seeker.pgName}`)}`}
                        className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:shadow-md transition-all"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Chat</span>
                      </Link>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Modal: Who's Interested in Specific PG */}
      {activeInterestModalPg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/60 backdrop-blur-sm animate-fade-in"
          onClick={() => setActiveInterestModalPg(null)}
        >
          <div
            className="bg-pure-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-border-subtle max-h-[85vh] flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-border-subtle">
              <div>
                <div className="inline-flex items-center gap-1 text-[11px] font-bold text-primary uppercase">
                  <Flame className="w-3.5 h-3.5 text-amber-500" />
                  Interested Seekers
                </div>
                <h3 className="text-lg font-black text-on-surface mt-0.5">
                  {activeInterestModalPg.name}
                </h3>
                <p className="text-xs text-on-surface-variant">
                  Connect with people looking at this exact PG &amp; start a chat
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveInterestModalPg(null)}
                className="p-1.5 rounded-xl hover:bg-surface-subtle text-on-surface-variant cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 space-y-3 pr-1">
              {interests.filter((i) => i.pgId === activeInterestModalPg.id).length === 0 ? (
                <div className="py-10 text-center">
                  <Users className="w-10 h-10 text-outline mx-auto mb-2" />
                  <p className="text-sm font-bold text-on-surface">No seekers marked interested yet</p>
                  <p className="text-xs text-on-surface-variant mt-1">
                    Be the first to mark yourself interested so future flatmates can connect with you!
                  </p>
                </div>
              ) : (
                interests
                  .filter((i) => i.pgId === activeInterestModalPg.id)
                  .map((seeker) => {
                    const isMe = user?.id === seeker.userId;
                    const connState = connections[seeker.userId];
                    return (
                      <div
                        key={seeker.id}
                        className="p-4 rounded-2xl bg-surface-subtle border border-border-subtle flex flex-col gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={seeker.avatar}
                            alt={seeker.userName}
                            className="w-11 h-11 rounded-xl object-cover shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-sm text-on-surface">
                              {seeker.userName} {isMe && "(You)"}
                            </div>
                            <div className="text-[11px] text-on-surface-variant">
                              {seeker.profession} · {seeker.company} · {seeker.moveInDate}
                            </div>
                          </div>
                        </div>
                        <p className="text-xs text-on-surface-variant italic">&ldquo;{seeker.note}&rdquo;</p>
                        {!isMe && (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => handleConnect(seeker)}
                              disabled={Boolean(connState)}
                              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                                connState
                                  ? "bg-secondary-fixed text-on-secondary-fixed"
                                  : "bg-pure-white border border-border-subtle hover:border-primary text-on-surface"
                              }`}
                            >
                              {connState ? <Check className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                              <span>{connState ? "Connected / Sent" : "Send Connection"}</span>
                            </button>
                            <Link
                              href={`/messages?to=${encodeURIComponent(seeker.userId)}&name=${encodeURIComponent(seeker.userName)}&type=roommate&subtitle=${encodeURIComponent(`Interested in ${activeInterestModalPg.name}`)}`}
                              onClick={() => setActiveInterestModalPg(null)}
                              className="py-2 px-3 rounded-xl bg-primary text-white text-xs font-bold flex items-center justify-center gap-1.5"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>Start Chat</span>
                            </Link>
                          </div>
                        )}
                      </div>
                    );
                  })
              )}
            </div>

            {!isOwner && (
              <div className="pt-3 border-t border-border-subtle flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={(e) => handleToggleInterest(activeInterestModalPg, e)}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold cursor-pointer"
                >
                  {user &&
                  interests.some(
                    (i) => i.pgId === activeInterestModalPg.id && i.userId === user.id
                  )
                    ? "Remove My Interest"
                    : "+ Mark Myself Interested"}
                </button>
                <Link
                  href={`/pgs/${activeInterestModalPg.id}`}
                  className="py-2.5 px-4 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-bold text-on-surface"
                >
                  Full PG Page
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
