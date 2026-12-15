"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { api, type PGListingRead, type ReportRead } from "@/lib/api";
import {
  ShieldCheck,
  CheckCircle2,
  Building2,
  MapPin,
  Check,
  X,
} from "lucide-react";

export default function AdminModerationPage() {
  const { isAdmin } = useAuth();
  const [pendingListings, setPendingListings] = useState<PGListingRead[]>([]);
  const [reports, setReports] = useState<ReportRead[]>([]);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadAdminData() {
      if (!isAdmin) {
        setLoading(false);
        return;
      }
      try {
        const [liveListings, liveReports] = await Promise.all([
          api.admin.getPendingListings().catch(() => []),
          api.admin.getReports().catch(() => []),
        ]);
        if (active) {
          setPendingListings(liveListings || []);
          setReports(liveReports || []);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadAdminData();
    return () => {
      active = false;
    };
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <ShieldCheck className="w-12 h-12 text-primary mx-auto mb-3" />
        <h1 className="text-xl font-black text-on-surface">Admin Access Required</h1>
        <p className="text-xs text-on-surface-variant mt-1">
          Only ADMIN users can access moderation queues.
        </p>
      </div>
    );
  }

  const approveListing = async (id: string, name: string) => {
    try {
      await api.admin.approveListing(id);
      setPendingListings((prev) => prev.filter((l) => l.id !== id));
      setActionMessage(`Approved "${name}" in PostgreSQL.`);
    } catch {
      // ignore
    }
  };

  const rejectListing = async (id: string, name: string) => {
    try {
      await api.admin.rejectListing(id, "Rejected by admin moderation.");
      setPendingListings((prev) => prev.filter((l) => l.id !== id));
      setActionMessage(`Rejected "${name}".`);
    } catch {
      // ignore
    }
  };

  const resolveReport = async (id: string) => {
    try {
      await api.admin.resolveReport(id);
      setReports((prev) =>
        prev.map((r) => (r.id === id ? { ...r, resolved_at: new Date().toISOString() } : r))
      );
      setActionMessage("Report resolved.");
    } catch {
      // ignore
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border-subtle">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-on-surface">Admin Moderation Center</h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Live moderation queue backed by Supabase PostgreSQL.
          </p>
        </div>
      </div>

      {actionMessage && (
        <div className="my-6 p-4 rounded-xl bg-secondary-fixed text-on-secondary-fixed text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{actionMessage}</span>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-xs text-on-surface-variant">Loading moderation queue...</div>
      ) : (
        <div className="my-8 space-y-8">
          <div>
            <h2 className="text-lg font-bold text-on-surface mb-4 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary" />
              <span>Pending Listings ({pendingListings.length})</span>
            </h2>
            {pendingListings.length === 0 ? (
              <div className="p-8 bg-pure-white rounded-2xl border border-border-subtle text-center text-xs text-on-surface-variant">
                No pending listings awaiting review.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pendingListings.map((l) => (
                  <div key={l.id} className="bg-pure-white rounded-2xl border border-border-subtle p-5 flex flex-col gap-3">
                    <div className="font-bold text-base text-on-surface">{l.name}</div>
                    <div className="text-xs text-on-surface-variant flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {l.area} · ₹{l.price_from.toLocaleString()}/mo
                    </div>
                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={() => approveListing(l.id, l.name)}
                        className="flex-1 py-2 rounded-xl bg-secondary text-white text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => rejectListing(l.id, l.name)}
                        className="flex-1 py-2 rounded-xl bg-rose-500/10 text-accent-rose text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="text-lg font-bold text-on-surface mb-4">Community Reports ({reports.length})</h2>
            {reports.length === 0 ? (
              <div className="p-8 bg-pure-white rounded-2xl border border-border-subtle text-center text-xs text-on-surface-variant">
                No community reports filed.
              </div>
            ) : (
              <div className="space-y-3">
                {reports.map((r) => (
                  <div key={r.id} className="bg-pure-white rounded-2xl border border-border-subtle p-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-bold text-primary">{r.reason}</div>
                      <p className="text-xs text-on-surface-variant mt-1">{r.details || "No details"}</p>
                    </div>
                    {!r.resolved_at && (
                      <button
                        onClick={() => resolveReport(r.id)}
                        className="px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-bold cursor-pointer"
                      >
                        Resolve
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
