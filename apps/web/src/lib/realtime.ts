// Real-time synchronization hub for cross-tab and cross-window events
// Uses BroadcastChannel where available with localStorage storage-event fallback

export type RealtimeEvent =
  | {
      type: "NEW_MESSAGE";
      convId: string;
      message: {
        id: string;
        sender: "me" | "them";
        senderName?: string;
        text: string;
        time: string;
      };
    }
  | {
      type: "NEW_PG";
      pg: {
        id: string;
        name: string;
        area: string;
        city: string;
        price_from: number;
        sharing: string;
        gender: string;
        verified: boolean;
        rating: number;
        reviewsCount: number;
        amenities: string[];
        image: string;
        created_at: string;
      };
    }
  | {
      type: "NEW_ROOMMATE";
      roommate: {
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
        isOnline?: boolean;
      };
    }
  | {
      type: "PG_STATUS_CHANGED";
      pgId: string;
      status: "ACTIVE" | "PENDING" | "FULL";
      availableBeds: number;
    };

type Listener = (event: RealtimeEvent) => void;
const listeners = new Set<Listener>();

let channel: BroadcastChannel | null = null;
if (typeof window !== "undefined" && "BroadcastChannel" in window) {
  try {
    channel = new BroadcastChannel("pgconnect_realtime_bus");
    channel.onmessage = (event) => {
      if (event && event.data) {
        listeners.forEach((l) => l(event.data));
      }
    };
  } catch (err) {
    console.warn("BroadcastChannel not supported or blocked, falling back to storage events", err);
  }
}

// Fallback to storage event for cross-tab sync
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === "pgconnect_realtime_event" && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue);
        listeners.forEach((l) => l(parsed));
      } catch {
        // ignore parse errors
      }
    }
  });
}

export const realtime = {
  broadcast: (event: RealtimeEvent) => {
    // 1. Notify internal listeners in the same window/tab
    listeners.forEach((l) => {
      try {
        l(event);
      } catch (err) {
        console.error("Error in realtime listener:", err);
      }
    });

    // 2. Broadcast via BroadcastChannel to other tabs
    if (channel) {
      try {
        channel.postMessage(event);
      } catch (err) {
        console.warn("Failed to post message to BroadcastChannel:", err);
      }
    }

    // 3. Set localStorage to trigger storage events across windows/browsers
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(
          "pgconnect_realtime_event",
          JSON.stringify({ ...event, _t: Date.now() })
        );
      } catch {
        // ignore storage quota issues
      }
    }
  },

  subscribe: (listener: Listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
