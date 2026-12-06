"use client";

// Real-time synchronization store using BroadcastChannel + localStorage + CustomEvents
// Ensures instant cross-tab and in-app updates for PGs, Roommates, Interested Seekers,
// Owner Inquiries, Connections, Notifications, and Chat Messages.

export interface LivePGItem {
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
  ownerId?: string;
  ownerName?: string;
  status?: "ACTIVE" | "PENDING" | "FULL";
  availableBeds?: number;
  totalBeds?: number;
  createdAt?: number;
}

export interface LiveRoommateItem {
  id: string;
  name: string;
  age: number;
  gender: "Male" | "Female";
  profession: string;
  company: string;
  targetArea: string;
  budgetMin: number;
  budgetMax: number;
  moveInDate: string;
  matchScore: number;
  matchReasons: string[];
  diet: string;
  sleepSchedule: string;
  workMode: string;
  smoking: string;
  avatar: string;
  bio: string;
  isNew?: boolean;
  updatedAt?: number;
}

export interface PGInterestedSeeker {
  id: string;
  pgId: string;
  pgName: string;
  userId: string;
  userName: string;
  avatar: string;
  profession: string;
  company: string;
  budget: number;
  moveInDate: string;
  diet: string;
  vibe: string;
  note: string;
  createdAt: number;
}

export interface PGInquiry {
  id: string;
  pgId: string;
  pgName: string;
  ownerId: string;
  seekerId: string;
  seekerName: string;
  seekerPhone: string;
  seekerEmail: string;
  sharingType: string;
  moveInDate: string;
  message: string;
  status: "NEW" | "CONTACTED" | "VISIT_SCHEDULED" | "ACCEPTED" | "DECLINED";
  createdAt: number;
}

export interface LiveNotification {
  id: string;
  type: "CONNECTION_REQUEST" | "CONNECTION_ACCEPTED" | "NEW_MESSAGE" | "LISTING_APPROVED" | "PG_INQUIRY" | "PG_INTEREST";
  targetRole?: "USER" | "PG_OWNER" | "ALL";
  title: string;
  body: string;
  created_at: string;
  timestamp: number;
  read: boolean;
  action_href?: string;
  action_label?: string;
}

export interface LiveMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole?: string;
  text: string;
  time: string;
  timestamp: number;
  status: "sent" | "delivered" | "read";
}

export interface LiveConversation {
  id: string;
  participantIds: string[];
  name: string;
  type: "roommate" | "owner";
  subtitle: string;
  avatar: string;
  lastMessage: string;
  time: string;
  unreadCount: number;
  updatedAt: number;
}

const KEYS = {
  PGS: "pgconnect_live_pgs_v1",
  ROOMMATES: "pgconnect_live_roommates_v1",
  CONVERSATIONS: "pgconnect_live_conversations_v1",
  MESSAGES: "pgconnect_live_messages_v1",
  PG_INTERESTS: "pgconnect_pg_interests_v1",
  CONNECTIONS: "pgconnect_seeker_connections_v1",
  INQUIRIES: "pgconnect_owner_inquiries_v1",
  NOTIFICATIONS: "pgconnect_live_notifications_v1",
};

const CHANNEL_NAME = "pgconnect_realtime_channel_v1";

export type SyncEventType =
  | "pgs_updated"
  | "roommates_updated"
  | "messages_updated"
  | "pg_interests_updated"
  | "connections_updated"
  | "inquiries_updated"
  | "notifications_updated";

function emitSync(type: SyncEventType) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("pgconnect_realtime_update", { detail: { type } }));
  try {
    const bc = new BroadcastChannel(CHANNEL_NAME);
    bc.postMessage({ type, timestamp: Date.now() });
    bc.close();
  } catch {
    // Fallback handled by storage event
  }
}

