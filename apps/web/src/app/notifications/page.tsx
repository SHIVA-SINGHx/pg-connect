"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { api, type NotificationRead } from "@/lib/api";
import { subscribeRealtime } from "@/lib/realtime-store";
import {
  Bell,
  CheckCircle2,
  Users,
  MessageSquare,
  Home,
  CheckCheck,
  Clock,
  ArrowRight,
  Inbox,
} from "lucide-react";

export default function NotificationsPage() {
  const { isAuthenticated, isOwner, setUnreadCount } = useAuth();
  const [notifications, setNotifications] = useState<NotificationRead[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread" | "requests">("all");

  const loadNotifications = async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    try {
      const list = await api.notifications.list({ limit: 50 });
      setNotifications(list || []);
      setUnreadCount((list || []).filter((n) => !n.read_at).length);
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
    const unsub = subscribeRealtime(() => loadNotifications());
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  const markAllRead = async () => {
    try {
      await api.notifications.markAllRead();
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, read_at: n.read_at || new Date().toISOString() }))
      );
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const markSingleRead = async (id: string, alreadyRead: boolean) => {
    if (alreadyRead) return;
    try {
      await api.notifications.markRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read_at: new Date().toISOString() } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center animate-fade-in">
        <div className="bg-pure-white rounded-3xl border border-border-subtle p-8 shadow-lg">
          <Bell className="w-10 h-10 text-primary mx-auto mb-3" />
          <h1 className="text-xl font-black text-on-surface mb-2">Sign In for Notifications</h1>
          <p className="text-xs text-on-surface-variant mb-6">
            Receive real alerts when someone connects, messages, or submits a PG inquiry.
          </p>
          <Link
            href="/auth/login?redirect=/notifications"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold"
          >
            Sign In →
          </Link>
        </div>
      </div>
    );
  }

  const filtered = notifications.filter((n) => {
    if (filter === "unread") return !n.read_at;
    if (filter === "requests") {
      return n.type === "CONNECTION_REQUEST" || n.type === "INTEREST_RECEIVED";
    }
    return true;
  });

  const getIcon = (type: NotificationRead["type"]) => {
    switch (type) {
      case "CONNECTION_REQUEST":
      case "CONNECTION_ACCEPTED":
        return <Users className="w-5 h-5 text-primary" />;
      case "NEW_MESSAGE":
        return <MessageSquare className="w-5 h-5 text-secondary" />;
      case "INTEREST_RECEIVED":
        return <Inbox className="w-5 h-5 text-primary" />;
      case "LISTING_APPROVED":
        return <Home className="w-5 h-5 text-tertiary" />;
      default:
        return <Bell className="w-5 h-5 text-primary" />;
    }
  };

  const getHref = (n: NotificationRead) => {
    if (n.type === "CONNECTION_REQUEST" || n.type === "CONNECTION_ACCEPTED") return "/roommates";
    if (n.type === "NEW_MESSAGE") {
      return n.resource_id ? `/messages?convId=${n.resource_id}` : "/messages";
    }
    if (n.type === "INTEREST_RECEIVED") {
      return isOwner ? "/owner/dashboard" : "/pgs";
    }
    return "/pgs";
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border-subtle">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-on-surface tracking-tight">
            Notifications Feed
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Real PostgreSQL alerts for connections, inquiries, and messages.
          </p>
        </div>
        <button
          onClick={markAllRead}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-subtle hover:bg-surface-muted text-xs font-bold text-on-surface border border-border-subtle cursor-pointer self-start"
        >
          <CheckCheck className="w-4 h-4 text-primary" />
          <span>Mark all as read</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-2 my-6">
        {(
          [
            { key: "all", label: "All" },
            { key: "unread", label: "Unread" },
            { key: "requests", label: "Requests & Inquiries" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
              filter === tab.key
                ? "bg-primary text-white shadow-xs"
                : "bg-surface-subtle text-on-surface-variant border border-border-subtle"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 bg-pure-white rounded-3xl border border-border-subtle">
          <CheckCircle2 className="w-10 h-10 text-secondary mx-auto mb-2" />
          <p className="text-sm font-bold text-on-surface">You are all caught up!</p>
          <p className="text-xs text-on-surface-variant">No notifications yet.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((item) => {
            const isRead = Boolean(item.read_at);
            return (
              <div
                key={item.id}
                onClick={() => markSingleRead(item.id, isRead)}
                className={`flex items-start gap-4 p-4 rounded-2xl border transition-all cursor-pointer ${
                  isRead
                    ? "bg-pure-white border-border-subtle hover:border-primary/40"
                    : "bg-primary-fixed/40 border-primary/30 shadow-xs"
                }`}
              >
                <div className="p-2.5 rounded-xl bg-pure-white border border-border-subtle shrink-0">
                  {getIcon(item.type)}
                </div>
                <div className="flex-1 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-on-surface">{item.title}</span>
                    <div className="flex items-center gap-1.5 text-[11px] text-on-surface-variant shrink-0">
                      <Clock className="w-3 h-3" />
                      <span>
                        {new Date(item.created_at).toLocaleDateString([], {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-on-surface-variant leading-relaxed">{item.body}</p>
                  <div className="pt-2">
                    <Link
                      href={getHref(item)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                    >
                      <span>Open</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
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
