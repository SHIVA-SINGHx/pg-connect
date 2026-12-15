"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import {
  api,
  type PGListingRead,
  type OwnerInquiryRead,
  type InterestStatus,
} from "@/lib/api";
import { emitRealtimeSync, subscribeRealtime } from "@/lib/realtime-store";
import {
  Building2,
  Users,
  PlusCircle,
  Sparkles,
  Phone,
  MessageSquare,
  CheckCircle2,
  XCircle,
  Calendar,
  Trash2,
  Inbox,
} from "lucide-react";

export default function OwnerDashboardPage() {
  const router = useRouter();
  const { user, role, isOwner, isAdmin } = useAuth();
  const [listings, setListings] = useState<PGListingRead[]>([]);
  const [inquiries, setInquiries] = useState<OwnerInquiryRead[]>([]);
  const [loading, setLoading] = useState(true);
  const [inquiryFilter, setInquiryFilter] = useState<string>("ALL");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const loadOwnerData = async () => {
    if (!isOwner && !isAdmin) {
      setLoading(false);
      return;
    }
    try {
      const [liveListings, liveInquiries] = await Promise.all([
        api.owner.getListings(),
        api.owner.getInquiries(),
      ]);
      setListings(liveListings || []);
      setInquiries(liveInquiries || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOwnerData();
    const unsub = subscribeRealtime(() => loadOwnerData());
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOwner, isAdmin]);

  const handleToggleAvailability = async (l: PGListingRead) => {
    const nextAvail = l.availability_status === "AVAILABLE" ? "FULL" : "AVAILABLE";
    try {
      await api.owner.updateListing(l.id, { availability_status: nextAvail });
      emitRealtimeSync("pgs_updated");
      showToast(`"${l.name}" marked as ${nextAvail}.`);
      await loadOwnerData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Could not update status.");
    }
  };

  const handlePromote = async (l: PGListingRead) => {
    try {
      await api.owner.promoteListing(l.id, "FEATURED");
      showToast(`"${l.name}" boosted to Featured!`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Could not boost listing.");
    }
  };

  const handleDeleteListing = async (l: PGListingRead) => {
    try {
      await api.owner.deleteListing(l.id);
      emitRealtimeSync("pgs_updated");
      showToast(`Deleted "${l.name}" from PostgreSQL.`);
      await loadOwnerData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to delete listing.");
    }
  };

  const handleInquiryStatus = async (id: string, status: InterestStatus) => {
    try {
      await api.owner.updateInquiryStatus(id, status);
      emitRealtimeSync("inquiries_updated");
      emitRealtimeSync("notifications_updated");
      showToast(`Inquiry updated to "${status.replace("_", " ")}". Seeker notified!`);
      await loadOwnerData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to update inquiry.");
    }
  };

  const handleReplyInChat = async (inq: OwnerInquiryRead) => {
    try {
      const conv = await api.messages.startRoommateConversation(inq.seeker_id);
      router.push(`/messages?convId=${conv.id}`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Could not open chat.");
    }
  };

  if (!isOwner && !isAdmin) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center animate-fade-in">
        <div className="w-16 h-16 rounded-3xl bg-primary-fixed text-primary flex items-center justify-center mx-auto mb-4 border border-primary/20 shadow-xs">
          <Building2 className="w-8 h-8" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-on-surface mb-2">
          PG Owner Dashboard Access Only
        </h1>
        <p className="text-sm text-on-surface-variant max-w-lg mx-auto leading-relaxed mb-6">
          Sign in or register as a <strong>PG Owner</strong> to upload PG listings and manage real inquiries from Seekers.
          {user && (
            <span className="block mt-2 text-xs font-semibold text-secondary">
              Currently signed in as: <strong>{user.name}</strong> ({role === "USER" ? "Seeker" : role})
            </span>
          )}
        </p>

        <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
          <Link
            href="/auth/login?role=owner&redirect=/owner/dashboard"
            className="py-3 px-4 rounded-xl border border-border-subtle hover:border-primary text-center text-xs font-bold text-on-surface"
          >
            Sign In as Owner
          </Link>
          <Link
            href="/auth/register?role=owner&redirect=/owner/dashboard"
            className="py-3 px-4 rounded-xl bg-gradient-to-r from-primary to-primary-container text-center text-xs font-bold text-white"
          >
            Register as Owner
          </Link>
        </div>
      </div>
    );
  }

  const totalBeds = listings.reduce(
    (s, l) => s + (l.room_types?.reduce((a, rt) => a + rt.total_beds, 0) || 0),
    0
  );
  const availBeds = listings.reduce(
    (s, l) => s + (l.room_types?.reduce((a, rt) => a + rt.available_beds, 0) || 0),
    0
  );
  const newInquiriesCount = inquiries.filter((i) => i.status === "PENDING").length;
  const filteredInquiries = inquiries.filter((i) =>
    inquiryFilter === "ALL" ? true : i.status === inquiryFilter
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full animate-fade-in">
      {toastMsg && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 max-w-sm bg-pure-white border border-primary/40 shadow-2xl rounded-2xl px-4 py-3 text-xs font-bold text-on-surface flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border-subtle">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-black text-on-surface tracking-tight">
              PG Owner Studio
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed font-bold">
              PostgreSQL Live
            </span>
          </div>
          <p className="text-sm text-on-surface-variant mt-1">
            Manage your uploaded PGs and respond to incoming Seeker inquiries in real-time.
          </p>
        </div>

        <Link
          href="/list-your-pg"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-primary to-primary-container text-white text-sm font-bold shadow-md hover:shadow-lg transition-all self-start"
        >
          <PlusCircle className="w-4 h-4" />
          <span>List New PG</span>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 my-8">
        <div className="p-5 rounded-2xl bg-pure-white border border-border-subtle shadow-xs card-shine flex flex-col gap-1">
          <span className="text-xs font-semibold text-on-surface-variant">Listed Properties</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-on-surface">{listings.length}</span>
            <Building2 className="w-5 h-5 text-primary" />
          </div>
          <span className="text-[11px] text-secondary font-semibold">Saved in Supabase</span>
        </div>

        <div className="p-5 rounded-2xl bg-pure-white border border-border-subtle shadow-xs card-shine flex flex-col gap-1">
          <span className="text-xs font-semibold text-on-surface-variant">Available Beds</span>
          <div className="flex items-center justify-between mt-1">
            <span className="text-2xl font-black text-on-surface">
              {availBeds} / {totalBeds}
            </span>
            <Users className="w-5 h-5 text-secondary" />
          </div>
          <span className="text-[11px] text-on-surface-variant">Across your PGs</span>
        </div>

        <div className="p-5 rounded-2xl bg-pure-white border border-border-subtle shadow-xs card-shine flex flex-col gap-1">
          <span className="text-xs font-semibold text-on-surface-variant">User Inquiries</span>
          <div className="flex items-center justify-between mt-1">
            <span className="text-2xl font-black text-primary">{inquiries.length}</span>
            <Inbox className="w-5 h-5 text-primary" />
          </div>
          <span className="text-[11px] text-secondary font-bold">
            {newInquiriesCount} Pending
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-pure-white border border-border-subtle shadow-xs card-shine flex flex-col gap-1">
          <span className="text-xs font-semibold text-on-surface-variant">Interested Seekers</span>
          <div className="flex items-center justify-between mt-1">
            <span className="text-2xl font-black text-on-surface">
              {listings.reduce((s, l) => s + (l.interested_count || 0), 0)}
            </span>
            <Sparkles className="w-5 h-5 text-tertiary" />
          </div>
          <span className="text-[11px] text-on-surface-variant">Public PG interest count</span>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      ) : (
        <>
          {/* USER INQUIRIES MANAGEMENT SECTION */}
          <div className="flex flex-col gap-4 mb-12">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-on-surface flex items-center gap-2">
                  <Inbox className="w-5 h-5 text-primary" />
                  <span>User Inquiries &amp; Visit Requests</span>
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Accept inquiries, schedule visits, or reply in live chat
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "ALL", label: "All" },
                  { id: "PENDING", label: "Pending" },
                  { id: "VISIT_SCHEDULED", label: "Visit Scheduled" },
                  { id: "ACCEPTED", label: "Accepted" },
                  { id: "DECLINED", label: "Declined" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setInquiryFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      inquiryFilter === tab.id
                        ? "bg-primary text-white shadow-xs"
                        : "bg-surface-subtle text-on-surface-variant hover:text-on-surface border border-border-subtle"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredInquiries.length === 0 ? (
              <div className="py-12 text-center bg-pure-white rounded-3xl border border-border-subtle">
                <Inbox className="w-10 h-10 text-outline mx-auto mb-2" />
                <p className="text-sm font-bold text-on-surface">No inquiries found</p>
                <p className="text-xs text-on-surface-variant mt-1">
                  When Seekers express interest or book a visit on your PGs, inquiries appear here automatically.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredInquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="bg-pure-white rounded-3xl border border-border-subtle p-5 shadow-xs card-shine flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-black text-base text-on-surface">{inq.seeker_name}</h3>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                                inq.status === "PENDING"
                                  ? "bg-primary-fixed text-primary"
                                  : inq.status === "ACCEPTED"
                                  ? "bg-secondary-fixed text-on-secondary-fixed"
                                  : inq.status === "VISIT_SCHEDULED"
                                  ? "bg-tertiary-fixed text-tertiary"
                                  : "bg-rose-500/15 text-accent-rose"
                              }`}
                            >
                              {inq.status.replace("_", " ")}
                            </span>
                          </div>
                          <div className="text-xs font-bold text-primary mt-0.5">{inq.pg_name}</div>
                        </div>
                        {inq.seeker_phone && (
                          <a
                            href={`tel:${inq.seeker_phone}`}
                            className="p-2 rounded-xl bg-surface-subtle border border-border-subtle hover:border-primary text-on-surface"
                            title={`Call ${inq.seeker_phone}`}
                          >
                            <Phone className="w-4 h-4" />
                          </a>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-on-surface-variant mb-3">
                        <span className="px-2 py-0.5 rounded-md bg-surface-subtle border border-border-subtle">
                          🛏 {inq.sharing_type}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-surface-subtle border border-border-subtle">
                          📅 Move-in: {inq.move_in_date}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-surface-subtle border border-border-subtle">
                          ✉️ {inq.seeker_email}
                        </span>
                      </div>

                      <p className="text-xs text-on-surface bg-surface-subtle p-3 rounded-xl border border-border-subtle leading-relaxed">
                        &ldquo;{inq.message}&rdquo;
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-border-subtle">
                      <button
                        type="button"
                        onClick={() => handleInquiryStatus(inq.id, "ACCEPTED")}
                        className="px-3 py-1.5 rounded-xl bg-secondary-fixed hover:bg-secondary text-on-secondary-fixed hover:text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Accept</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleInquiryStatus(inq.id, "VISIT_SCHEDULED")}
                        className="px-3 py-1.5 rounded-xl bg-tertiary-fixed hover:bg-tertiary text-tertiary hover:text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Schedule Visit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleInquiryStatus(inq.id, "DECLINED")}
                        className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-accent-rose text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Decline</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReplyInChat(inq)}
                        className="ml-auto px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Reply in Chat</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* MY LISTINGS SECTION */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black text-on-surface">My Listed PG Properties</h2>
              <Link href="/list-your-pg" className="text-xs font-bold text-primary hover:underline">
                + Add Property
              </Link>
            </div>

            {listings.length === 0 ? (
              <div className="py-12 text-center bg-pure-white rounded-3xl border border-border-subtle">
                <Building2 className="w-10 h-10 text-outline mx-auto mb-2" />
                <p className="text-sm font-bold text-on-surface">No PGs listed yet</p>
                <p className="text-xs text-on-surface-variant mt-1 mb-4">
                  Upload your first PG to make it visible to Seekers in Gurgaon.
                </p>
                <Link
                  href="/list-your-pg"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>List Your PG</span>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {listings.map((l) => {
                  const tBeds = l.room_types?.reduce((a, rt) => a + rt.total_beds, 0) || 0;
                  const aBeds = l.room_types?.reduce((a, rt) => a + rt.available_beds, 0) || 0;
                  return (
                    <div
                      key={l.id}
                      className="bg-pure-white rounded-3xl border border-border-subtle p-5 shadow-xs card-shine flex flex-col justify-between gap-4"
                    >
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleAvailability(l)}
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full cursor-pointer ${
                              l.availability_status === "AVAILABLE"
                                ? "bg-secondary-fixed text-on-secondary-fixed"
                                : "bg-tertiary-fixed text-tertiary"
                            }`}
                          >
                            {l.availability_status} (Toggle)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteListing(l)}
                            className="p-1.5 rounded-lg text-on-surface-variant hover:text-accent-rose hover:bg-rose-500/10 transition-colors cursor-pointer"
                            title="Delete Listing"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <h3 className="font-extrabold text-base text-on-surface">{l.name}</h3>
                        <span className="text-xs text-on-surface-variant">{l.area}</span>

                        <div className="flex items-baseline justify-between pt-2 border-t border-border-subtle text-xs">
                          <span className="text-on-surface-variant">Starting Price</span>
                          <span className="font-black text-primary">₹{l.price_from.toLocaleString()}/mo</span>
                        </div>
                        <div className="flex items-baseline justify-between text-xs">
                          <span className="text-on-surface-variant">Beds Available</span>
                          <span className="font-bold text-secondary">
                            {aBeds} / {tBeds} vacant
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-border-subtle">
                        <button
                          type="button"
                          onClick={() => handlePromote(l)}
                          className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Boost</span>
                        </button>
                        <Link
                          href={`/pgs/${l.id}`}
                          className="py-2 px-3 rounded-xl border border-border-subtle text-xs font-bold text-on-surface hover:bg-surface-subtle"
                        >
                          Preview
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
