"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import {
  getCustomPGs,
  getPGInquiries,
  updatePGInquiryStatus,
  updateLivePGStatus,
  deleteLivePG,
  subscribeRealtime,
  type PGInquiry,
} from "@/lib/realtime-store";
import {
  Building2,
  Users,
  Eye,
  PlusCircle,
  Sparkles,
  Phone,
  MessageSquare,
  CheckCircle2,
  XCircle,
  Calendar,
  Trash2,
  Inbox,
  Check,
} from "lucide-react";

interface OwnerListing {
  id: string;
  name: string;
  area: string;
  price_from: number;
  available_beds: number;
  total_beds: number;
  status: "ACTIVE" | "PENDING" | "FULL";
  is_promoted: boolean;
  views: number;
  isCustom?: boolean;
}

const SAMPLE_OWNER_LISTINGS: OwnerListing[] = [
  {
    id: "pg-cyber-hub-1",
    name: "Stanza Living — Cyber Hub Haven",
    area: "Cyber City, DLF Phase 2",
    price_from: 11500,
    available_beds: 7,
    total_beds: 34,
    status: "ACTIVE",
    is_promoted: true,
    views: 1240,
  },
  {
    id: "pg-udyog-vihar-1",
    name: "Zolo Serene — Premium Co-Living",
    area: "Udyog Vihar Phase 4",
    price_from: 13200,
    available_beds: 9,
    total_beds: 42,
    status: "ACTIVE",
    is_promoted: false,
    views: 890,
  },
  {
    id: "pg-sector-22-1",
    name: "Urban Nest Luxury Men's PG",
    area: "Sector 22",
    price_from: 8500,
    available_beds: 9,
    total_beds: 44,
    status: "ACTIVE",
    is_promoted: false,
    views: 410,
  },
];