export function subscribeRealtime(callback: (type: SyncEventType) => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleCustom = (e: Event) => {
    const customEvent = e as CustomEvent<{ type: SyncEventType }>;
    if (customEvent.detail?.type) {
      callback(customEvent.detail.type);
    }
  };

  const handleStorage = (e: StorageEvent) => {
    if (e.key === KEYS.PGS) callback("pgs_updated");
    else if (e.key === KEYS.ROOMMATES) callback("roommates_updated");
    else if (e.key === KEYS.CONVERSATIONS || e.key === KEYS.MESSAGES) callback("messages_updated");
    else if (e.key === KEYS.PG_INTERESTS) callback("pg_interests_updated");
    else if (e.key === KEYS.CONNECTIONS) callback("connections_updated");
    else if (e.key === KEYS.INQUIRIES) callback("inquiries_updated");
    else if (e.key === KEYS.NOTIFICATIONS) callback("notifications_updated");
  };

  let bc: BroadcastChannel | null = null;
  try {
    bc = new BroadcastChannel(CHANNEL_NAME);
    bc.onmessage = (e) => {
      if (e.data?.type) callback(e.data.type);
    };
  } catch {
    // Ignore if unsupported
  }

  window.addEventListener("pgconnect_realtime_update", handleCustom);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener("pgconnect_realtime_update", handleCustom);
    window.removeEventListener("storage", handleStorage);
    if (bc) bc.close();
  };
}

// --- PGs Store ---
export function getCustomPGs(): LivePGItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEYS.PGS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function publishLivePG(pg: LivePGItem) {
  if (typeof window === "undefined") return;
  const existing = getCustomPGs();
  const filtered = existing.filter((item) => item.id !== pg.id);
  const updated = [{ ...pg, createdAt: Date.now() }, ...filtered];
  localStorage.setItem(KEYS.PGS, JSON.stringify(updated));
  emitSync("pgs_updated");
}

export function updateLivePGStatus(pgId: string, status: "ACTIVE" | "PENDING" | "FULL") {
  if (typeof window === "undefined") return;
  const existing = getCustomPGs();
  const updated = existing.map((item) => (item.id === pgId ? { ...item, status } : item));
  localStorage.setItem(KEYS.PGS, JSON.stringify(updated));
  emitSync("pgs_updated");
}

export function deleteLivePG(pgId: string) {
  if (typeof window === "undefined") return;
  const existing = getCustomPGs();
  const updated = existing.filter((item) => item.id !== pgId);
  localStorage.setItem(KEYS.PGS, JSON.stringify(updated));
  emitSync("pgs_updated");
}

// --- Roommates Store ---
export function getCustomRoommates(): LiveRoommateItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEYS.ROOMMATES);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function upsertLiveRoommate(roommate: LiveRoommateItem) {
  if (typeof window === "undefined") return;
  const existing = getCustomRoommates();
  const filtered = existing.filter((r) => r.id !== roommate.id);
  const updated = [{ ...roommate, isNew: true, updatedAt: Date.now() }, ...filtered];
  localStorage.setItem(KEYS.ROOMMATES, JSON.stringify(updated));
  emitSync("roommates_updated");
}

export function removeLiveRoommate(id: string) {
  if (typeof window === "undefined") return;
  const existing = getCustomRoommates();
  const updated = existing.filter((r) => r.id !== id);
  localStorage.setItem(KEYS.ROOMMATES, JSON.stringify(updated));
  emitSync("roommates_updated");
}

