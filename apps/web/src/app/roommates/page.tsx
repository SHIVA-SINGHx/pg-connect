"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users,
  Search,
  MapPin,
  Sparkles,
  CheckCircle,
  MessageSquare,
  UserPlus,
} from "lucide-react";
import { api, type MatchResult, type ConnectionRead } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { emitRealtimeSync, subscribeRealtime } from "@/lib/realtime-store";

export default function RoommatesPage() {
  const router = useRouter();
  const { user, isOwner, isAuthenticated } = useAuth();

  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [connections, setConnections] = useState<ConnectionRead[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDiet, setSelectedDiet] = useState<string>("All");
  const [selectedArea, setSelectedArea] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const cacheKey = user?.id ? `pgc_roommates_cache_${user.id}` : null;

  const loadMatches = async (silent = false) => {
    if (!isAuthenticated || isOwner) {
      setLoading(false);
      return;
    }
    // Instant stale-while-revalidate hydrate from sessionStorage
    if (!silent && cacheKey && typeof window !== "undefined") {
      try {
        const raw = window.sessionStorage.getItem(cacheKey);
        if (raw) {
          const parsed = JSON.parse(raw) as { matches: MatchResult[]; connections: ConnectionRead[] };
          if (Array.isArray(parsed.matches)) {
            setMatches(parsed.matches);
            setConnections(parsed.connections || []);
            setLoading(false);
          }
        }
      } catch {
        // Ignore corrupt cache
      }
    }
    try {
      const [mRes, cRes] = await Promise.all([
        api.roommates.getMatches({ limit: 50, min_score: 0 }),
        api.roommates.listConnections().catch(() => []),
      ]);
      const nextMatches = mRes.items || [];
      const nextConns = cRes || [];
      setMatches(nextMatches);
      setConnections(nextConns);
      if (cacheKey && typeof window !== "undefined") {
        try {
          window.sessionStorage.setItem(
            cacheKey,
            JSON.stringify({ matches: nextMatches, connections: nextConns, ts: Date.now() })
          );
        } catch {
          // Ignore storage quota errors
        }
      }
    } catch {
      if (!silent) {
        setMatches((prev) => prev);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMatches(false);
    const unsub = subscribeRealtime(() => loadMatches(true));
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, isOwner, user?.id]);

  const handleConnect = async (targetUserId: string, targetName: string) => {
    try {
      await api.roommates.sendConnection({ receiver_id: targetUserId });
      emitRealtimeSync("connections_updated");
      showToast(`Connection request sent to ${targetName}!`);
      await loadMatches();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Could not send request.");
    }
  };

  const handleAccept = async (connectionId: string, senderName?: string | null) => {
    try {
      await api.roommates.updateConnection(connectionId, { status: "ACCEPTED" });
      emitRealtimeSync("connections_updated");
      showToast(`Accepted connection from ${senderName || "Seeker"}!`);
      await loadMatches();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Could not accept request.");
    }
  };

  const handleStartChat = async (otherUserId: string) => {
    try {
      const conv = await api.messages.startRoommateConversation(otherUserId);
      router.push(`/messages?convId=${conv.id}`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Could not open chat.");
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center animate-fade-in">
        <div className="bg-pure-white rounded-3xl border border-border-subtle p-8 shadow-lg">
          <div className="w-16 h-16 rounded-2xl bg-secondary-fixed text-secondary flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-black text-on-surface mb-2">Sign In to View Roommates</h1>
          <p className="text-xs text-on-surface-variant mb-6">
            Sign in or create a free account to discover verified roommates and start chatting.
          </p>
          <Link
            href="/auth/login?role=seeker&redirect=/roommates"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-secondary text-white text-xs font-bold shadow-md"
          >
            <span>Seeker Sign In</span>
          </Link>
        </div>
      </div>
    );
  }

  if (isOwner) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center animate-fade-in">
        <div className="w-16 h-16 rounded-3xl bg-primary-fixed text-primary flex items-center justify-center mx-auto mb-4">
          <Users className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-black text-on-surface mb-2">Seeker-Only Feature</h1>
        <p className="text-sm text-on-surface-variant mb-6 leading-relaxed">
          You are signed in as a <strong>PG Owner</strong> ({user?.name}). PG Owners upload listings and manage inquiries, while Roommate Matchmaking is for Seeker accounts.
        </p>
        <Link
          href="/owner/dashboard"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold shadow-md"
        >
          <span>Back to Owner Dashboard</span>
        </Link>
      </div>
    );
  }

  const incomingPending = connections.filter(
    (c) => user && c.receiver_id === user.id && c.status === "PENDING"
  );

  const getConnectionWith = (otherUserId: string) => {
    if (!user) return null;
    return connections.find(
      (c) =>
        (c.sender_id === user.id && c.receiver_id === otherUserId) ||
        (c.receiver_id === user.id && c.sender_id === otherUserId)
    );
  };

  const filteredMatches = matches.filter((m) => {
    const c = m.candidate;
    const u = c.user;
    if (!u) return false;
    const dietStr = (c.food_preference || "").toLowerCase();
    if (selectedDiet === "Vegetarian" && dietStr !== "vegetarian") return false;
    if (selectedDiet === "Non-Vegetarian" && dietStr !== "non_vegetarian") return false;

    const areasStr = (c.preferred_areas || []).join(" ").toLowerCase();
    if (selectedArea !== "All" && !areasStr.includes(selectedArea.toLowerCase())) return false;

    if (
      searchQuery &&
      !u.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !(c.company_or_college || "").toLowerCase().includes(searchQuery.toLowerCase()) &&
      !areasStr.includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full animate-fade-in">
      {toastMsg && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 max-w-sm bg-pure-white border border-primary/40 shadow-2xl rounded-2xl px-4 py-3 text-xs font-bold text-on-surface flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 text-xs text-on-surface-variant mb-1">
          <Link href="/" className="hover:text-primary">Home</Link>
          <span>/</span>
          <span className="text-on-surface font-semibold">Roommate Matching</span>
        </div>
        <div className="inline-flex items-center gap-2 text-xs font-bold text-secondary uppercase tracking-wider mb-1">
          <Sparkles className="w-3.5 h-3.5" />
          Verified Gurgaon Seekers
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-on-surface">
          Find Compatible Roommates in Gurgaon
        </h1>
      </div>

      {/* Incoming Connection Requests */}
      {incomingPending.length > 0 && (
        <div className="mb-8 p-5 rounded-3xl bg-primary-fixed/40 border border-primary/30">
          <h2 className="text-sm font-black text-on-surface mb-3 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-primary" />
            <span>Pending Connection Requests ({incomingPending.length})</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {incomingPending.map((conn) => (
              <div
                key={conn.id}
                className="bg-pure-white rounded-2xl p-4 border border-border-subtle flex items-center justify-between gap-3"
              >
                <div>
                  <div className="font-bold text-sm text-on-surface">
                    {conn.sender_name || "Seeker"}
                  </div>
                  <div className="text-[11px] text-on-surface-variant">Wants to connect</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleAccept(conn.id, conn.sender_name)}
                  className="px-3.5 py-2 rounded-xl bg-secondary text-white text-xs font-bold cursor-pointer"
                >
                  Accept
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters Bar */}
      <div className="bg-pure-white p-4 rounded-2xl border border-border-subtle shadow-xs mb-8 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-outline" />
          <input
            type="text"
            placeholder="Search by name, company, college, or area..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-medium text-on-surface focus:outline-none focus:border-secondary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedArea}
            onChange={(e) => setSelectedArea(e.target.value)}
            className="px-3 py-2 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-semibold text-on-surface cursor-pointer"
          >
            <option value="All">All Localities</option>
            <option value="Cyber City">Cyber City</option>
            <option value="Sector 22">Sector 22</option>
            <option value="Udyog Vihar">Udyog Vihar</option>
            <option value="DLF Phase 3">DLF Phase 3</option>
            <option value="Golf Course">Golf Course Rd</option>
          </select>

          <select
            value={selectedDiet}
            onChange={(e) => setSelectedDiet(e.target.value)}
            className="px-3 py-2 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-semibold text-on-surface cursor-pointer"
          >
            <option value="All">All Diets</option>
            <option value="Vegetarian">Vegetarian</option>
            <option value="Non-Vegetarian">Non-Vegetarian</option>
          </select>
        </div>
      </div>

      {/* Roommates Grid */}
      {loading ? (
        <div className="py-16 text-center">
          <div className="w-10 h-10 border-4 border-secondary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-on-surface-variant">Loading roommates...</p>
        </div>
      ) : filteredMatches.length === 0 ? (
        <div className="py-16 text-center bg-pure-white rounded-3xl border border-border-subtle p-6">
          <Users className="w-12 h-12 text-outline mx-auto mb-3" />
          <h3 className="text-base font-bold text-on-surface">No Roommates Found Yet</h3>
          <p className="text-xs text-on-surface-variant mt-1 max-w-md mx-auto">
            New members will show up here as soon as they join. Check back shortly or update your preferences in your profile.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredMatches.map((m) => {
            const r = m.candidate;
            const u = r.user;
            if (!u) return null;
            const conn = getConnectionWith(u.id);
            const isIncomingPending = conn && conn.receiver_id === user?.id && conn.status === "PENDING";

            return (
              <div
                key={r.id}
                className="bg-pure-white rounded-3xl border border-border-subtle p-6 shadow-xs card-shine flex flex-col justify-between gap-5"
              >
                <div className="flex gap-4">
                  <div className="relative shrink-0 self-start">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-primary-container text-white flex items-center justify-center font-black text-2xl">
                      {u.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-full bg-secondary text-white text-xs font-black shadow-xs">
                      {m.score}%
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-lg text-on-surface">{u.name}</h3>
                    <p className="text-xs font-semibold text-primary mt-0.5">
                      {(r.occupation || "PROFESSIONAL").replace("_", " ")} ·{" "}
                      <span className="text-on-surface-variant font-normal">
                        {r.company_or_college || "Gurgaon NCR"}
                      </span>
                    </p>
                    <div className="flex items-center gap-1 text-xs text-on-surface-variant mt-1.5">
                      <MapPin className="w-3.5 h-3.5 text-outline shrink-0" />
                      <span>Target: {(r.preferred_areas || ["Gurgaon"]).join(", ")}</span>
                    </div>
                    <p className="text-xs text-on-surface-variant mt-2.5 line-clamp-2">
                      &ldquo;{r.bio || "Looking for a compatible roommate in Gurgaon."}&rdquo;
                    </p>
                  </div>
                </div>

                {/* Reasons & Habits */}
                <div className="bg-surface-subtle p-3.5 rounded-xl border border-border-subtle flex flex-col gap-2">
                  <div className="text-[11px] font-bold text-secondary flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Match Reasons:</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {m.reasons.map((reason) => (
                      <span
                        key={reason}
                        className="px-2 py-0.5 rounded-md bg-pure-white text-[11px] font-medium text-on-surface-variant border border-border-subtle"
                      >
                        ✓ {reason}
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1 border-t border-border-subtle mt-1 text-[10px] font-semibold text-on-surface-variant">
                    <span className="px-2 py-0.5 rounded-md bg-surface-muted">
                      🥗 {(r.food_preference || "ANY").replace("_", " ")}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-surface-muted">
                      ⏰ {(r.sleep_schedule || "FLEXIBLE").replace("_", " ")}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-surface-muted">
                      🚭 {(r.smoking_preference || "NO_SMOKING").replace("_", " ")}
                    </span>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] text-on-surface-variant block font-medium">Budget Range</span>
                    <span className="text-sm font-black text-on-surface">
                      ₹{(r.budget_min || 8000).toLocaleString()} - ₹{(r.budget_max || 18000).toLocaleString()}/mo
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {isIncomingPending ? (
                      <button
                        type="button"
                        onClick={() => handleAccept(conn.id, u.name)}
                        className="px-4 py-2 rounded-xl bg-secondary text-white text-xs font-bold cursor-pointer"
                      >
                        Accept Request
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleConnect(u.id, u.name)}
                        disabled={Boolean(conn)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                          conn
                            ? "bg-secondary-fixed text-on-secondary-fixed cursor-default"
                            : "bg-primary-fixed text-primary hover:bg-primary hover:text-white"
                        }`}
                      >
                        {conn ? (
                          <>
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>{conn.status === "ACCEPTED" ? "Connected" : "Request Sent"}</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Connect</span>
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleStartChat(u.id)}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold flex items-center gap-1 shadow-xs cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Chat</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
