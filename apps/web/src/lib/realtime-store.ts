"use client";

// Real-time synchronization store using BroadcastChannel + localStorage + CustomEvents
// Ensures instant cross-tab and in-app updates for PGs, Roommates, and Chat Messages.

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
};

const CHANNEL_NAME = "pgconnect_realtime_channel_v1";

export type SyncEventType = "pgs_updated" | "roommates_updated" | "messages_updated";

function emitSync(type: SyncEventType) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("pgconnect_realtime_update", { detail: { type } }));
  try {
    const bc = new BroadcastChannel(CHANNEL_NAME);
    bc.postMessage({ type, timestamp: Date.now() });
    bc.close();
  } catch {
    // BroadcastChannel fallback relies on window storage event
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
  // Avoid duplicates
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