// --- PG Interested Seekers Store (Who's interested in each PG!) ---
const DEFAULT_PG_INTERESTS: PGInterestedSeeker[] = [
  {
    id: "pg-cyber-hub-1__rm-1",
    pgId: "pg-cyber-hub-1",
    pgName: "Stanza Living — Cyber Hub Haven",
    userId: "rm-1",
    userName: "Aman Sharma",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
    profession: "Software Engineer",
    company: "Zomato @ Cyber City",
    budget: 12000,
    moveInDate: "Immediate",
    diet: "Vegetarian",
    vibe: "Early Bird · Badminton",
    note: "Looking for someone to share a Twin room here!",
    createdAt: Date.now() - 7200000,
  },
  {
    id: "pg-cyber-hub-1__rm-5",
    pgId: "pg-cyber-hub-1",
    pgName: "Stanza Living — Cyber Hub Haven",
    userId: "rm-5",
    userName: "Kabir Malhotra",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80",
    profession: "Product Analyst",
    company: "BCG Gurgaon",
    budget: 13500,
    moveInDate: "1st Next Month",
    diet: "Non-Veg",
    vibe: "Gym · Chill · Coffee",
    note: "Visiting tomorrow 5 PM — ping me if you want to split twin sharing!",
    createdAt: Date.now() - 3600000,
  },
  {
    id: "pg-sector-22-1__rm-3",
    pgId: "pg-sector-22-1",
    pgName: "Urban Nest Luxury Men's PG",
    userId: "rm-3",
    userName: "Rohan Kapoor",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
    profession: "Financial Analyst",
    company: "Deloitte",
    budget: 9500,
    moveInDate: "Immediate",
    diet: "Non-Vegetarian",
    vibe: "Fitness · Clean",
    note: "Checking out twin rooms in Sector 22 this weekend.",
    createdAt: Date.now() - 10800000,
  },
  {
    id: "pg-udyog-vihar-1__rm-2",
    pgId: "pg-udyog-vihar-1",
    pgName: "Zolo Serene — Premium Co-Living",
    userId: "rm-2",
    userName: "Pooja Verma",
    avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80",
    profession: "Product Designer",
    company: "MakeMyTrip",
    budget: 14000,
    moveInDate: "Next 10 Days",
    diet: "Vegetarian",
    vibe: "WFH · Aesthetic",
    note: "Interested in Twin sharing with a fellow designer/tech girlie!",
    createdAt: Date.now() - 5400000,
  },
  {
    id: "pg-udyog-vihar-1__rm-4",
    pgId: "pg-udyog-vihar-1",
    pgName: "Zolo Serene — Premium Co-Living",
    userId: "rm-4",
    userName: "Sneha Nair",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80",
    profession: "Frontend Developer",
    company: "Paytm",
    budget: 13000,
    moveInDate: "Immediate",
    diet: "Vegetarian",
    vibe: "Hybrid · Chill",
    note: "Moving from Bangalore, would love to connect before booking!",
    createdAt: Date.now() - 4200000,
  },
  {
    id: "pg-dlf-phase-3-1__rm-1",
    pgId: "pg-dlf-phase-3-1",
    pgName: "Housr Coliving DLF Phase 3",
    userId: "rm-1",
    userName: "Aman Sharma",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
    profession: "Software Engineer",
    company: "Zomato",
    budget: 16000,
    moveInDate: "Immediate",
    diet: "Vegetarian",
    vibe: "Gaming Zone · Tech",
    note: "Love the gaming lounge here — open to twin studio partner!",
    createdAt: Date.now() - 8000000,
  },
];

export function getPGInterests(pgId?: string): PGInterestedSeeker[] {
  if (typeof window === "undefined") {
    return pgId ? DEFAULT_PG_INTERESTS.filter((i) => i.pgId === pgId) : DEFAULT_PG_INTERESTS;
  }
  try {
    const raw = localStorage.getItem(KEYS.PG_INTERESTS);
    const list: PGInterestedSeeker[] = raw ? JSON.parse(raw) : DEFAULT_PG_INTERESTS;
    if (!raw) {
      localStorage.setItem(KEYS.PG_INTERESTS, JSON.stringify(DEFAULT_PG_INTERESTS));
    }
    return pgId ? list.filter((i) => i.pgId === pgId) : list;
  } catch {
    return pgId ? DEFAULT_PG_INTERESTS.filter((i) => i.pgId === pgId) : DEFAULT_PG_INTERESTS;
  }
}

