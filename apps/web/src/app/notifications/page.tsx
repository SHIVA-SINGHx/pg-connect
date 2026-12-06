"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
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
  Flame,
} from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import {
  getLiveNotifications,
  markAllLiveNotificationsRead,
  markLiveNotificationRead,
  subscribeRealtime,
  type LiveNotification,
} from "@/lib/realtime-store";

export default function NotificationsPage() {
  const { user, setUnreadCount } = useAuth();
  const [notifications, setNotifications] = useState<LiveNotification[]>([]);
  const [filter, setFilter] = useState<"all" | "unread" | "requests">("all");

  useEffect(() => {
    const syncNotifications = async () => {
      const localList = getLiveNotifications().filter(
        (n) => !user || !n.targetRole || n.targetRole === "ALL" || n.targetRole === user.role
      );
      setNotifications(localList);

      try {
        const liveNotifs = await api.notifications.list();
        if (liveNotifs && liveNotifs.length > 0) {
          const mapped: LiveNotification[] = liveNotifs.map((n) => ({
            id: n.id,
            type: (n.type as LiveNotification["type"]) || "NEW_MESSAGE",
            targetRole: "ALL",
            title: n.title,
            body: n.body,
            created_at: new Date(n.created_at).toLocaleDateString([], { month: "short", day: "numeric" }),
            timestamp: new Date(n.created_at).getTime(),
            read: Boolean(n.read_at),
            action_href: n.type === "CONNECTION_REQUEST" ? "/roommates" : "/messages",
            action_label: n.type === "CONNECTION_REQUEST" ? "View Connection" : "Open",
          }));
          const merged = [...localList, ...mapped];
          setNotifications(merged);
          setUnreadCount(merged.filter((n) => !n.read).length);
          return;
        }
      } catch {
        // Offline / local sync
      }

      setUnreadCount(localList.filter((n) => !n.read).length);
    };

    syncNotifications();
    return subscribeRealtime((type) => {
      if (
        type === "notifications_updated" ||
        type === "inquiries_updated" ||
        type === "connections_updated"
      ) {
        syncNotifications();
      }
    });
  }, [user, setUnreadCount]);

  const markAllRead = async () => {
    markAllLiveNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
    api.notifications.markAllRead().catch(() => {});
  };

  const markSingleRead = async (id: string) => {
    markLiveNotificationRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    if (!id.startsWith("notif-")) {
      api.notifications.markRead(id).catch(() => {});
    }
  };

  const filtered = notifications.filter((n) => {
    if (filter === "unread") return !n.read;
    if (filter === "requests") {
      return n.type === "CONNECTION_REQUEST" || n.type === "PG_INQUIRY";
    }
    return true;
  });

  const getIcon = (type: LiveNotification["type"]) => {
    switch (type) {
      case "CONNECTION_REQUEST":
      case "CONNECTION_ACCEPTED":
        return <Users className="w-5 h-5 text-primary" />;
      case "NEW_MESSAGE":
        return <MessageSquare className="w-5 h-5 text-secondary" />;
      case "PG_INQUIRY":
        return <Inbox className="w-5 h-5 text-primary" />;
      case "PG_INTEREST":
        return <Flame className="w-5 h-5 text-amber-500" />;
      case "LISTING_APPROVED":
        return <Home className="w-5 h-5 text-tertiary" />;
      default:
        return <Bell className="w-5 h-5 text-primary" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border-subtle">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-on-surface tracking-tight">
            Notifications Feed
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Real-time alerts for connections, PG inquiries, and chat messages.
          </p>
        </div>
        <button
          onClick={markAllRead}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-subtle hover:bg-surface-muted text-xs font-bold text-on-surface transition-colors self-start border border-border-subtle cursor-pointer"
        >
          <CheckCheck className="w-4 h-4 text-primary" />
          <span>Mark all as read</span>
        </button>
      </div>

      {/* Filter Tabs */}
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
                : "bg-surface-subtle text-on-surface-variant hover:text-on-surface border border-border-subtle"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="flex flex-col gap-3">
        {filtered.length === 0 ? (
          <div className="text-center py-12 bg-pure-white rounded-3xl border border-border-subtle">
            <CheckCircle2 className="w-10 h-10 text-secondary mx-auto mb-2" />
            <p className="text-sm font-bold text-on-surface">You are all caught up!</p>
            <p className="text-xs text-on-surface-variant">No notifications in this filter.</p>
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              onClick={() => markSingleRead(item.id)}
              className={`flex items-start gap-4 p-4 rounded-2xl border transition-all cursor-pointer ${
                item.read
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
                    <span>{item.created_at}</span>
                  </div>
                </div>
                <p className="text-xs text-on-surface-variant leading-relaxed">{item.body}</p>

                {item.action_href && (
                  <div className="pt-2">
                    <Link
                      href={item.action_href}
                      className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                    >
                      <span>{item.action_label}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
