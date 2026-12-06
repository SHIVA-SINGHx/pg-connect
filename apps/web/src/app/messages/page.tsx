"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  MessageSquare,
  Search,
  Send,
  CheckCheck,
  ShieldCheck,
  ChevronLeft,
  Circle,
  Sparkles,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  getLiveConversations,
  getLiveMessages,
  appendLiveMessage,
  ensureConversationThread,
  subscribeRealtime,
  type LiveConversation,
  type LiveMessage,
} from "@/lib/realtime-store";

const DEFAULT_CONVERSATIONS: LiveConversation[] = [
  {
    id: "conv-1",
    participantIds: ["demo-roommate-aarav", "rm-1"],
    name: "Aman Sharma",
    type: "roommate",
    subtitle: "Cyber City · 95% Match",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
    lastMessage: "Hey! Did you check out the 2BHK in DLF Phase 3? It has power backup.",
    time: "10:42 AM",
    unreadCount: 1,
    updatedAt: Date.now() - 3600000,
  },
  {
    id: "conv-2",
    participantIds: ["demo-roommate-aarav", "demo-owner-rajesh"],
    name: "Rajesh Sharma (PG Owner)",
    type: "owner",
    subtitle: "Zolo Cyber Hub Luxury Living",
    avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=400&q=80",
    lastMessage: "Your visit is confirmed for tomorrow at 4:30 PM. See you soon!",
    time: "Yesterday",
    unreadCount: 0,
    updatedAt: Date.now() - 86400000,
  },
  {
    id: "conv-3",
    participantIds: ["demo-roommate-aarav", "rm-2"],
    name: "Pooja Verma",
    type: "roommate",
    subtitle: "Udyog Vihar · 92% Match",
    avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80",
    lastMessage: "Sounds great! Let's connect over a quick call this evening.",
    time: "Oct 21",
    unreadCount: 0,
    updatedAt: Date.now() - 172800000,
  },
];

const DEFAULT_MESSAGES: Record<string, LiveMessage[]> = {
  "conv-1": [
    {
      id: "m1",
      conversationId: "conv-1",
      senderId: "rm-1",
      senderName: "Aman Sharma",
      text: "Hey! Noticed your profile — we have a 95% match for Cyber City.",
      time: "10:35 AM",
      timestamp: Date.now() - 4000000,
      status: "read",
    },
    {
      id: "m2",
      conversationId: "conv-1",
      senderId: "demo-roommate-aarav",
      senderName: "Aarav Mehta",
      text: "Hi Aman! Yes, I am actively looking for someone to split a flat or twin room.",
      time: "10:38 AM",
      timestamp: Date.now() - 3800000,
      status: "read",
    },
    {
      id: "m3",
      conversationId: "conv-1",
      senderId: "rm-1",
      senderName: "Aman Sharma",
      text: "Hey! Did you check out the 2BHK in DLF Phase 3? It has power backup.",
      time: "10:42 AM",
      timestamp: Date.now() - 3600000,
      status: "read",
    },
  ],
  "conv-2": [
    {
      id: "m4",
      conversationId: "conv-2",
      senderId: "demo-owner-rajesh",
      senderName: "Rajesh Sharma",
      text: "Hello! Thank you for scheduling a visit to Cyber Hub Luxury Living.",
      time: "Yesterday",
      timestamp: Date.now() - 87000000,
      status: "read",
    },
    {
      id: "m5",
      conversationId: "conv-2",
      senderId: "demo-owner-rajesh",
      senderName: "Rajesh Sharma",
      text: "Your visit is confirmed for tomorrow at 4:30 PM. See you soon!",
      time: "Yesterday",
      timestamp: Date.now() - 86400000,
      status: "read",
    },
  ],
  "conv-3": [
    {
      id: "m6",
      conversationId: "conv-3",
      senderId: "rm-2",
      senderName: "Pooja Verma",
      text: "Sounds great! Let's connect over a quick call this evening.",
      time: "Oct 21",
      timestamp: Date.now() - 172800000,
      status: "read",
    },
  ],
};

