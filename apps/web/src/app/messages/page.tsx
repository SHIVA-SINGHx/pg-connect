"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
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
import { api, type ConversationRead, type MessageRead } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { emitRealtimeSync, subscribeRealtime } from "@/lib/realtime-store";

function MessagesContent() {
  const { user, isAuthenticated } = useAuth();
  const searchParams = useSearchParams();
  const convIdParam = searchParams.get("convId");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [conversations, setConversations] = useState<ConversationRead[]>([]);
  const [activeConvId, setActiveConvId] = useState<string>("");
  const [messages, setMessages] = useState<MessageRead[]>([]);
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [inputText, setInputText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const loadConversations = async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    try {
      const list = await api.messages.getConversations();
      setConversations(list || []);
      if (convIdParam && list.some((c) => c.id === convIdParam)) {
        setActiveConvId(convIdParam);
        setMobileShowThread(true);
      } else if (!activeConvId && list.length > 0) {
        setActiveConvId(list[0].id);
      }
    } catch {
      setConversations([]);
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (cid: string) => {
    if (!cid || !isAuthenticated) return;
    try {
      const msgs = await api.messages.getMessages(cid, { limit: 100 });
      setMessages(msgs || []);
    } catch {
      setMessages([]);
    }
  };

  useEffect(() => {
    loadConversations();
    const unsub = subscribeRealtime((type) => {
      if (type === "messages_updated") {
        loadConversations();
        if (activeConvId) loadMessages(activeConvId);
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, convIdParam]);

  useEffect(() => {
    if (!activeConvId || !isAuthenticated) return;
    loadMessages(activeConvId);
    const interval = setInterval(() => {
      loadMessages(activeConvId);
      loadConversations();
    }, 3000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConvId, isAuthenticated]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputText.trim();
    if (!text || !activeConvId) return;

    setInputText("");
    try {
      const created = await api.messages.sendMessage(activeConvId, { body: text });
      setMessages((prev) => [...prev, created]);
      emitRealtimeSync("messages_updated");
      emitRealtimeSync("notifications_updated");
      loadConversations();
    } catch {
      setInputText(text);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center animate-fade-in">
        <div className="bg-pure-white rounded-3xl border border-border-subtle p-8 shadow-lg">
          <MessageSquare className="w-10 h-10 text-primary mx-auto mb-3" />
          <h1 className="text-xl font-black text-on-surface mb-2">Sign In to Start Chatting</h1>
          <p className="text-xs text-on-surface-variant mb-6">
            Message PG owners or fellow registered seekers in real time.
          </p>
          <Link
            href="/auth/login?redirect=/messages"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold shadow-md"
          >
            Sign In to Messages →
          </Link>
        </div>
      </div>
    );
  }

  const activeConv = conversations.find((c) => c.id === activeConvId);
  const filteredConversations = conversations.filter((c) => {
    const name = c.other_participant?.name || c.listing_name || "Conversation";
    return name.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 w-full flex-1 flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-on-surface flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-primary" />
            <span>Live Messages</span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[11px] font-bold">
              <Circle className="w-2 h-2 fill-secondary text-secondary animate-pulse" />
              PostgreSQL Sync
            </span>
          </h1>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Chatting as <strong className="text-on-surface">{user?.name}</strong>
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center py-20">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : conversations.length === 0 ? (
        <div className="bg-pure-white rounded-3xl border border-border-subtle p-12 text-center">
          <MessageSquare className="w-12 h-12 text-outline mx-auto mb-3" />
          <h2 className="text-lg font-black text-on-surface">No Conversations Yet</h2>
          <p className="text-xs text-on-surface-variant mt-1 max-w-md mx-auto mb-5">
            Start a chat by clicking &ldquo;Chat&rdquo; next to an interested seeker, roommate match, or PG owner!
          </p>
          <Link
            href="/pgs"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold"
          >
            Explore PGs &amp; Seekers →
          </Link>
        </div>
      ) : (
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
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-medium text-on-surface focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-border-subtle/50">
              {filteredConversations.map((conv) => {
                const isSelected = conv.id === activeConvId;
                const otherName = conv.other_participant?.name || "PGConnect User";
                const subtitle = conv.listing_name
                  ? `PG: ${conv.listing_name}`
                  : conv.other_participant?.role === "PG_OWNER"
                  ? "PG Owner"
                  : "Seeker Chat";

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      setActiveConvId(conv.id);
                      setMobileShowThread(true);
                    }}
                    className={`w-full p-3.5 flex items-start gap-3 text-left transition-all hover:bg-surface-subtle/70 cursor-pointer ${
                      isSelected ? "bg-primary-fixed/30 border-l-4 border-l-primary" : ""
                    }`}
                  >
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-primary to-primary-container text-white flex items-center justify-center font-black shrink-0">
                      {otherName.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs sm:text-sm text-on-surface truncate">
                          {otherName}
                        </span>
                        {conv.unread_count > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-primary text-white text-[10px] font-bold">
                            {conv.unread_count}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-semibold text-primary truncate">{subtitle}</div>
                      <div className="text-xs text-on-surface-variant truncate mt-0.5">
                        {conv.latest_message?.body || "Start your conversation..."}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Active Thread */}
          <div
            className={`md:col-span-8 flex flex-col bg-pure-white ${
              mobileShowThread ? "flex" : "hidden md:flex"
            }`}
          >
            {activeConv ? (
              <>
                <div className="px-4 py-3 border-b border-border-subtle flex items-center justify-between bg-pure-white">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setMobileShowThread(false)}
                      className="md:hidden p-1.5 rounded-lg hover:bg-surface-subtle text-on-surface"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary-container text-white flex items-center justify-center font-black">
                      {(activeConv.other_participant?.name || "U").charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h2 className="font-bold text-sm text-on-surface">
                          {activeConv.other_participant?.name || "Conversation"}
                        </h2>
                        <ShieldCheck className="w-4 h-4 text-secondary" />
                      </div>
                      <p className="text-[11px] text-on-surface-variant">
                        {activeConv.listing_name
                          ? `Regarding: ${activeConv.listing_name}`
                          : activeConv.other_participant?.email || "Direct Chat"}
                      </p>
                    </div>
                  </div>

                  <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-subtle text-[11px] font-semibold text-on-surface-variant">
                    <Sparkles className="w-3 h-3 text-primary" />
                    {activeConv.other_participant?.role === "PG_OWNER" ? "PG Owner" : "Seeker"}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-surface/50">
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-on-surface-variant p-6">
                      <MessageSquare className="w-10 h-10 text-primary/30 mb-2" />
                      <p className="text-sm font-bold text-on-surface">
                        Say hello to {activeConv.other_participant?.name || "your match"}!
                      </p>
                      <p className="text-xs mt-1">All messages are stored persistently in PostgreSQL.</p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMe = msg.sender_id === user?.id;
                      const timeStr = new Date(msg.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      });
                      return (
                        <div key={msg.id} className={`flex flex-col ${isMe ? "items-end" : "items-start"} animate-fade-in`}>
                          <div
                            className={`max-w-[82%] sm:max-w-[70%] px-4 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed shadow-xs ${
                              isMe
                                ? "bg-gradient-to-br from-primary to-primary-container text-white rounded-br-sm"
                                : "bg-pure-white border border-border-subtle text-on-surface rounded-bl-sm"
                            }`}
                          >
                            <p>{msg.body}</p>
                            <div
                              className={`flex items-center justify-end gap-1 mt-1 text-[10px] ${
                                isMe ? "text-white/80" : "text-on-surface-variant"
                              }`}
                            >
                              <span>{timeStr}</span>
                              {isMe && <CheckCheck className="w-3.5 h-3.5 text-emerald-300" />}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <form
                  onSubmit={handleSendMessage}
                  className="p-3 sm:p-4 border-t border-border-subtle bg-pure-white flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 px-4 py-2.5 rounded-2xl bg-surface-subtle border border-border-subtle text-xs sm:text-sm text-on-surface focus:outline-none focus:border-primary focus:bg-pure-white"
                  />
                  <button
                    type="submit"
                    disabled={!inputText.trim()}
                    className="px-4 py-2.5 rounded-2xl bg-primary hover:bg-primary-container disabled:opacity-40 text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow-xs active:scale-95 transition-all cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline">Send</span>
                  </button>
                </form>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-on-surface-variant">Loading chat...</div>}>
      <MessagesContent />
    </Suspense>
  );
}