export function togglePGInterest(
  pgId: string,
  pgName: string,
  seeker: {
    userId: string;
    userName: string;
    avatar?: string;
    profession?: string;
    company?: string;
    budget?: number;
    moveInDate?: string;
    diet?: string;
    vibe?: string;
    note?: string;
  }
): boolean {
  if (typeof window === "undefined") return false;
  const all = getPGInterests();
  const key = `${pgId}__${seeker.userId}`;
  const exists = all.some((item) => item.id === key || (item.pgId === pgId && item.userId === seeker.userId));

  let updated: PGInterestedSeeker[];
  if (exists) {
    updated = all.filter((item) => !(item.pgId === pgId && item.userId === seeker.userId));
  } else {
    const entry: PGInterestedSeeker = {
      id: key,
      pgId,
      pgName,
      userId: seeker.userId,
      userName: seeker.userName,
      avatar:
        seeker.avatar ||
        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
      profession: seeker.profession || "Working Professional",
      company: seeker.company || "Gurgaon NCR",
      budget: seeker.budget || 12000,
      moveInDate: seeker.moveInDate || "Immediate",
      diet: seeker.diet || "Vegetarian",
      vibe: seeker.vibe || "Verified Seeker",
      note: seeker.note || `Interested in ${pgName} — open to teaming up!`,
      createdAt: Date.now(),
    };
    updated = [entry, ...all];

    pushLiveNotification({
      id: `notif-int-${Date.now()}`,
      type: "PG_INTEREST",
      targetRole: "USER",
      title: `You're marked interested in ${pgName}`,
      body: "Other seekers looking at this PG can now see you and send a connection request.",
      created_at: "Just now",
      timestamp: Date.now(),
      read: false,
      action_href: `/pgs/${pgId}`,
      action_label: "See Interested Seekers",
    });
  }

  localStorage.setItem(KEYS.PG_INTERESTS, JSON.stringify(updated));
  emitSync("pg_interests_updated");
  return !exists;
}

// --- Seeker Connections Store ---
export type ConnectionState = "PENDING" | "CONNECTED";

export function getConnectionMap(): Record<string, ConnectionState> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(KEYS.CONNECTIONS);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function sendSeekerConnection(targetUserId: string, targetName: string, contextPgName?: string): ConnectionState {
  if (typeof window === "undefined") return "PENDING";
  const map = getConnectionMap();
  const nextState: ConnectionState = map[targetUserId] ? map[targetUserId] : "PENDING";
  if (!map[targetUserId]) {
    map[targetUserId] = "PENDING";
    localStorage.setItem(KEYS.CONNECTIONS, JSON.stringify(map));
    emitSync("connections_updated");

    pushLiveNotification({
      id: `notif-conn-${Date.now()}`,
      type: "CONNECTION_REQUEST",
      targetRole: "USER",
      title: `Connection Request Sent to ${targetName}`,
      body: contextPgName
        ? `Sent connection for "${contextPgName}". Jump into chat to coordinate your visit!`
        : `Sent roommate connection request to ${targetName}.`,
      created_at: "Just now",
      timestamp: Date.now(),
      read: false,
      action_href: `/messages?to=${targetUserId}&name=${encodeURIComponent(targetName)}&type=roommate`,
      action_label: "Start Conversation",
    });
  }
  return nextState;
}

// --- PG Owner Inquiries Store ---
const DEFAULT_INQUIRIES: PGInquiry[] = [
  {
    id: "inq-1",
    pgId: "pg-cyber-hub-1",
    pgName: "Stanza Living — Cyber Hub Haven",
    ownerId: "demo-owner-rajesh",
    seekerId: "rm-3",
    seekerName: "Rohan Kapoor",
    seekerPhone: "+91 98112 99887",
    seekerEmail: "rohan.k@pgconnect.local",
    sharingType: "Single Room",
    moveInDate: "Immediate",
    message: "Hi! Is a single balcony room available from next week? Can visit today at 5 PM.",
    status: "NEW",
    createdAt: Date.now() - 1800000,
  },
  {
    id: "inq-2",
    pgId: "pg-udyog-vihar-1",
    pgName: "Zolo Serene — Premium Co-Living",
    ownerId: "demo-owner-rajesh",
    seekerId: "rm-4",
    seekerName: "Sneha Nair",
    seekerPhone: "+91 98774 22119",
    seekerEmail: "sneha.n@pgconnect.local",
    sharingType: "Twin Sharing",
    moveInDate: "1st Next Month",
    message: "Looking for twin sharing with veg meals included. Scheduled visit for Saturday.",
    status: "VISIT_SCHEDULED",
    createdAt: Date.now() - 86400000,
  },
  {
    id: "inq-3",
    pgId: "pg-sector-22-1",
    pgName: "Urban Nest Luxury Men's PG",
    ownerId: "demo-owner-rajesh",
    seekerId: "rm-1",
    seekerName: "Aman Sharma",
    seekerPhone: "+91 99551 33442",
    seekerEmail: "aman.s@pgconnect.local",
    sharingType: "Twin Sharing",
    moveInDate: "Immediate",
    message: "Do you have high-speed fiber WiFi & power backup for hybrid WFH?",
    status: "CONTACTED",
    createdAt: Date.now() - 172800000,
  },
];

