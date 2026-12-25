"use client";

import { useState, useEffect, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import {
  api,
  type PGListingRead,
  type PublicPGInterestRead,
  type ConnectionRead,
} from "@/lib/api";
import { emitRealtimeSync, subscribeRealtime } from "@/lib/realtime-store";
import {
  ArrowLeft,
  MapPin,
  Shield,
  Users,
  Phone,
  MessageSquare,
  Heart,
  Share2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  BedDouble,
  UserPlus,
  Check,
  Flame,
  Send,
  Sparkles,
} from "lucide-react";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80";

function PGDetailContent() {
  const params = useParams();
  const router = useRouter();
  const { user, isAuthenticated, isOwner } = useAuth();
  const id = params?.id as string;

  const [pg, setPg] = useState<PGListingRead | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [currentPhoto, setCurrentPhoto] = useState(0);
  const [isSaved, setIsSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  const [interestedSeekers, setInterestedSeekers] = useState<PublicPGInterestRead[]>([]);
  const [connections, setConnections] = useState<ConnectionRead[]>([]);
  const [interestNote, setInterestNote] = useState("");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [showInquiryModal, setShowInquiryModal] = useState(false);
  const [inquirySharing, setInquirySharing] = useState("Twin Sharing");
  const [inquiryMoveIn, setInquiryMoveIn] = useState("Immediate");
  const [inquiryMsg, setInquiryMsg] = useState("");
  const [inquirySent, setInquirySent] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const loadDetail = async () => {
    try {
      const [listing, ints] = await Promise.all([
        api.pgs.getById(id),
        api.pgs.getInterests(id).catch(() => []),
      ]);
      setPg(listing);
      setInterestedSeekers(ints || []);

      if (isAuthenticated) {
        const [savedList, conns] = await Promise.all([
          api.pgs.listSaved().catch(() => []),
          api.roommates.listConnections().catch(() => []),
        ]);
        setIsSaved((savedList || []).some((s) => s.id === id));
        setConnections(conns || []);
      }
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!id) return;
    loadDetail();
    const unsub = subscribeRealtime(() => loadDetail());
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isAuthenticated]);

  const toggleSave = async () => {
    if (!isAuthenticated) {
      router.push(`/auth/login?role=seeker&redirect=/pgs/${id}`);
      return;
    }
    try {
      const res = await api.pgs.save(id);
      setIsSaved(res.saved);
    } catch {
      // ignore
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleToggleMyInterest = async () => {
    if (!pg) return;
    if (!isAuthenticated || !user) {
      router.push(`/auth/login?role=seeker&redirect=/pgs/${pg.id}`);
      return;
    }
    const already = interestedSeekers.some((i) => i.user_id === user.id);
    try {
      if (already) {
        await api.pgs.removeInterest(pg.id);
        showToast("Removed your interest from this PG.");
      } else {
        await api.pgs.expressInterest(pg.id, {
          message:
            interestNote.trim() ||
            `Interested in ${pg.name} — open to connecting for twin sharing or visit!`,
          sharing_type: pg.room_types?.[0]?.sharing_type || "Twin Sharing",
          move_in_date: "Immediate",
          is_public_seeker: true,
        });
        setInterestNote("");
        showToast("You're now listed as interested! Owner & seekers can see you.");
      }
      emitRealtimeSync("pg_interests_updated");
      emitRealtimeSync("inquiries_updated");
      await loadDetail();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Could not update interest.");
    }
  };

  const handleConnectSeeker = async (seekerId: string, seekerName: string) => {
    if (!isAuthenticated || !user) {
      router.push(`/auth/login?role=seeker&redirect=/pgs/${id}`);
      return;
    }
    try {
      await api.roommates.sendConnection({ receiver_id: seekerId });
      emitRealtimeSync("connections_updated");
      showToast(`Connection request sent to ${seekerName}!`);
      await loadDetail();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to connect.");
    }
  };

  const handleStartSeekerChat = async (seekerId: string) => {
    if (!isAuthenticated) {
      router.push(`/auth/login?role=seeker&redirect=/pgs/${id}`);
      return;
    }
    try {
      const conv = await api.messages.startRoommateConversation(seekerId);
      router.push(`/messages?convId=${conv.id}`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to start chat.");
    }
  };

  const handleStartOwnerChat = async () => {
    if (!pg) return;
    if (!isAuthenticated) {
      router.push(`/auth/login?role=seeker&redirect=/pgs/${id}`);
      return;
    }
    try {
      const conv = await api.messages.startOwnerConversation(pg.id);
      router.push(`/messages?convId=${conv.id}`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Could not message owner.");
    }
  };

  const handleSubmitInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pg) return;
    if (!isAuthenticated || !user) {
      router.push(`/auth/login?role=seeker&redirect=/pgs/${pg.id}`);
      return;
    }
    try {
      await api.pgs.expressInterest(pg.id, {
        message: inquiryMsg.trim() || `Hi, I'm interested in ${inquirySharing} at ${pg.name}.`,
        sharing_type: inquirySharing,
        move_in_date: inquiryMoveIn,
        is_public_seeker: true,
      });
      emitRealtimeSync("inquiries_updated");
      emitRealtimeSync("pg_interests_updated");
      setInquirySent(true);
      await loadDetail();
      setTimeout(() => {
        setShowInquiryModal(false);
        setInquirySent(false);
        setInquiryMsg("");
      }, 1500);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to submit inquiry.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (notFound || !pg) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-black text-on-surface mb-2">PG Listing Not Found</h1>
        <p className="text-xs text-on-surface-variant mb-6">
          This listing may have been removed by its owner.
        </p>
        <Link href="/pgs" className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold">
          Back to PGs
        </Link>
      </div>
    );
  }

  const photos =
    pg.media && pg.media.length > 0 ? pg.media.map((m) => m.storage_path) : [FALLBACK_IMAGE];
  const amIInterested = !!(user && interestedSeekers.some((i) => i.user_id === user.id));
  const isConnectedTo = (otherUserId: string) =>
    !!(
      user &&
      connections.some(
        (c) =>
          (c.sender_id === user.id && c.receiver_id === otherUserId) ||
          (c.receiver_id === user.id && c.sender_id === otherUserId)
      )
    );

  return (
    <div className="min-h-screen bg-surface text-on-surface pb-20">
      {toastMsg && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 max-w-sm bg-pure-white border border-primary/40 shadow-2xl rounded-2xl px-4 py-3 text-xs font-bold text-on-surface flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Gallery */}
      <div className="relative h-72 md:h-96 lg:h-[420px] overflow-hidden bg-surface-muted">
        <img
          src={photos[currentPhoto]}
          alt={pg.name}
          decoding="async"
          fetchPriority="high"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
        <button
          onClick={() => router.back()}
          className="absolute top-4 left-4 p-2.5 rounded-full bg-black/50 text-white cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="absolute top-4 right-4 flex gap-2">
          <button onClick={handleShare} className="p-2.5 rounded-full bg-black/50 text-white cursor-pointer">
            {copied ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <Share2 className="w-5 h-5" />}
          </button>
          <button
            onClick={toggleSave}
            className={`p-2.5 rounded-full text-white cursor-pointer ${isSaved ? "bg-rose-500" : "bg-black/50"}`}
          >
            <Heart className={`w-5 h-5 ${isSaved ? "fill-white" : ""}`} />
          </button>
        </div>
        {photos.length > 1 && (
          <>
            <button
              onClick={() => setCurrentPhoto((p) => (p - 1 + photos.length) % photos.length)}
              className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 text-white cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => setCurrentPhoto((p) => (p + 1) % photos.length)}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 text-white cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      <div className="max-w-6xl mx-auto px-4 -mt-8 relative z-10">
        <div className="glass-panel rounded-3xl p-6 mb-6 shadow-xl">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                {pg.is_verified && (
                  <span className="inline-flex items-center gap-1.5 bg-secondary-fixed text-on-secondary-fixed text-xs font-bold px-3 py-1 rounded-full">
                    <Shield className="w-3.5 h-3.5" /> Verified PG
                  </span>
                )}
                <span className="inline-flex items-center gap-1 bg-primary-fixed text-primary text-xs font-bold px-3 py-1 rounded-full">
                  <Flame className="w-3.5 h-3.5 text-amber-500" />
                  {interestedSeekers.length} Seekers Interested
                </span>
              </div>
              <h1 className="text-2xl md:text-3xl font-black text-on-surface mb-2">{pg.name}</h1>
              <div className="flex items-center gap-2 text-on-surface-variant mb-2">
                <MapPin className="w-4 h-4 text-primary shrink-0" />
                <span className="text-sm">{pg.area} · {pg.address}</span>
              </div>
              <span className="text-xs font-semibold text-on-surface-variant">
                Occupancy: {pg.gender_preference === "MALE" ? "Boys Only" : pg.gender_preference === "FEMALE" ? "Girls Only" : "Unisex / Co-Living"}
              </span>
            </div>
            <div className="text-right shrink-0">
              <div className="text-3xl font-black text-primary">₹{pg.price_from.toLocaleString()}</div>
              <div className="text-on-surface-variant text-xs font-medium">per month onwards</div>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* WHO'S INTERESTED IN THIS PG */}
            {!isOwner && (
              <div className="bg-pure-white border-2 border-primary/25 rounded-3xl p-6 shadow-md">
                <div className="mb-4">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-primary uppercase tracking-wider mb-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    Interested Seekers
                  </div>
                  <h2 className="text-xl font-black text-on-surface">
                    Who&apos;s Interested in This PG ({interestedSeekers.length})
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Connect with fellow seekers eyeing this PG and chat directly in real time.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-surface-subtle border border-border-subtle mb-5 flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={interestNote}
                    onChange={(e) => setInterestNote(e.target.value)}
                    placeholder={
                      amIInterested
                        ? "You are currently marked interested"
                        : "Optional note (e.g. Looking for twin sharing partner)..."
                    }
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-pure-white border border-border-subtle text-xs text-on-surface focus:outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={handleToggleMyInterest}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                      amIInterested
                        ? "bg-secondary text-white"
                        : "bg-gradient-to-r from-primary to-primary-container text-white shadow-sm"
                    }`}
                  >
                    {amIInterested ? "✓ You're Interested (Remove)" : "+ Mark Me Interested"}
                  </button>
                </div>

                {interestedSeekers.length === 0 ? (
                  <div className="text-center py-8 bg-surface-subtle rounded-2xl border border-border-subtle">
                    <Users className="w-8 h-8 text-outline mx-auto mb-2" />
                    <p className="text-sm font-bold text-on-surface">No seekers marked interested yet</p>
                    <p className="text-xs text-on-surface-variant mt-1">
                      Be the first to mark yourself interested above!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {interestedSeekers.map((seeker) => {
                      const isMe = user?.id === seeker.user_id;
                      const connected = isConnectedTo(seeker.user_id);
                      return (
                        <div
                          key={seeker.id}
                          className="p-4 rounded-2xl bg-surface-subtle/70 border border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="flex items-start gap-3.5">
                            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary to-primary-container text-white flex items-center justify-center font-black shrink-0">
                              {seeker.user_name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-sm text-on-surface">
                                  {seeker.user_name} {isMe && "(You)"}
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[10px] font-bold">
                                  {seeker.move_in_date}
                                </span>
                              </div>
                              <div className="text-xs text-on-surface-variant mt-0.5">
                                {seeker.profession} · {seeker.company} · ₹{seeker.budget.toLocaleString()}/mo
                              </div>
                              <p className="text-xs text-on-surface mt-1.5 italic">&ldquo;{seeker.note}&rdquo;</p>
                            </div>
                          </div>

                          {!isMe && (
                            <div className="flex sm:flex-col gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleConnectSeeker(seeker.user_id, seeker.user_name)}
                                disabled={connected}
                                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                                  connected
                                    ? "bg-secondary-fixed text-on-secondary-fixed cursor-default"
                                    : "bg-pure-white border border-border-subtle hover:border-primary text-on-surface"
                                }`}
                              >
                                {connected ? <Check className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5 text-primary" />}
                                <span>{connected ? "Connected / Sent" : "Connect"}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStartSeekerChat(seeker.user_id)}
                                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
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
              </div>
            )}

            {/* About */}
            <div className="bg-pure-white border border-border-subtle rounded-3xl p-6 shadow-xs">
              <h2 className="text-lg font-black text-on-surface mb-3">About this PG</h2>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                {pg.description || "Verified PG accommodation listed directly by the owner."}
              </p>
            </div>

            {/* Room Types */}
            {pg.room_types && pg.room_types.length > 0 && (
              <div className="bg-pure-white border border-border-subtle rounded-3xl p-6 shadow-xs">
                <h2 className="text-lg font-black text-on-surface mb-4 flex items-center gap-2">
                  <BedDouble className="w-5 h-5 text-primary" /> Room Types &amp; Pricing
                </h2>
                <div className="space-y-3">
                  {pg.room_types.map((rt) => (
                    <div
                      key={rt.id}
                      className="flex items-center justify-between p-4 rounded-2xl border border-border-subtle bg-surface-subtle"
                    >
                      <div>
                        <div className="font-bold text-on-surface text-sm">{rt.sharing_type}</div>
                        <div className="text-xs text-secondary font-medium">
                          {rt.available_beds} of {rt.total_beds} beds available
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-black text-primary">₹{rt.price_per_month.toLocaleString()}</div>
                        <div className="text-[11px] text-on-surface-variant">/month</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Amenities */}
            {pg.amenities && pg.amenities.length > 0 && (
              <div className="bg-pure-white border border-border-subtle rounded-3xl p-6 shadow-xs">
                <h2 className="text-lg font-black text-on-surface mb-4">Amenities</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {pg.amenities.map((amenity) => (
                    <div
                      key={amenity}
                      className="flex items-center gap-2 p-3 bg-surface-subtle rounded-2xl border border-border-subtle"
                    >
                      <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                      <span className="text-xs font-semibold text-on-surface">{amenity}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {pg.house_rules && (
              <div className="bg-pure-white border border-border-subtle rounded-3xl p-6 shadow-xs">
                <h2 className="text-lg font-black text-on-surface mb-3">House Rules</h2>
                <p className="text-sm text-on-surface-variant">{pg.house_rules}</p>
              </div>
            )}
          </div>

          {/* Right Sidebar: Owner & Inquiry */}
          <div className="space-y-4">
            <div className="glass-panel rounded-3xl p-6 sticky top-20 shadow-xl">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-primary-container text-white flex items-center justify-center font-black text-lg">
                  {(pg.owner_name || "O").charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="font-bold text-on-surface">{pg.owner_name || "PG Owner"}</div>
                  <div className="text-xs text-secondary font-semibold">Verified PG Host</div>
                </div>
              </div>

              <div className="space-y-3">
                {!isOwner && (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowInquiryModal(true)}
                      className="w-full py-3 bg-gradient-to-r from-primary to-primary-container text-white rounded-xl font-bold text-xs shadow-md flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>Send Inquiry / Book Visit</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleStartOwnerChat}
                      className="w-full py-3 bg-surface-subtle hover:bg-surface-muted text-on-surface rounded-xl font-bold text-xs flex items-center justify-center gap-2 border border-border-subtle cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4 text-primary" />
                      <span>Chat with Owner</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={toggleSave}
                  className={`w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border cursor-pointer ${
                    isSaved
                      ? "bg-rose-500/15 border-rose-500/30 text-accent-rose"
                      : "bg-surface-subtle border-border-subtle text-on-surface-variant"
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isSaved ? "fill-accent-rose" : ""}`} />
                  <span>{isSaved ? "Saved to Shortlist" : "Save PG"}</span>
                </button>
              </div>

              <div className="mt-5 pt-5 border-t border-border-subtle space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-on-surface-variant">Starting Rent</span>
                  <span className="font-bold text-on-surface">₹{pg.price_from.toLocaleString()}/mo</span>
                </div>
                {pg.security_deposit !== null && pg.security_deposit !== undefined && (
                  <div className="flex items-center justify-between">
                    <span className="text-on-surface-variant">Security Deposit</span>
                    <span className="font-bold text-on-surface">₹{pg.security_deposit.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-on-surface-variant">Owner Phone</span>
                  <span className="font-bold text-primary flex items-center gap-1">
                    <Phone className="w-3 h-3" /> {isAuthenticated ? pg.owner_phone || "Available on chat" : "Sign in"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Inquiry Modal */}
      {showInquiryModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/60 backdrop-blur-sm animate-fade-in"
          onClick={() => setShowInquiryModal(false)}
        >
          <div
            className="bg-pure-white border border-border-subtle rounded-3xl p-6 max-w-md w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {inquirySent ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="w-12 h-12 text-secondary mx-auto mb-3" />
                <h3 className="text-lg font-black text-on-surface">Inquiry Sent!</h3>
                <p className="text-xs text-on-surface-variant mt-1">
                  {pg.owner_name || "The PG owner"} can now see and manage your inquiry in their Owner Dashboard.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitInquiry} className="space-y-4">
                <div>
                  <h3 className="text-lg font-black text-on-surface">Send Inquiry to Owner</h3>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Sent directly to {pg.owner_name || "PG Owner"} for {pg.name}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-on-surface-variant mb-1">Room Preference</label>
                    <select
                      value={inquirySharing}
                      onChange={(e) => setInquirySharing(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-bold text-on-surface"
                    >
                      <option>Single Room</option>
                      <option>Twin Sharing</option>
                      <option>Triple Sharing</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-on-surface-variant mb-1">Move-in</label>
                    <select
                      value={inquiryMoveIn}
                      onChange={(e) => setInquiryMoveIn(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-bold text-on-surface"
                    >
                      <option>Immediate</option>
                      <option>Within 7 Days</option>
                      <option>1st Next Month</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1">Message</label>
                  <textarea
                    rows={3}
                    value={inquiryMsg}
                    onChange={(e) => setInquiryMsg(e.target.value)}
                    placeholder="Hi, I'd love to schedule a property visit..."
                    className="w-full px-3 py-2 rounded-xl bg-surface-subtle border border-border-subtle text-xs text-on-surface resize-none"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowInquiryModal(false)}
                    className="flex-1 py-2.5 rounded-xl bg-surface-subtle text-xs font-bold text-on-surface-variant cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold cursor-pointer"
                  >
                    Send Inquiry →
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function PGDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface flex items-center justify-center">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <PGDetailContent />
    </Suspense>
  );
}
