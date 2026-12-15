"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  MapPin,
  Search,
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
import {
  api,
  type PGListingRead,
  type PublicPGInterestRead,
  type ConnectionRead,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { emitRealtimeSync, subscribeRealtime } from "@/lib/realtime-store";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80";

export default function PGsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isOwner } = useAuth();

  const [pgsList, setPgsList] = useState<PGListingRead[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedArea, setSelectedArea] = useState<string>("All");
  const [selectedGender, setSelectedGender] = useState<string>("All");
  const [maxBudget, setMaxBudget] = useState<number>(30000);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [viewMode, setViewMode] = useState<"grid" | "map">("grid");
  const [savedIds, setSavedIds] = useState<string[]>([]);

  const [interests, setInterests] = useState<PublicPGInterestRead[]>([]);
  const [connections, setConnections] = useState<ConnectionRead[]>([]);
  const [selectedPgFilter, setSelectedPgFilter] = useState<string>("All");
  const [activeInterestModalPg, setActiveInterestModalPg] = useState<PGListingRead | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const loadData = async () => {
    try {
      const [pgRes, intRes] = await Promise.all([
        api.pgs.search({
          area: selectedArea !== "All" ? selectedArea : undefined,
          max_price: maxBudget,
          gender: selectedGender !== "All" ? selectedGender : undefined,
          page_size: 50,
        }),
        api.pgs.listAllInterests().catch(() => []),
      ]);
      setPgsList(pgRes.items || []);
      setInterests(intRes || []);

      if (isAuthenticated) {
        const [savedRes, connRes] = await Promise.all([
          api.pgs.listSaved().catch(() => []),
          api.roommates.listConnections().catch(() => []),
        ]);
        setSavedIds((savedRes || []).map((s) => s.id));
        setConnections(connRes || []);
      }
    } catch {
      setPgsList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const unsub = subscribeRealtime(() => loadData());
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedArea, selectedGender, maxBudget, isAuthenticated]);

  const toggleSavePG = async (pgId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      router.push("/auth/login?role=seeker&redirect=/pgs");
      return;
    }
    try {
      const res = await api.pgs.save(pgId);
      if (res.saved) {
        setSavedIds((prev) => [...prev, pgId]);
        showToast("Saved PG to your shortlist.");
      } else {
        setSavedIds((prev) => prev.filter((id) => id !== pgId));
        showToast("Removed PG from saved.");
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Could not update saved state.");
    }
  };

  const handleToggleInterest = async (pg: PGListingRead, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated || !user) {
      router.push("/auth/login?role=seeker&redirect=/pgs");
      return;
    }
    if (isOwner) {
      showToast("Only Seeker accounts can mark PG interest.");
      return;
    }

    const already = interests.some((i) => i.listing_id === pg.id && i.user_id === user.id);
    try {
      if (already) {
        await api.pgs.removeInterest(pg.id);
        showToast(`Removed your interest from ${pg.name}.`);
      } else {
        await api.pgs.expressInterest(pg.id, {
          message: `Interested in ${pg.name} — open to teaming up or visiting together!`,
          sharing_type: pg.room_types?.[0]?.sharing_type || "Twin Sharing",
          move_in_date: "Immediate",
          is_public_seeker: true,
        });
        showToast(`Marked interested in ${pg.name}! Owner & fellow seekers can now see you.`);
      }
      emitRealtimeSync("pg_interests_updated");
      emitRealtimeSync("inquiries_updated");
      await loadData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Action failed.");
    }
  };

  const handleConnect = async (targetUserId: string, targetName: string) => {
    if (!isAuthenticated || !user) {
      router.push("/auth/login?role=seeker&redirect=/pgs");
      return;
    }
    try {
      await api.roommates.sendConnection({ receiver_id: targetUserId });
      emitRealtimeSync("connections_updated");
      showToast(`Connection request sent to ${targetName}!`);
      await loadData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Could not send connection.");
    }
  };

  const handleChat = async (targetUserId: string) => {
    if (!isAuthenticated || !user) {
      router.push("/auth/login?role=seeker&redirect=/pgs");
      return;
    }
    try {
      const conv = await api.messages.startRoommateConversation(targetUserId);
      router.push(`/messages?convId=${conv.id}`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Could not start chat.");
    }
  };

  const isConnectedTo = (otherUserId: string) => {
    if (!user) return false;
    return connections.some(
      (c) =>
        (c.sender_id === user.id && c.receiver_id === otherUserId) ||
        (c.receiver_id === user.id && c.sender_id === otherUserId)
    );
  };

  const filteredPGs = pgsList.filter((pg) => {
    if (
      searchQuery &&
      !pg.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !pg.area.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const visibleInterests = interests.filter((item) =>
    selectedPgFilter === "All" ? true : item.listing_id === selectedPgFilter
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full animate-fade-in">
      {toastMsg && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 max-w-sm bg-pure-white border border-primary/40 shadow-2xl rounded-2xl px-4 py-3 text-xs font-bold text-on-surface flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {!isAuthenticated ? (
        <div className="mb-6 p-4 rounded-2xl glass-panel border border-secondary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-secondary-fixed text-secondary flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs sm:text-sm font-black text-on-surface">
                Sign in as a Seeker to connect &amp; chat with interested peers
              </div>
              <p className="text-[11px] text-on-surface-variant">
                Mark yourself interested on any PG, send connection requests &amp; message fellow seekers or PG owners.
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
            Viewing live PostgreSQL marketplace as <strong className="text-primary">PG Owner</strong>. Upload PGs or manage inquiries in Owner Studio.
          </div>
          <Link
            href="/owner/dashboard"
            className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold shrink-0 self-start sm:self-auto"
          >
            Owner Dashboard →
          </Link>
        </div>
      ) : null}

      {/* Header */}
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
            Showing {filteredPGs.length} real owner-uploaded properties from PostgreSQL
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto bg-surface-subtle p-1 rounded-xl border border-border-subtle">
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === "grid" ? "bg-pure-white text-primary shadow-xs" : "text-on-surface-variant"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Grid</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("map")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === "map" ? "bg-pure-white text-primary shadow-xs" : "text-on-surface-variant"
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>Hubs</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-pure-white p-4 rounded-2xl border border-border-subtle shadow-xs mb-8 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-outline" />
          <input
            type="text"
            placeholder="Search by PG name or locality..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-medium text-on-surface focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedArea}
            onChange={(e) => setSelectedArea(e.target.value)}
            className="px-3 py-2 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-semibold text-on-surface cursor-pointer"
          >
            <option value="All">All Localities</option>
            <option value="Sector 22">Sector 22</option>
            <option value="Cyber City">Cyber City</option>
            <option value="Udyog Vihar">Udyog Vihar</option>
            <option value="DLF Phase 3">DLF Phase 3</option>
            <option value="Golf Course">Golf Course Rd</option>
            <option value="Sohna Road">Sohna Road</option>
          </select>

          <select
            value={selectedGender}
            onChange={(e) => setSelectedGender(e.target.value)}
            className="px-3 py-2 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-semibold text-on-surface cursor-pointer"
          >
            <option value="All">All Genders</option>
            <option value="ANY">Unisex / Co-ed</option>
            <option value="MALE">Boys Only</option>
            <option value="FEMALE">Girls Only</option>
          </select>

          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-surface-subtle border border-border-subtle">
            <span className="text-xs font-semibold text-on-surface-variant">Max:</span>
            <input
              type="range"
              min="5000"
              max="30000"
              step="1000"
              value={maxBudget}
              onChange={(e) => setMaxBudget(Number(e.target.value))}
              className="w-24 accent-primary cursor-pointer"
            />
            <span className="text-xs font-bold text-primary">₹{maxBudget.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-on-surface-variant">Loading live PGs from Supabase PostgreSQL...</p>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPGs.map((pg) => {
            const pgInterested = interests.filter((i) => i.listing_id === pg.id);
            const amIInterested = !!(user && pgInterested.some((i) => i.user_id === user.id));
            const coverImg = (pg.media && pg.media[0]?.storage_path) || FALLBACK_IMAGE;
            const sharingLabels =
              pg.room_types && pg.room_types.length > 0
                ? pg.room_types.map((rt) => rt.sharing_type)
                : ["Twin"];

            return (
              <div
                key={pg.id}
                className="bg-pure-white rounded-3xl border border-border-subtle shadow-xs card-shine overflow-hidden flex flex-col group"
              >
                <div className="relative h-48 w-full overflow-hidden bg-surface-muted">
                  <img
                    src={coverImg}
                    alt={pg.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <div className="absolute top-3 left-3 flex gap-2">
                    {pg.is_verified && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500 text-white text-[10px] font-bold">
                        <ShieldCheck className="w-3 h-3" /> VERIFIED
                      </span>
                    )}
                    <span className="px-2.5 py-1 rounded-full bg-white/95 text-slate-900 text-[10px] font-bold">
                      {pg.gender_preference === "MALE" ? "Boys" : pg.gender_preference === "FEMALE" ? "Girls" : "Unisex"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => toggleSavePG(pg.id, e)}
                    className={`absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center shadow-xs cursor-pointer ${
                      savedIds.includes(pg.id) ? "text-rose-500" : "text-slate-600 hover:text-rose-500"
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${savedIds.includes(pg.id) ? "fill-rose-500 text-rose-500" : ""}`} />
                  </button>
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setActiveInterestModalPg(pg)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/65 text-white text-[11px] font-bold hover:bg-primary transition-colors cursor-pointer"
                    >
                      <Flame className="w-3.5 h-3.5 text-amber-400" />
                      <span>{pgInterested.length} Interested</span>
                    </button>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <h3 className="font-bold text-base text-on-surface group-hover:text-primary transition-colors line-clamp-1">
                      {pg.name}
                    </h3>
                    <div className="flex items-center gap-1 text-xs text-on-surface-variant mt-1 mb-2">
                      <MapPin className="w-3.5 h-3.5 text-outline shrink-0" />
                      <span className="truncate">{pg.area} · {pg.address}</span>
                    </div>
                    {pg.owner_name && (
                      <p className="text-[11px] text-primary font-semibold mb-2">
                        Host: {pg.owner_name}
                      </p>
                    )}

                    {pg.amenities && pg.amenities.length > 0 && (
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
                    )}

                    {!isOwner && (
                      <div className="p-2.5 rounded-xl bg-surface-subtle border border-border-subtle flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveInterestModalPg(pg)}
                          className="flex items-center gap-1.5 text-left min-w-0 cursor-pointer group/int"
                        >
                          <Users className="w-4 h-4 text-primary shrink-0" />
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
                      <span className="text-xl font-black text-primary">₹{pg.price_from.toLocaleString()}</span>
                      <span className="text-xs text-on-surface-variant">/mo</span>
                      <p className="text-[10px] text-on-surface-variant">{sharingLabels.join(" · ")}</p>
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
            <div className="col-span-full py-16 text-center bg-pure-white rounded-3xl border border-border-subtle p-6">
              <Building2 className="w-12 h-12 text-outline mx-auto mb-3" />
              <h3 className="text-base font-bold text-on-surface">No PGs Found in Database</h3>
              <p className="text-xs text-on-surface-variant mt-1 max-w-md mx-auto">
                No PG listings match right now. PG Owners can register and upload a property to appear here instantly!
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-pure-white rounded-2xl border border-border-subtle p-6 text-center">
          <MapPin className="w-10 h-10 text-primary mx-auto mb-2" />
          <h3 className="text-lg font-black text-on-surface">Gurgaon Active Hubs ({filteredPGs.length} PGs)</h3>
          <div className="flex flex-wrap justify-center gap-2 mt-4">
            {filteredPGs.map((p) => (
              <Link
                key={p.id}
                href={`/pgs/${p.id}`}
                className="px-3 py-1.5 rounded-full bg-surface-subtle border border-border-subtle text-primary text-xs font-bold hover:bg-primary hover:text-white transition-colors"
              >
                📍 {p.name} ({p.area}): ₹{p.price_from.toLocaleString()}
              </Link>
            ))}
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
                Live Database · Interested Seekers
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-on-surface">
                Who&apos;s Interested in Gurgaon PGs?
              </h2>
              <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
                Real registered Seekers eyeing these PGs. Send a connection request and start a conversation!
              </p>
            </div>

            <select
              value={selectedPgFilter}
              onChange={(e) => setSelectedPgFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-pure-white border border-border-subtle text-xs font-bold text-on-surface cursor-pointer self-start md:self-auto"
            >
              <option value="All">All PGs ({interests.length} interested)</option>
              {pgsList.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({interests.filter((i) => i.listing_id === p.id).length})
                </option>
              ))}
            </select>
          </div>

          {visibleInterests.length === 0 ? (
            <div className="bg-pure-white rounded-3xl border border-border-subtle p-10 text-center">
              <Users className="w-10 h-10 text-outline mx-auto mb-2" />
              <p className="text-sm font-bold text-on-surface">No seekers marked interested yet</p>
              <p className="text-xs text-on-surface-variant mt-1">
                Click &ldquo;+ I&apos;m Interested&rdquo; on any PG card above to show up here!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {visibleInterests.map((seeker) => {
                const isMe = user?.id === seeker.user_id;
                const connected = isConnectedTo(seeker.user_id);
                return (
                  <div
                    key={seeker.id}
                    className="bg-pure-white rounded-3xl border border-border-subtle p-5 card-shine flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start gap-3.5">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-primary-container text-white flex items-center justify-center font-black text-lg shrink-0">
                          {seeker.user_name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-sm text-on-surface truncate">
                              {seeker.user_name} {isMe && "(You)"}
                            </h3>
                            <span className="px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[10px] font-bold">
                              {seeker.move_in_date}
                            </span>
                          </div>
                          <p className="text-xs text-on-surface-variant truncate mt-0.5">
                            {seeker.profession} · {seeker.company}
                          </p>
                          <Link
                            href={`/pgs/${seeker.listing_id}`}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline mt-1"
                          >
                            <Building2 className="w-3 h-3 shrink-0" />
                            <span className="truncate">{seeker.listing_name}</span>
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
                          onClick={() => handleConnect(seeker.user_id, seeker.user_name)}
                          disabled={connected}
                          className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            connected
                              ? "bg-secondary-fixed text-on-secondary-fixed cursor-default"
                              : "bg-primary-fixed hover:bg-primary text-primary hover:text-white"
                          }`}
                        >
                          {connected ? <Check className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                          <span>{connected ? "Connected / Sent" : "Connect"}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleChat(seeker.user_id)}
                          className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:shadow-md transition-all cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Chat</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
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
              {interests.filter((i) => i.listing_id === activeInterestModalPg.id).length === 0 ? (
                <div className="py-10 text-center">
                  <Users className="w-10 h-10 text-outline mx-auto mb-2" />
                  <p className="text-sm font-bold text-on-surface">No seekers marked interested yet</p>
                  <p className="text-xs text-on-surface-variant mt-1">
                    Mark yourself interested so others looking at this PG can connect with you!
                  </p>
                </div>
              ) : (
                interests
                  .filter((i) => i.listing_id === activeInterestModalPg.id)
                  .map((seeker) => {
                    const isMe = user?.id === seeker.user_id;
                    const connected = isConnectedTo(seeker.user_id);
                    return (
                      <div
                        key={seeker.id}
                        className="p-4 rounded-2xl bg-surface-subtle border border-border-subtle flex flex-col gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary-container text-white flex items-center justify-center font-bold shrink-0">
                            {seeker.user_name.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-sm text-on-surface">
                              {seeker.user_name} {isMe && "(You)"}
                            </div>
                            <div className="text-[11px] text-on-surface-variant">
                              {seeker.profession} · {seeker.company} · {seeker.move_in_date}
                            </div>
                          </div>
                        </div>
                        <p className="text-xs text-on-surface-variant italic">&ldquo;{seeker.note}&rdquo;</p>
                        {!isMe && (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => handleConnect(seeker.user_id, seeker.user_name)}
                              disabled={connected}
                              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                                connected
                                  ? "bg-secondary-fixed text-on-secondary-fixed"
                                  : "bg-pure-white border border-border-subtle hover:border-primary text-on-surface"
                              }`}
                            >
                              {connected ? <Check className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                              <span>{connected ? "Connected / Sent" : "Connect"}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveInterestModalPg(null);
                                handleChat(seeker.user_id);
                              }}
                              className="py-2 px-3 rounded-xl bg-primary text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>Start Chat</span>
                            </button>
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
                    (i) => i.listing_id === activeInterestModalPg.id && i.user_id === user.id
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