function MessagesContent() {
  const { user, isAuthenticated } = useAuth();
  const searchParams = useSearchParams();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [conversations, setConversations] = useState<LiveConversation[]>(DEFAULT_CONVERSATIONS);
  const [activeConvId, setActiveConvId] = useState<string>("conv-1");
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [inputText, setInputText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [messagesMap, setMessagesMap] = useState<Record<string, LiveMessage[]>>(DEFAULT_MESSAGES);

  const currentUserId = user?.id || "demo-roommate-aarav";
  const currentUserName = user?.name || "Aarav Mehta";

  // Sync from realtime-store & handle query params (?to=...)
  useEffect(() => {
    const loadFromStore = () => {
      const storedConvs = getLiveConversations();
      const storedMsgs = getLiveMessages();

      // Merge defaults + stored
      const convMap = new Map<string, LiveConversation>();
      DEFAULT_CONVERSATIONS.forEach((c) => convMap.set(c.id, c));
      storedConvs.forEach((c) => convMap.set(c.id, c));
      const mergedConvs = Array.from(convMap.values()).sort((a, b) => b.updatedAt - a.updatedAt);

      const mergedMsgs: Record<string, LiveMessage[]> = { ...DEFAULT_MESSAGES };
      for (const [cid, list] of Object.entries(storedMsgs)) {
        const base = mergedMsgs[cid] || [];
        const seen = new Set(base.map((m) => m.id));
        mergedMsgs[cid] = [...base, ...list.filter((m) => !seen.has(m.id))].sort(
          (a, b) => a.timestamp - b.timestamp
        );
      }

      setConversations(mergedConvs);
      setMessagesMap(mergedMsgs);
    };

    loadFromStore();

    // Handle direct chat link (?to=id&name=Name&type=roommate|owner&subtitle=...)
    const toId = searchParams.get("to");
    const toName = searchParams.get("name");
    if (toId && toName) {
      const convId = `direct-${toId}`;
      const typeParam = searchParams.get("type") === "owner" ? "owner" : "roommate";
      const subtitleParam = searchParams.get("subtitle") || (typeParam === "owner" ? "PG Property Inquiry" : "Roommate Match");
      ensureConversationThread({
        id: convId,
        participantIds: [currentUserId, toId],
        name: toName,
        type: typeParam,
        subtitle: subtitleParam,
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
        lastMessage: "Start your conversation...",
        time: "Just now",
        unreadCount: 0,
        updatedAt: Date.now(),
      });
      loadFromStore();
      setActiveConvId(convId);
      setMobileShowThread(true);
    }

    const unsubscribe = subscribeRealtime((type) => {
      if (type === "messages_updated") {
        loadFromStore();
      }
    });

    // Polling backend API when connected
    const pollInterval = setInterval(async () => {
      if (!activeConvId || activeConvId.startsWith("conv-") || activeConvId.startsWith("direct-")) return;
      try {
        const liveMsgs = await api.messages.getMessages(activeConvId);
        if (liveMsgs && liveMsgs.length > 0) {
          liveMsgs.forEach((m) => {
            appendLiveMessage(activeConvId, {
              id: m.id,
              conversationId: activeConvId,
              senderId: m.sender_id,
              senderName: m.sender_id === currentUserId ? currentUserName : "User",
              text: m.body,
              time: new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              timestamp: new Date(m.created_at).getTime(),
              status: "read",
            });
          });
        }
      } catch {
        // Offline / local sync active
      }
    }, 2500);

    return () => {
      unsubscribe();
      clearInterval(pollInterval);
    };
  }, [searchParams, activeConvId, currentUserId, currentUserName]);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messagesMap, activeConvId]);

  const activeConv = conversations.find((c) => c.id === activeConvId) || conversations[0];
  const activeMessages = messagesMap[activeConvId] || [];

  const filteredConversations = conversations.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.subtitle.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputText.trim();
    if (!text || !activeConv) return;

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const newMsg: LiveMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      conversationId: activeConv.id,
      senderId: currentUserId,
      senderName: currentUserName,
      senderRole: user?.role,
      text,
      time: timeStr,
      timestamp: Date.now(),
      status: "delivered",
    };

    setInputText("");
    appendLiveMessage(activeConv.id, newMsg, {
      name: activeConv.name,
      type: activeConv.type,
      subtitle: activeConv.subtitle,
      avatar: activeConv.avatar,
    });

    // Also attempt backend persistence
    if (!activeConv.id.startsWith("conv-") && !activeConv.id.startsWith("direct-")) {
      api.messages.sendMessage(activeConv.id, { body: text }).catch(() => {});
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center animate-fade-in">
        <div className="bg-pure-white rounded-3xl border border-border-subtle p-8 shadow-lg">
          <MessageSquare className="w-10 h-10 text-primary mx-auto mb-3" />
          <h1 className="text-xl font-black text-on-surface mb-2">Sign In to Start Chatting</h1>
          <p className="text-xs text-on-surface-variant mb-6">
            Message PG owners or fellow seekers interested in the same PG in real time.
          </p>
          <a
            href="/auth/login?redirect=/messages"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold shadow-md"
          >
            Sign In to Messages →
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 w-full flex-1 flex flex-col">
      {/* Header Bar */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-on-surface flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-primary" />
            <span>Live Messages</span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[11px] font-bold">
              <Circle className="w-2 h-2 fill-secondary text-secondary animate-pulse" />
              Real-time Sync
            </span>
          </h1>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Chatting as <strong className="text-on-surface">{currentUserName}</strong> · Messages sync instantly across tabs &amp; devices
          </p>
        </div>
      </div>

      {/* Main Split Container */}
      <div className="bg-pure-white rounded-3xl border border-border-subtle shadow-sm overflow-hidden flex-1 grid grid-cols-1 md:grid-cols-12 min-h-[540px] max-h-[75vh]">
        {/* Left: Conversation List */}
        <div
          className={`md:col-span-4 border-r border-border-subtle flex flex-col bg-surface-subtle/30 ${
            mobileShowThread ? "hidden md:flex" : "flex"
          }`}
        >
          <div className="p-3.5 border-b border-border-subtle bg-pure-white">
            <div className="relative">
              <Search className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chats..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-medium focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-border-subtle/50">
            {filteredConversations.map((conv) => {
              const isSelected = conv.id === activeConvId;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => {
                    setActiveConvId(conv.id);
                    setMobileShowThread(true);
                  }}
                  className={`w-full p-3.5 flex items-start gap-3 text-left transition-all hover:bg-surface-subtle/70 ${
                    isSelected ? "bg-primary-fixed/30 border-l-4 border-l-primary" : ""
                  }`}
                >
                  <img
                    src={conv.avatar}
                    alt={conv.name}
                    className="w-11 h-11 rounded-full object-cover border border-border-subtle shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs sm:text-sm text-on-surface truncate">
                        {conv.name}
                      </span>
                      <span className="text-[10px] text-on-surface-variant shrink-0">{conv.time}</span>
                    </div>
                    <div className="text-[11px] font-semibold text-primary truncate">{conv.subtitle}</div>
                    <div className="text-xs text-on-surface-variant truncate mt-0.5">{conv.lastMessage}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Active Chat Thread */}
        <div
          className={`md:col-span-8 flex flex-col bg-pure-white ${
            mobileShowThread ? "flex" : "hidden md:flex"
          }`}
        >
          {activeConv ? (
            <>
              {/* Thread Header */}
              <div className="px-4 py-3 border-b border-border-subtle flex items-center justify-between bg-pure-white">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    className="md:hidden p-1.5 rounded-lg hover:bg-surface-subtle text-on-surface"
                    aria-label="Back to conversations"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <img
                    src={activeConv.avatar}
                    alt={activeConv.name}
                    className="w-10 h-10 rounded-full object-cover border border-border-subtle"
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h2 className="font-bold text-sm text-on-surface">{activeConv.name}</h2>
                      <ShieldCheck className="w-4 h-4 text-secondary" />
                    </div>
                    <p className="text-[11px] text-on-surface-variant">{activeConv.subtitle}</p>
                  </div>
                </div>

                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-subtle text-[11px] font-semibold text-on-surface-variant">
                  <Sparkles className="w-3 h-3 text-primary" />
                  {activeConv.type === "owner" ? "PG Owner" : "Roommate"}
                </span>
              </div>

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-surface/50">
                {activeMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-on-surface-variant p-6">
                    <MessageSquare className="w-10 h-10 text-primary/30 mb-2" />
                    <p className="text-sm font-bold text-on-surface">Say hello to {activeConv.name}!</p>
                    <p className="text-xs mt-1">Messages sync instantly across all open sessions.</p>
                  </div>
                ) : (
                  activeMessages.map((msg) => {
                    const isMe = msg.senderId === currentUserId;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMe ? "items-end" : "items-start"} animate-fade-in`}
                      >
                        {!isMe && (
                          <span className="text-[10px] font-semibold text-on-surface-variant ml-2 mb-0.5">
                            {msg.senderName}
                          </span>
                        )}
                        <div
                          className={`max-w-[82%] sm:max-w-[70%] px-4 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed shadow-xs ${
                            isMe
                              ? "bg-gradient-to-br from-primary to-primary-container text-on-primary rounded-br-sm"
                              : "bg-pure-white border border-border-subtle text-on-surface rounded-bl-sm"
                          }`}
                        >
                          <p>{msg.text}</p>
                          <div
                            className={`flex items-center justify-end gap-1 mt-1 text-[10px] ${
                              isMe ? "text-on-primary/80" : "text-on-surface-variant"
                            }`}
                          >
                            <span>{msg.time}</span>
                            {isMe && <CheckCheck className="w-3.5 h-3.5 text-secondary-fixed" />}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Form */}
              <form
                onSubmit={handleSendMessage}
                className="p-3 sm:p-4 border-t border-border-subtle bg-pure-white flex items-center gap-2"
              >
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 px-4 py-2.5 rounded-2xl bg-surface-subtle border border-border-subtle text-xs sm:text-sm text-on-surface focus:outline-none focus:border-primary focus:bg-pure-white transition-all"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim()}
                  className="px-4 py-2.5 rounded-2xl bg-primary hover:bg-primary-container disabled:opacity-40 text-on-primary font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow-xs active:scale-95 transition-all cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-on-surface-variant">Loading live chat...</div>}>
      <MessagesContent />
    </Suspense>
  );
}
