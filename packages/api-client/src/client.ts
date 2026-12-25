/**
 * PGConnect Typed API Client
 */

import type {
  AmenityRead,
  AuthResponse,
  ConnectionCreate,
  ConnectionRead,
  ConnectionUpdate,
  ConversationRead,
  InterestCreate,
  InterestRead,
  InterestStatus,
  LoginRequest,
  MatchResponse,
  MessageCreate,
  MessageRead,
  NotificationRead,
  OwnerInquiryRead,
  PGListingCreate,
  PGListingRead,
  PGListingSearchResult,
  PGListingUpdate,
  PublicPGInterestRead,
  RegisterRequest,
  RegisterResponse,
  ReportRead,
  RoommateProfileCreate,
  RoommateProfileRead,
  RoommateProfileUpdate,
  UserRead,
  UserRole,
  UserUpdate,
} from "./types";

export interface ClientConfig {
  baseUrl?: string;
  getToken?: () => string | null | Promise<string | null>;
}

export class APIError extends Error {
  public detail: string;
  constructor(
    public status: number,
    public statusText: string,
    public body: unknown
  ) {
    const detail =
      typeof body === "object" && body !== null && "detail" in body
        ? String((body as { detail: unknown }).detail)
        : `API Error ${status} ${statusText}`;
    super(detail);
    this.detail = detail;
    this.name = "APIError";
  }
}

export class PGConnectClient {
  private baseUrl: string;
  private getToken?: () => string | null | Promise<string | null>;

  constructor(config: ClientConfig = {}) {
    this.baseUrl = (config.baseUrl || "http://localhost:8000").replace(/\/$/, "");
    this.getToken = config.getToken;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;
    const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
    const headers: Record<string, string> = {
      ...(!isFormData ? { "Content-Type": "application/json" } : {}),
      ...(options.headers as Record<string, string>),
    };

    if (this.getToken) {
      const token = await this.getToken();
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
    }

    const res = await fetch(url, {
      ...options,
      headers,
    });

    if (!res.ok) {
      let body: unknown;
      try {
        body = await res.json();
      } catch {
        body = await res.text();
      }
      throw new APIError(res.status, res.statusText, body);
    }

    if (res.status === 204) {
      return null as unknown as T;
    }

    return (await res.json()) as T;
  }