export function getPGInquiries(): PGInquiry[] {
  if (typeof window === "undefined") return DEFAULT_INQUIRIES;
  try {
    const raw = localStorage.getItem(KEYS.INQUIRIES);
    if (!raw) {
      localStorage.setItem(KEYS.INQUIRIES, JSON.stringify(DEFAULT_INQUIRIES));
      return DEFAULT_INQUIRIES;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_INQUIRIES;
  }
}

export function submitPGInquiry(inquiry: Omit<PGInquiry, "id" | "status" | "createdAt">): PGInquiry {
  const newInquiry: PGInquiry = {
    ...inquiry,
    id: `inq-${Date.now()}`,
    status: "NEW",
    createdAt: Date.now(),
  };
  if (typeof window !== "undefined") {
    const current = getPGInquiries();
    const updated = [newInquiry, ...current];
    localStorage.setItem(KEYS.INQUIRIES, JSON.stringify(updated));
    emitSync("inquiries_updated");

    pushLiveNotification({
      id: `notif-inq-${Date.now()}`,
      type: "PG_INQUIRY",
      targetRole: "PG_OWNER",
      title: `New Tenant Inquiry for ${inquiry.pgName}`,
      body: `${inquiry.seekerName} (${inquiry.sharingType}) wants to connect: "${inquiry.message}"`,
      created_at: "Just now",
      timestamp: Date.now(),
      read: false,
      action_href: "/owner/dashboard",
      action_label: "Manage Inquiry",
    });
  }
  return newInquiry;
}

export function updatePGInquiryStatus(
  inquiryId: string,
  status: PGInquiry["status"]
): PGInquiry[] {
  if (typeof window === "undefined") return DEFAULT_INQUIRIES;
  const current = getPGInquiries();
  const target = current.find((i) => i.id === inquiryId);
  const updated = current.map((i) => (i.id === inquiryId ? { ...i, status } : i));
  localStorage.setItem(KEYS.INQUIRIES, JSON.stringify(updated));
  emitSync("inquiries_updated");

  if (target) {
    pushLiveNotification({
      id: `notif-inq-upd-${Date.now()}`,
      type: "PG_INQUIRY",
      targetRole: "USER",
      title: `Inquiry Update: ${target.pgName}`,
      body: `Owner marked your inquiry as "${status.replace("_", " ")}".`,
      created_at: "Just now",
      timestamp: Date.now(),
      read: false,
      action_href: `/messages?to=${target.ownerId}&name=${encodeURIComponent("PG Owner")}&type=owner`,
      action_label: "Open Chat",
    });
  }
  return updated;
}

// --- Notifications Store ---
const DEFAULT_NOTIFICATIONS: LiveNotification[] = [
  {
    id: "notif-1",
    type: "CONNECTION_REQUEST",
    targetRole: "USER",
    title: "New Roommate Connection Request",
    body: "Priya Sen sent you a connection request. She is looking for a 2-sharing PG in Cyber City.",
    created_at: "10 mins ago",
    timestamp: Date.now() - 600000,
    read: false,
    action_href: "/roommates",
    action_label: "View & Connect",
  },
  {
    id: "notif-2",
    type: "NEW_MESSAGE",
    targetRole: "ALL",
    title: "New Message from Aman Sharma",
    body: "Hey! Did you check out the 2BHK in DLF Phase 3? It has power backup.",
    created_at: "1 hour ago",
    timestamp: Date.now() - 3600000,
    read: false,
    action_href: "/messages",
    action_label: "Reply in Chat",
  },
  {
    id: "notif-3",
    type: "PG_INQUIRY",
    targetRole: "PG_OWNER",
    title: "New Inquiry from Rohan Kapoor",
    body: "Interested in Single Room at Stanza Living — Cyber Hub Haven. Wants a visit at 5 PM.",
    created_at: "30 mins ago",
    timestamp: Date.now() - 1800000,
    read: false,
    action_href: "/owner/dashboard",
    action_label: "Manage Inquiry",
  },
];

export function getLiveNotifications(): LiveNotification[] {
  if (typeof window === "undefined") return DEFAULT_NOTIFICATIONS;
  try {
    const raw = localStorage.getItem(KEYS.NOTIFICATIONS);
    if (!raw) {
      localStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify(DEFAULT_NOTIFICATIONS));
      return DEFAULT_NOTIFICATIONS;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_NOTIFICATIONS;
  }
}

export function pushLiveNotification(notif: LiveNotification) {
  if (typeof window === "undefined") return;
  const existing = getLiveNotifications();
  const updated = [notif, ...existing].slice(0, 30);
  localStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify(updated));
  emitSync("notifications_updated");
}