export default function OwnerDashboardPage() {
  const { user, role, isOwner, isAdmin, loginAsDemo } = useAuth();
  const [listings, setListings] = useState<OwnerListing[]>(SAMPLE_OWNER_LISTINGS);
  const [inquiries, setInquiries] = useState<PGInquiry[]>([]);
  const [inquiryFilter, setInquiryFilter] = useState<string>("ALL");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  useEffect(() => {
    let isMounted = true;

    async function loadOwnerData() {
      const customListings: OwnerListing[] = getCustomPGs().map((p) => ({
        id: p.id,
        name: p.name,
        area: p.area,
        price_from: p.price,
        available_beds: p.availableBeds ?? 6,
        total_beds: p.totalBeds ?? 15,
        status: (p.status || "ACTIVE") as "ACTIVE" | "PENDING" | "FULL",
        is_promoted: false,
        views: 45,
        isCustom: true,
      }));

      if (isMounted) {
        setInquiries(getPGInquiries());
      }

      try {
        const liveListings = await api.owner.getListings().catch(() => null);
        if (isMounted) {
          if (liveListings && liveListings.length > 0) {
            const apiMapped: OwnerListing[] = liveListings.map((l) => ({
              id: l.id,
              name: l.name,
              area: l.area,
              price_from: l.price_from,
              available_beds: l.room_types?.reduce((acc, rt) => acc + (rt.available_beds || 0), 0) || 5,
              total_beds: l.room_types?.reduce((acc, rt) => acc + (rt.total_beds || 0), 0) || 20,
              status: l.status as "ACTIVE" | "PENDING" | "FULL",
              is_promoted: false,
              views: 320,
            }));
            setListings([...customListings, ...apiMapped]);
          } else {
            setListings([...customListings, ...SAMPLE_OWNER_LISTINGS]);
          }
        }
      } catch {
        if (isMounted) {
          setListings([...customListings, ...SAMPLE_OWNER_LISTINGS]);
        }
      }
    }

    loadOwnerData();
    const unsub = subscribeRealtime((type) => {
      if (type === "pgs_updated" || type === "inquiries_updated") {
        loadOwnerData();
      }
    });

    return () => {
      isMounted = false;
      unsub();
    };
  }, []);

  const togglePromotion = (id: string) => {
    setListings((prev) =>
      prev.map((l) => (l.id === id ? { ...l, is_promoted: !l.is_promoted } : l))
    );
    showToast("Listing promotion updated! Featured badge is live.");
  };

  const handleToggleListingStatus = (l: OwnerListing) => {
    const nextStatus = l.status === "ACTIVE" ? "FULL" : "ACTIVE";
    setListings((prev) =>
      prev.map((item) => (item.id === l.id ? { ...item, status: nextStatus } : item))
    );
    if (l.isCustom) {
      updateLivePGStatus(l.id, nextStatus);
    }
    showToast(`"${l.name}" marked as ${nextStatus}.`);
  };

  const handleDeleteListing = (l: OwnerListing) => {
    setListings((prev) => prev.filter((item) => item.id !== l.id));
    if (l.isCustom) {
      deleteLivePG(l.id);
    }
    showToast(`Removed "${l.name}" from your active properties.`);
  };

  const handleInquiryStatus = (id: string, status: PGInquiry["status"]) => {
    const updated = updatePGInquiryStatus(id, status);
    setInquiries(updated);
    showToast(`Inquiry updated to "${status.replace("_", " ")}". Seeker notified!`);
  };

  if (!isOwner && !isAdmin) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center animate-fade-in">
        <div className="w-16 h-16 rounded-3xl bg-primary-fixed text-primary flex items-center justify-center mx-auto mb-4 border border-primary/20 shadow-xs">
          <Building2 className="w-8 h-8" />
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-fixed text-primary text-xs font-bold mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          PG Owner Portal
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-on-surface mb-2">
          PG Owner Dashboard Access Only
        </h1>
        <p className="text-sm text-on-surface-variant max-w-lg mx-auto leading-relaxed mb-6">
          This studio gives PG owners tools to list properties, manage bed availability, and respond to live user inquiries.
          {user && (
            <span className="block mt-2 text-xs font-semibold text-secondary">
              Currently signed in as: <strong>{user.name}</strong> ({role === "USER" ? "Seeker Mode" : role})
            </span>
          )}
        </p>

        <div className="p-6 rounded-3xl bg-pure-white border border-border-subtle shadow-lg flex flex-col gap-4 text-left max-w-md mx-auto">
          <div className="text-xs font-bold text-on-surface uppercase tracking-wider">
            Switch or Sign in as PG Owner:
          </div>

          <button
            type="button"
            onClick={() => loginAsDemo("owner")}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white font-bold text-xs shadow-md hover:shadow-lg transition-all flex items-center justify-between cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              <span>Enter as Rajesh Sharma (PG Owner Demo)</span>
            </div>
            <span className="font-bold">→</span>
          </button>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border-subtle">
            <Link
              href="/auth/login?role=owner&redirect=/owner/dashboard"
              className="py-2.5 px-3 rounded-xl border border-border-subtle hover:border-primary text-center text-xs font-bold text-on-surface hover:bg-surface-subtle transition-all"
            >
              Sign In as Owner
            </Link>
            <Link
              href="/auth/register?role=owner&redirect=/owner/dashboard"
              className="py-2.5 px-3 rounded-xl bg-surface-subtle hover:bg-primary-fixed/40 text-center text-xs font-bold text-primary transition-all"
            >
              Register as Owner
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const totalBeds = listings.reduce((s, l) => s + l.total_beds, 0);
  const availBeds = listings.reduce((s, l) => s + l.available_beds, 0);
  const newInquiriesCount = inquiries.filter((i) => i.status === "NEW").length;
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
              Verified Host
            </span>
          </div>
          <p className="text-sm text-on-surface-variant mt-1">
            List properties in Gurgaon and manage incoming seeker inquiries in real-time.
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
          <span className="text-xs font-semibold text-on-surface-variant">Total Properties</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-on-surface">{listings.length}</span>
            <Building2 className="w-5 h-5 text-primary" />
          </div>
          <span className="text-[11px] text-secondary font-semibold">
            {listings.filter((l) => l.status === "ACTIVE").length} Active · Live Synced
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-pure-white border border-border-subtle shadow-xs card-shine flex flex-col gap-1">
          <span className="text-xs font-semibold text-on-surface-variant">Available Beds</span>
          <div className="flex items-center justify-between mt-1">
            <span className="text-2xl font-black text-on-surface">
              {availBeds} / {totalBeds}
            </span>
            <Users className="w-5 h-5 text-secondary" />
          </div>
          <span className="text-[11px] text-on-surface-variant">
            {totalBeds > 0 ? Math.round(((totalBeds - availBeds) / totalBeds) * 100) : 0}% Occupancy
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-pure-white border border-border-subtle shadow-xs card-shine flex flex-col gap-1">
          <span className="text-xs font-semibold text-on-surface-variant">User Inquiries</span>
          <div className="flex items-center justify-between mt-1">
            <span className="text-2xl font-black text-primary">{inquiries.length}</span>
            <Inbox className="w-5 h-5 text-primary" />
          </div>
          <span className="text-[11px] text-secondary font-bold">
            {newInquiriesCount} New awaiting action
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-pure-white border border-border-subtle shadow-xs card-shine flex flex-col gap-1">
          <span className="text-xs font-semibold text-on-surface-variant">Listing Views (30d)</span>
          <div className="flex items-center justify-between mt-1">
            <span className="text-2xl font-black text-on-surface">
              {listings.reduce((s, l) => s + l.views, 0).toLocaleString()}
            </span>
            <Eye className="w-5 h-5 text-tertiary" />
          </div>
          <span className="text-[11px] text-on-surface-variant">Gurgaon NCR Marketplace</span>
        </div>
      </div>

      {/* USER INQUIRIES MANAGEMENT SECTION */}
      <div className="flex flex-col gap-4 mb-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-on-surface flex items-center gap-2">
              <Inbox className="w-5 h-5 text-primary" />
              <span>User Inquiries &amp; Visit Requests</span>
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Accept inquiries, schedule PG visits, or reply in live chat
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "ALL", label: "All" },
              { id: "NEW", label: "New" },
              { id: "VISIT_SCHEDULED", label: "Visit Scheduled" },
              { id: "ACCEPTED", label: "Accepted" },
              { id: "CONTACTED", label: "Contacted" },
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
                      <h3 className="font-black text-base text-on-surface">{inq.seekerName}</h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                          inq.status === "NEW"
                            ? "bg-primary-fixed text-primary"
                            : inq.status === "ACCEPTED"
                            ? "bg-secondary-fixed text-on-secondary-fixed"
                            : inq.status === "VISIT_SCHEDULED"
                            ? "bg-tertiary-fixed text-tertiary"
                            : inq.status === "DECLINED"
                            ? "bg-rose-500/15 text-accent-rose"
                            : "bg-surface-subtle text-on-surface-variant"
                        }`}
                      >
                        {inq.status.replace("_", " ")}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-primary mt-0.5">{inq.pgName}</div>
                  </div>
                  <a
                    href={`tel:${inq.seekerPhone}`}
                    className="p-2 rounded-xl bg-surface-subtle border border-border-subtle hover:border-primary text-on-surface transition-colors"
                    title={`Call ${inq.seekerPhone}`}
                  >
                    <Phone className="w-4 h-4" />
                  </a>
                </div>

                <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-on-surface-variant mb-3">
                  <span className="px-2 py-0.5 rounded-md bg-surface-subtle border border-border-subtle">
                    🛏 {inq.sharingType}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-surface-subtle border border-border-subtle">
                    📅 Move-in: {inq.moveInDate}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-surface-subtle border border-border-subtle">
                    📞 {inq.seekerPhone}
                  </span>
                </div>

                <p className="text-xs text-on-surface bg-surface-subtle p-3 rounded-xl border border-border-subtle leading-relaxed">
                  &ldquo;{inq.message}&rdquo;
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => handleInquiryStatus(inq.id, "ACCEPTED")}
                  className="px-3 py-1.5 rounded-xl bg-secondary-fixed hover:bg-secondary text-on-secondary-fixed hover:text-white text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Accept</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleInquiryStatus(inq.id, "VISIT_SCHEDULED")}
                  className="px-3 py-1.5 rounded-xl bg-tertiary-fixed hover:bg-tertiary text-tertiary hover:text-white text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Schedule Visit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleInquiryStatus(inq.id, "CONTACTED")}
                  className="px-3 py-1.5 rounded-xl bg-surface-subtle hover:bg-surface-muted text-on-surface text-xs font-bold inline-flex items-center gap-1 border border-border-subtle transition-colors cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Contacted</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleInquiryStatus(inq.id, "DECLINED")}
                  className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-accent-rose text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Decline</span>
                </button>
                <Link
                  href={`/messages?to=${encodeURIComponent(inq.seekerId)}&name=${encodeURIComponent(inq.seekerName)}&type=roommate&subtitle=${encodeURIComponent(`Inquiry: ${inq.pgName}`)}`}
                  className="ml-auto px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Reply in Chat</span>
                </Link>
              </div>
            </div>
          ))}

          {filteredInquiries.length === 0 && (
            <div className="col-span-full py-12 text-center bg-pure-white rounded-2xl border border-border-subtle">
              <Inbox className="w-10 h-10 text-outline mx-auto mb-2" />
              <p className="text-sm font-bold text-on-surface">No inquiries in this filter</p>
              <p className="text-xs text-on-surface-variant mt-1">
                New tenant inquiries from PG detail pages appear here automatically.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* MY LISTINGS SECTION */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black text-on-surface">My Listed PG Properties</h2>
          <Link href="/list-your-pg" className="text-xs font-bold text-primary hover:underline">
            + Add Property
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {listings.map((l) => (
            <div
              key={l.id}
              className="bg-pure-white rounded-3xl border border-border-subtle p-5 shadow-xs card-shine flex flex-col justify-between gap-4"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleListingStatus(l)}
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full cursor-pointer ${
                      l.status === "ACTIVE"
                        ? "bg-secondary-fixed text-on-secondary-fixed"
                        : "bg-tertiary-fixed text-tertiary"
                    }`}
                    title="Click to toggle ACTIVE / FULL"
                  >
                    {l.status} (Toggle)
                  </button>
                  <div className="flex items-center gap-1.5">
                    {l.is_promoted && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-primary-fixed text-primary">
                        <Sparkles className="w-3 h-3" />
                        Featured
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteListing(l)}
                      className="p-1.5 rounded-lg text-on-surface-variant hover:text-accent-rose hover:bg-rose-500/10 transition-colors cursor-pointer"
                      title="Delete Listing"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="font-extrabold text-base text-on-surface">{l.name}</h3>
                <span className="text-xs text-on-surface-variant">{l.area}</span>

                <div className="flex items-baseline justify-between pt-2 border-t border-border-subtle text-xs">
                  <span className="text-on-surface-variant">Starting Price</span>
                  <span className="font-black text-primary">₹{l.price_from.toLocaleString()}/mo</span>
                </div>
                <div className="flex items-baseline justify-between text-xs">
                  <span className="text-on-surface-variant">Available Beds</span>
                  <span className="font-bold text-secondary">
                    {l.available_beds} of {l.total_beds} vacant
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => togglePromotion(l.id)}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    l.is_promoted
                      ? "bg-surface-subtle text-on-surface border border-border-subtle"
                      : "bg-gradient-to-r from-primary to-primary-container text-white shadow-xs"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{l.is_promoted ? "Featured ✓" : "Boost"}</span>
                </button>
                <Link
                  href={`/pgs/${l.id}`}
                  className="py-2 px-3 rounded-xl border border-border-subtle text-xs font-bold text-on-surface hover:bg-surface-subtle"
                >
                  Preview
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