  // --- Auth ---
  auth = {
    register: (data: RegisterRequest) =>
      this.request<RegisterResponse>("/api/v1/auth/register", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    login: (data: LoginRequest) =>
      this.request<AuthResponse>("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    google: (credential: string, expected_role: UserRole) =>
      this.request<AuthResponse>("/api/v1/auth/google", {
        method: "POST",
        body: JSON.stringify({ credential, expected_role }),
      }),
    verifyEmail: (token: string) =>
      this.request<{ message: string }>("/api/v1/auth/verify-email", {
        method: "POST",
        body: JSON.stringify({ token }),
      }),
    resendVerification: (email: string) =>
      this.request<{ message: string }>("/api/v1/auth/resend-verification", {
        method: "POST",
        body: JSON.stringify({ email }),
      }),
    me: () => this.request<UserRead>("/api/v1/auth/me"),
  };

  // --- Users & Profiles ---
  users = {
    getMe: () => this.request<UserRead>("/api/v1/users/me"),
    updateMe: (data: UserUpdate) =>
      this.request<UserRead>("/api/v1/users/me", {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
  };

  profiles = {
    getMyProfile: () => this.request<RoommateProfileRead>("/api/v1/profiles/me"),
    createProfile: (data: RoommateProfileCreate) =>
      this.request<RoommateProfileRead>("/api/v1/profiles", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    updateProfile: (data: RoommateProfileUpdate) =>
      this.request<RoommateProfileRead>("/api/v1/profiles/me", {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    getById: (id: string) => this.request<RoommateProfileRead>(`/api/v1/profiles/${id}`),
  };

  // --- PG Listings ---
  pgs = {
    listAmenities: () => this.request<AmenityRead[]>("/api/v1/pgs/amenities"),
    search: (params?: {
      area?: string;
      gender?: string;
      min_price?: number;
      max_price?: number;
      page?: number;
      page_size?: number;
    }) => {
      const query = new URLSearchParams();
      if (params?.area) query.set("area", params.area);
      if (params?.gender) query.set("gender", params.gender);
      if (params?.min_price) query.set("min_price", String(params.min_price));
      if (params?.max_price) query.set("max_price", String(params.max_price));
      if (params?.page) query.set("page", String(params.page));
      if (params?.page_size) query.set("page_size", String(params.page_size));
      const qs = query.toString();
      return this.request<PGListingSearchResult>(`/api/v1/pgs${qs ? `?${qs}` : ""}`);
    },
    getById: (id: string) => this.request<PGListingRead>(`/api/v1/pgs/${id}`),
    save: (id: string) =>
      this.request<{ saved: boolean; listing_id: string; message: string }>(`/api/v1/pgs/${id}/save`, {
        method: "POST",
      }),
    unsave: (id: string) =>
      this.request<{ saved: boolean; listing_id: string; message: string }>(`/api/v1/pgs/${id}/save`, {
        method: "DELETE",
      }),
    listSaved: () => this.request<PGListingRead[]>("/api/v1/pgs/saved"),
    listAllInterests: () => this.request<PublicPGInterestRead[]>("/api/v1/pgs/interests/all"),
    getInterests: (id: string) => this.request<PublicPGInterestRead[]>(`/api/v1/pgs/${id}/interests`),
    expressInterest: (id: string, data?: InterestCreate) =>
      this.request<InterestRead>(`/api/v1/pgs/${id}/interest`, {
        method: "POST",
        body: JSON.stringify(data || {}),
      }),
    removeInterest: (id: string) =>
      this.request<{ removed: boolean; listing_id: string }>(`/api/v1/pgs/${id}/interest`, {
        method: "DELETE",
      }),
  };

  // --- Roommate Matching & Connections ---
  roommates = {
    getMatches: (params?: { limit?: number; min_score?: number }) => {
      const query = new URLSearchParams();
      if (params?.limit) query.set("limit", String(params.limit));
      if (params?.min_score !== undefined) query.set("min_score", String(params.min_score));
      const qs = query.toString();
      return this.request<MatchResponse>(`/api/v1/matches/roommates${qs ? `?${qs}` : ""}`);
    },
    sendConnection: (data: ConnectionCreate) =>
      this.request<ConnectionRead>("/api/v1/connections", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    listConnections: () => this.request<ConnectionRead[]>("/api/v1/connections"),
    updateConnection: (id: string, data: ConnectionUpdate) =>
      this.request<ConnectionRead>(`/api/v1/connections/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
  };

  // --- Messages & Conversations ---
  messages = {
    getConversations: () => this.request<ConversationRead[]>("/api/v1/messages/conversations"),
    startRoommateConversation: (otherUserId: string) =>
      this.request<ConversationRead>(`/api/v1/messages/conversations/roommate/${otherUserId}`, {
        method: "POST",
      }),
    startOwnerConversation: (listingId: string) =>
      this.request<ConversationRead>(`/api/v1/messages/conversations/owner/${listingId}`, {
        method: "POST",
      }),
    getMessages: (conversationId: string, params?: { limit?: number }) => {
      const query = new URLSearchParams();
      if (params?.limit) query.set("limit", String(params.limit));
      const qs = query.toString();
      return this.request<MessageRead[]>(
        `/api/v1/messages/conversations/${conversationId}/messages${qs ? `?${qs}` : ""}`
      );
    },
    sendMessage: (conversationId: string, data: MessageCreate) =>
      this.request<MessageRead>(`/api/v1/messages/conversations/${conversationId}/messages`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
  };

  // --- Notifications ---
  notifications = {
    list: (params?: { limit?: number }) => {
      const query = new URLSearchParams();
      if (params?.limit) query.set("limit", String(params.limit));
      const qs = query.toString();
      return this.request<NotificationRead[]>(`/api/v1/notifications${qs ? `?${qs}` : ""}`);
    },
    unreadCount: () => this.request<{ unread_count: number }>("/api/v1/notifications/unread-count"),
    markRead: (id: string) =>
      this.request<{ message: string }>(`/api/v1/notifications/${id}/read`, {
        method: "PATCH",
      }),
    markAllRead: () =>
      this.request<{ message: string }>("/api/v1/notifications/read-all", {
        method: "POST",
      }),
  };

  // --- Owner Operations ---
  owner = {
    getListings: () => this.request<PGListingRead[]>("/api/v1/owner/listings"),
    uploadListingImages: (files: File[]) => {
      const body = new FormData();
      files.forEach((file) => body.append("files", file));
      return this.request<{
        images: Array<{ storage_path: string; size_bytes: number }>;
      }>("/api/v1/owner/media/images", {
        method: "POST",
        body,
      });
    },
    createListing: (data: PGListingCreate) =>
      this.request<PGListingRead>("/api/v1/owner/listings", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    updateListing: (id: string, data: PGListingUpdate) =>
      this.request<PGListingRead>(`/api/v1/owner/listings/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    deleteListing: (id: string) =>
      this.request<void>(`/api/v1/owner/listings/${id}`, {
        method: "DELETE",
      }),
    getInquiries: (listingId?: string) => {
      const query = new URLSearchParams();
      if (listingId) query.set("listing_id", listingId);
      const qs = query.toString();
      return this.request<OwnerInquiryRead[]>(`/api/v1/owner/inquiries${qs ? `?${qs}` : ""}`);
    },
    updateInquiryStatus: (inquiryId: string, status: InterestStatus) =>
      this.request<OwnerInquiryRead>(`/api/v1/owner/inquiries/${inquiryId}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    promoteListing: (listingId: string, promotionType: "FEATURED" | "URGENT" = "FEATURED") =>
      this.request<{ status: string; promotion_id: string; type: string }>(
        `/api/v1/owner/listings/${listingId}/promote?promotion_type=${promotionType}`,
        { method: "POST" }
      ),
  };

  // --- Admin Moderation ---
  admin = {
    getPendingListings: () => this.request<PGListingRead[]>("/api/v1/admin/listings/pending"),
    approveListing: (id: string) =>
      this.request<PGListingRead>(`/api/v1/admin/listings/${id}/approve`, {
        method: "POST",
      }),
    rejectListing: (id: string, reason?: string) =>
      this.request<PGListingRead>(`/api/v1/admin/listings/${id}/reject?reason=${encodeURIComponent(reason || "Rejected")}`, {
        method: "POST",
      }),
    getReports: () => this.request<ReportRead[]>("/api/v1/admin/reports"),
    resolveReport: (id: string) =>
      this.request<ReportRead>(`/api/v1/admin/reports/${id}/resolve`, {
        method: "POST",
      }),
  };

  // --- System ---
  system = {
    health: () => this.request<{ status: string; service: string }>("/health"),
    healthExt: () => this.request<{ status: string; db: string; redis: string }>("/api/v1/system/health-ext"),
  };
}

export const createClient = (config: ClientConfig = {}) => new PGConnectClient(config);