export function markLiveNotificationRead(id: string) {
  if (typeof window === "undefined") return;
  const existing = getLiveNotifications();
  const updated = existing.map((n) => (n.id === id ? { ...n, read: true } : n));
  localStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify(updated));
  emitSync("notifications_updated");
}

export function markAllLiveNotificationsRead() {
  if (typeof window === "undefined") return;
  const existing = getLiveNotifications();
  const updated = existing.map((n) => ({ ...n, read: true }));
  localStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify(updated));
  emitSync("notifications_updated");
}

// --- Chat / Messaging Store ---
export function getLiveConversations(): LiveConversation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEYS.CONVERSATIONS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveLiveConversations(convs: LiveConversation[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEYS.CONVERSATIONS, JSON.stringify(convs));
  emitSync("messages_updated");
}

export function getLiveMessages(): Record<string, LiveMessage[]> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(KEYS.MESSAGES);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function appendLiveMessage(conversationId: string, msg: LiveMessage, conversationMeta?: Partial<LiveConversation>) {
  if (typeof window === "undefined") return;
  const allMsgs = getLiveMessages();
  const thread = allMsgs[conversationId] || [];
  if (thread.some((m) => m.id === msg.id)) return;
  allMsgs[conversationId] = [...thread, msg];
  localStorage.setItem(KEYS.MESSAGES, JSON.stringify(allMsgs));

  const convs = getLiveConversations();
  const idx = convs.findIndex((c) => c.id === conversationId);
  if (idx >= 0) {
    convs[idx] = {
      ...convs[idx],
      lastMessage: msg.text,
      time: msg.time,
      updatedAt: msg.timestamp,
      ...(conversationMeta || {}),
    };
  } else if (conversationMeta) {
    convs.unshift({
      id: conversationId,
      participantIds: conversationMeta.participantIds || [],
      name: conversationMeta.name || "New Conversation",
      type: conversationMeta.type || "roommate",
      subtitle: conversationMeta.subtitle || "Active Chat",
      avatar: conversationMeta.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
      lastMessage: msg.text,
      time: msg.time,
      unreadCount: 0,
      updatedAt: msg.timestamp,
    });
  }
  localStorage.setItem(KEYS.CONVERSATIONS, JSON.stringify(convs));
  emitSync("messages_updated");
}

export function ensureConversationThread(conv: LiveConversation) {
  if (typeof window === "undefined") return;
  const convs = getLiveConversations();
  if (!convs.some((c) => c.id === conv.id)) {
    convs.unshift(conv);
    localStorage.setItem(KEYS.CONVERSATIONS, JSON.stringify(convs));
    emitSync("messages_updated");
  }
}
