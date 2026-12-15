"use client";

// Lightweight cross-tab real-time event broadcaster.
// All persistent state lives in PostgreSQL via FastAPI; this notifies open tabs to refetch immediately.

const CHANNEL_NAME = "pgconnect_realtime_channel_v2";

export type SyncEventType =
  | "pgs_updated"
  | "roommates_updated"
  | "messages_updated"
  | "pg_interests_updated"
  | "connections_updated"
  | "inquiries_updated"
  | "notifications_updated";

export function emitRealtimeSync(type: SyncEventType) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("pgconnect_realtime_update", { detail: { type } }));
  try {
    const bc = new BroadcastChannel(CHANNEL_NAME);
    bc.postMessage({ type, timestamp: Date.now() });
    bc.close();
  } catch {
    // Ignore if BroadcastChannel unsupported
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

  let bc: BroadcastChannel | null = null;
  try {
    bc = new BroadcastChannel(CHANNEL_NAME);
    bc.onmessage = (e) => {
      if (e.data?.type) callback(e.data.type);
    };
  } catch {
    // Ignore
  }

  window.addEventListener("pgconnect_realtime_update", handleCustom);
  return () => {
    window.removeEventListener("pgconnect_realtime_update", handleCustom);
    if (bc) bc.close();
  };
}
