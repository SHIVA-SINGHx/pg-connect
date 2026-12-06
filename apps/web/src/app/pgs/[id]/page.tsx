"use client";

import { useState, useEffect, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import {
  getCustomPGs,
  getPGInterests,
  togglePGInterest,
  getConnectionMap,
  sendSeekerConnection,
  submitPGInquiry,
  subscribeRealtime,
  type LivePGItem,
  type PGInterestedSeeker,
  type ConnectionState,
} from "@/lib/realtime-store";
import {
  ArrowLeft,
  MapPin,
  Star,
  Wifi,
  Shield,
  Utensils,
  Zap,
  Wind,
  Dumbbell,
  Car,
  Tv,
  Droplets,
  Clock,
  Users,
  Phone,
  MessageSquare,
  Heart,
  Share2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  BedDouble,
  Navigation,
  Camera,
  UserPlus,
  Check,
  Flame,
  Send,
  Sparkles,
} from "lucide-react";

interface PGDetail extends LivePGItem {
  phone?: string;
  address?: string;
  description?: string;
  rules?: string[];
  roomTypes?: { label: string; price: number; available: boolean }[];
  nearbyPlaces?: { name: string; distance: string }[];
  reviews?: { name: string; rating: number; text: string; date: string }[];
  photos?: string[];
}

const ALL_PGS: PGDetail[] = [
  {
    id: "pg-cyber-hub-1",
    name: "Stanza Living — Cyber Hub Haven",
    area: "Cyber City, DLF Phase 2",
    price: 11500,
    gender: "Unisex",
    sharing: ["Twin", "Single"],
    rating: 4.8,
    reviewsCount: 38,
    verified: true,
    amenities: ["WiFi", "Power Backup", "Food Included", "AC", "Laundry"],
    image: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80",
    distanceToMetro: "350m from Sikanderpur Metro",
    ownerId: "demo-owner-rajesh",
    ownerName: "Rajesh Sharma",
    phone: "+91 98100 11234",
    address: "Tower B, DLF Cyber City, Phase 2, Gurugram - 122002",
    description:
      "Modern co-living space in the heart of Cyber City, Gurgaon's premier tech hub. Fully furnished rooms with premium amenities and round-the-clock security. Walking distance to top MNCs, cafes, and the metro.",
    rules: ["No smoking inside", "Guests allowed till 10 PM", "No loud music after 11 PM", "ID verification mandatory"],
    roomTypes: [
      { label: "Single Occupancy", price: 15000, available: true },
      { label: "Twin Sharing", price: 11500, available: true },
      { label: "Triple Sharing", price: 8500, available: false },
    ],
    nearbyPlaces: [
      { name: "Sikanderpur Metro", distance: "350m" },
      { name: "DLF Cyber Hub", distance: "500m" },
      { name: "Sector 29 Food Street", distance: "1.2 km" },
      { name: "Gold's Gym Cyber City", distance: "800m" },
    ],
    reviews: [
      { name: "Arjun S.", rating: 5, text: "Amazing location, clean rooms, and the food is surprisingly good. Staff is helpful.", date: "2 weeks ago" },
      { name: "Priya M.", rating: 5, text: "Perfect for working professionals. Metro is literally a 5-min walk. Worth every rupee.", date: "1 month ago" },
    ],
    photos: [
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    id: "pg-sector-22-1",
    name: "Urban Nest Luxury Men's PG",
    area: "Sector 22 (Near Maruti Gate 2)",
    price: 8500,
    gender: "Male",
    sharing: ["Twin", "Triple"],
    rating: 4.6,
    reviewsCount: 22,
    verified: true,
    amenities: ["WiFi", "Power Backup", "Food Included", "Attached Washroom"],
    image: "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=800&q=80",
    distanceToMetro: "1.2 km from IndusInd Metro",
    ownerId: "demo-owner-rajesh",
    ownerName: "Rajesh Sharma",
    phone: "+91 98100 55678",
    address: "Plot 22B, Sector 22A, Gurugram - 122015",
    description:
      "Budget-friendly luxury PG for working men near Maruti Suzuki Sector 22 gate. Spacious rooms, home-cooked food, and a friendly community vibe.",
    rules: ["Male residents only", "No alcohol on premises", "Visitors allowed in common area only"],
    roomTypes: [
      { label: "Twin Sharing", price: 8500, available: true },
      { label: "Triple Sharing", price: 6500, available: true },
    ],
    nearbyPlaces: [
      { name: "Maruti Suzuki Gate 2", distance: "200m" },
      { name: "IndusInd Metro", distance: "1.2 km" },
    ],
    reviews: [
      { name: "Deepak K.", rating: 5, text: "Best food quality I've had in any PG. Owner is very helpful.", date: "3 weeks ago" },
    ],
    photos: [
      "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    id: "pg-udyog-vihar-1",
    name: "Zolo Serene — Premium Co-Living",
    area: "Udyog Vihar Phase 4",
    price: 13200,
    gender: "Female",
    sharing: ["Single", "Twin"],
    rating: 4.9,
    reviewsCount: 47,
    verified: true,
    amenities: ["WiFi", "AC", "Food Included", "Gym", "24/7 Security"],
    image: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80",
    distanceToMetro: "800m from Micromax Moulsari Ave",
    ownerId: "demo-owner-rajesh",
    ownerName: "Rajesh Sharma",
    phone: "+91 98100 99012",
    address: "Phase 4, Udyog Vihar, Gurugram - 122016",
    description: "Premium ladies-only co-living with gym, café, and 24/7 security in Udyog Vihar.",
    rules: ["Female residents only", "Guests in lounge till 9 PM", "Quiet hours: 11 PM – 7 AM"],
    roomTypes: [
      { label: "Single Occupancy", price: 16500, available: true },
      { label: "Twin Sharing", price: 13200, available: true },
    ],
    nearbyPlaces: [
      { name: "Moulsari Avenue Metro", distance: "800m" },
      { name: "Udyog Vihar IT Park", distance: "300m" },
    ],
    reviews: [
      { name: "Sneha R.", rating: 5, text: "Super safe and well-managed. The gym is a great bonus!", date: "1 week ago" },
    ],
    photos: [
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    id: "pg-dlf-phase-3-1",
    name: "Housr Coliving DLF Phase 3",
    area: "DLF Phase 3, Pink Town House",
    price: 16000,
    gender: "Unisex",
    sharing: ["Single", "Twin Studio"],
    rating: 4.9,
    reviewsCount: 61,
    verified: true,
    amenities: ["WiFi", "Housekeeping", "AC", "Power Backup", "Gaming Zone"],
    image: "https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=800&q=80",
    distanceToMetro: "200m from Phase 3 Rapid Metro",
    ownerId: "demo-owner-rajesh",
    ownerName: "Rajesh Sharma",
    phone: "+91 98100 77654",
    address: "DLF Phase 3, Sector 24, Gurugram - 122010",
    description: "Gen-Z friendly co-living steps away from Phase 3 Rapid Metro with gaming zone & housekeeping.",
    rules: ["No loud parties post 11 PM", "Visitors registered at desk"],
    roomTypes: [
      { label: "Single Studio", price: 19000, available: true },
      { label: "Twin Studio", price: 16000, available: true },
    ],
    nearbyPlaces: [{ name: "Phase 3 Rapid Metro", distance: "200m" }],
    reviews: [{ name: "Kartik N.", rating: 5, text: "Super vibrant community & fast WiFi!", date: "1 month ago" }],
    photos: ["https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=800&q=80"],
  },
  {
    id: "pg-sector-22-2",
    name: "Shree Krishna Boys Residency",
    area: "Sector 22B",
    price: 7500,
    gender: "Male",
    sharing: ["Twin", "Triple", "Four Sharing"],
    rating: 4.4,
    reviewsCount: 19,
    verified: true,
    amenities: ["WiFi", "North/South Indian Meals", "RO Water"],
    image: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80",
    distanceToMetro: "Near Palam Vihar Rd",
    ownerId: "demo-owner-rajesh",
    ownerName: "Rajesh Sharma",
    phone: "+91 98100 33112",
    address: "Sector 22B, Gurugram - 122015",
    description: "Clean and affordable student & working boys PG with 3 fresh meals daily.",
    rules: ["No smoking", "Gate closes 10:30 PM"],
    roomTypes: [
      { label: "Twin Sharing", price: 9000, available: true },
      { label: "Triple Sharing", price: 7500, available: true },
    ],
    nearbyPlaces: [{ name: "Palam Vihar Rd", distance: "300m" }],
    reviews: [],
    photos: ["https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80"],
  },
  {
    id: "pg-golf-course-1",
    name: "Olive Suites Golf Course Road",
    area: "Sector 42-43 Metro",
    price: 17500,
    gender: "Unisex",
    sharing: ["Single Private Room"],
    rating: 4.7,
    reviewsCount: 33,
    verified: true,
    amenities: ["WiFi", "AC", "Kitchenette", "Power Backup", "Balcony"],
    image: "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80",
    distanceToMetro: "100m from Sector 42-43 Metro",
    ownerId: "demo-owner-rajesh",
    ownerName: "Rajesh Sharma",
    phone: "+91 98100 88234",
    address: "Golf Course Road, Sector 42, Gurugram - 122002",
    description: "Executive private balcony suites right next to Sector 42-43 Rapid Metro.",
    rules: ["Quiet professional environment", "Visitors by registration"],
    roomTypes: [{ label: "Single Private Room", price: 17500, available: true }],
    nearbyPlaces: [{ name: "Sector 42-43 Metro", distance: "100m" }],
    reviews: [],
    photos: ["https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80"],
  },
];

const AMENITY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  WiFi: Wifi,
  "Power Backup": Zap,
  "Food Included": Utensils,
  AC: Wind,
  Laundry: Droplets,
  Gym: Dumbbell,
  "24/7 Security": Shield,
  Parking: Car,
  TV: Tv,
  Housekeeping: CheckCircle2,
  "Attached Washroom": Droplets,
};

function PGDetailContent() {
  const params = useParams();
  const router = useRouter();
  const { user, isAuthenticated, isOwner } = useAuth();

  const [pg, setPg] = useState<PGDetail | null>(null);
  const [currentPhoto, setCurrentPhoto] = useState(0);
  const [isSaved, setIsSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  // Interested seekers & connections
  const [interestedSeekers, setInterestedSeekers] = useState<PGInterestedSeeker[]>([]);
  const [connections, setConnections] = useState<Record<string, ConnectionState>>({});
  const [interestNote, setInterestNote] = useState("");

  // Inquiry to Owner state
  const [showInquiryModal, setShowInquiryModal] = useState(false);
  const [inquirySharing, setInquirySharing] = useState("Twin Sharing");
  const [inquiryMoveIn, setInquiryMoveIn] = useState("Immediate");
  const [inquiryMsg, setInquiryMsg] = useState("");
  const [inquirySent, setInquirySent] = useState(false);

  const id = params?.id as string;

  useEffect(() => {
    const loadPG = () => {
      const customPGs = getCustomPGs();
      const customPG = customPGs.find((p) => p.id === id);
      if (customPG) {
        setPg({
          ...customPG,
          phone: "+91 98112 23344",
          address: `${customPG.area}, Gurugram`,
          description: `Newly listed PG in ${customPG.area}, Gurugram. Zero brokerage, direct owner contact & instant inquiry support.`,
          rules: ["No smoking inside", "Visitors by prior notice"],
          roomTypes: customPG.sharing.map((s) => ({
            label: `${s} Sharing`,
            price: customPG.price,
            available: true,
          })),
          nearbyPlaces: [{ name: customPG.distanceToMetro, distance: "Walking" }],
          reviews: [],
          photos: [customPG.image],
        });
      } else {
        const found = ALL_PGS.find((p) => p.id === id) || ALL_PGS[0];
        setPg(found);
      }

      setInterestedSeekers(getPGInterests(id));
      setConnections(getConnectionMap());
    };

    loadPG();

    try {
      const savedIds: string[] = JSON.parse(localStorage.getItem("pgconnect_saved_pgs_ids") || "[]");
      setIsSaved(savedIds.includes(id));
    } catch {}

    return subscribeRealtime((type) => {
      if (
        type === "pgs_updated" ||
        type === "pg_interests_updated" ||
        type === "connections_updated"
      ) {
        loadPG();
      }
    });
  }, [id]);

  const toggleSave = () => {
    try {
      const saved: string[] = JSON.parse(localStorage.getItem("pgconnect_saved_pgs_ids") || "[]");
      if (isSaved) {
        localStorage.setItem("pgconnect_saved_pgs_ids", JSON.stringify(saved.filter((s) => s !== id)));
        setIsSaved(false);
      } else {
        localStorage.setItem("pgconnect_saved_pgs_ids", JSON.stringify([...saved, id]));
        if (pg) {
          const savedFull = JSON.parse(localStorage.getItem("pgconnect_saved_pgs_full") || "{}");
          savedFull[id] = pg;
          localStorage.setItem("pgconnect_saved_pgs_full", JSON.stringify(savedFull));
        }
        setIsSaved(true);
      }
    } catch {}
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleToggleMyInterest = () => {
    if (!pg) return;
    if (!isAuthenticated || !user) {
      router.push(`/auth/login?role=seeker&redirect=/pgs/${pg.id}`);
      return;
    }
    togglePGInterest(pg.id, pg.name, {
      userId: user.id,
      userName: user.name,
      profession: "Working Professional",
      company: user.targetArea || "Gurgaon NCR",
      budget: pg.price,
      moveInDate: "Immediate",
      diet: "Flexible",
      vibe: "Verified Seeker",
      note: interestNote.trim() || `Interested in ${pg.name} — open to connecting for twin sharing or visit!`,
    });
    setInterestNote("");
    setInterestedSeekers(getPGInterests(pg.id));
  };

  const handleConnectSeeker = (seeker: PGInterestedSeeker) => {
    if (!isAuthenticated || !user) {
      router.push(`/auth/login?role=seeker&redirect=/pgs/${pg?.id || ""}`);
      return;
    }
    sendSeekerConnection(seeker.userId, seeker.userName, pg?.name);
    setConnections(getConnectionMap());
  };

  const handleSubmitInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pg) return;
    if (!isAuthenticated || !user) {
      router.push(`/auth/login?role=seeker&redirect=/pgs/${pg.id}`);
      return;
    }

    submitPGInquiry({
      pgId: pg.id,
      pgName: pg.name,
      ownerId: pg.ownerId || "demo-owner-rajesh",
      seekerId: user.id,
      seekerName: user.name,
      seekerPhone: user.phone || "+91 98765 43210",
      seekerEmail: user.email,
      sharingType: inquirySharing,
      moveInDate: inquiryMoveIn,
      message: inquiryMsg.trim() || `Hi, I'm interested in ${inquirySharing} at ${pg.name}.`,
    });

    if (!pg.id.startsWith("pg-")) {
      api.pgs.expressInterest(pg.id, { message: inquiryMsg.trim() || "Interested in visit" }).catch(() => {});
    }

    setInquirySent(true);
    setTimeout(() => {
      setShowInquiryModal(false);
      setInquirySent(false);
      setInquiryMsg("");
    }, 1800);
  };

  if (!pg) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-on-surface-variant">Loading PG details...</p>
        </div>
      </div>
    );
  }

  const photos = pg.photos && pg.photos.length > 0 ? pg.photos : [pg.image];
  const amIInterested = !!(user && interestedSeekers.some((i) => i.userId === user.id));

  return (
    <div className="min-h-screen bg-surface text-on-surface pb-20">
      {/* Photo Gallery */}
      <div className="relative h-72 md:h-96 lg:h-[440px] overflow-hidden bg-surface-muted">
        <img
          src={photos[currentPhoto]}
          alt={pg.name}
          className="w-full h-full object-cover transition-opacity duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
        <button
          onClick={() => router.back()}
          className="absolute top-4 left-4 p-2.5 rounded-full bg-black/50 backdrop-blur-sm text-white hover:bg-black/75 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="absolute top-4 right-4 flex gap-2">
          <button
            onClick={handleShare}
            className="p-2.5 rounded-full bg-black/50 backdrop-blur-sm text-white hover:bg-black/75 transition-colors cursor-pointer"
          >
            {copied ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <Share2 className="w-5 h-5" />}
          </button>
          <button
            onClick={toggleSave}
            className={`p-2.5 rounded-full backdrop-blur-sm text-white transition-colors cursor-pointer ${
              isSaved ? "bg-rose-500" : "bg-black/50 hover:bg-black/75"
            }`}
          >
            <Heart className={`w-5 h-5 ${isSaved ? "fill-white" : ""}`} />
          </button>
        </div>

        {photos.length > 1 && (
          <>
            <button
              onClick={() => setCurrentPhoto((p) => (p - 1 + photos.length) % photos.length)}
              className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 text-white backdrop-blur-sm cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => setCurrentPhoto((p) => (p + 1) % photos.length)}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 text-white backdrop-blur-sm cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <div className="absolute bottom-8 right-4 flex items-center gap-1 bg-black/60 text-white backdrop-blur-sm px-2.5 py-1 rounded-full text-xs font-bold">
              <Camera className="w-3.5 h-3.5" />
              {currentPhoto + 1}/{photos.length}
            </div>
          </>
        )}
      </div>

      <div className="max-w-6xl mx-auto px-4 -mt-8 relative z-10">
        {/* Header Card */}
        <div className="glass-panel rounded-3xl p-6 mb-6 shadow-xl">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                {pg.verified && (
                  <span className="inline-flex items-center gap-1.5 bg-secondary-fixed text-on-secondary-fixed text-xs font-bold px-3 py-1 rounded-full">
                    <Shield className="w-3.5 h-3.5" /> Verified PG
                  </span>
                )}
                <span className="inline-flex items-center gap-1 bg-primary-fixed text-primary text-xs font-bold px-3 py-1 rounded-full">
                  <Flame className="w-3.5 h-3.5 text-amber-500" />
                  {interestedSeekers.length} Seekers Interested
                </span>
              </div>
              <h1 className="text-2xl md:text-3xl font-black text-on-surface mb-2 leading-tight">
                {pg.name}
              </h1>
              <div className="flex items-center gap-2 text-on-surface-variant mb-3">
                <MapPin className="w-4 h-4 text-primary shrink-0" />
                <span className="text-sm">{pg.address || pg.area}</span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <div className="flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                  <span className="font-bold text-on-surface">{pg.rating}</span>
                  <span className="text-on-surface-variant">({pg.reviewsCount} reviews)</span>
                </div>
                <span className="text-outline">•</span>
                <span className="font-semibold text-on-surface">{pg.gender}</span>
                <span className="text-outline">•</span>
                <div className="flex items-center gap-1 text-secondary font-semibold">
                  <Navigation className="w-3.5 h-3.5" />
                  {pg.distanceToMetro}
                </div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-3xl font-black text-primary">
                ₹{pg.price.toLocaleString()}
              </div>
              <div className="text-on-surface-variant text-xs font-medium">per month onwards</div>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* 🔥 WHO'S INTERESTED IN THIS PG (CONNECT & CHAT) */}
            {!isOwner && (
              <div className="bg-pure-white border-2 border-primary/25 rounded-3xl p-6 shadow-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-primary uppercase tracking-wider mb-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      Live Seeker Community
                    </div>
                    <h2 className="text-xl font-black text-on-surface">
                      Who&apos;s Interested in This PG ({interestedSeekers.length})
                    </h2>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      Connect with fellow seekers eyeing this PG and chat to share twin rooms or plan visits together.
                    </p>
                  </div>
                </div>

                {/* Mark Yourself Interested Box */}
                <div className="p-4 rounded-2xl bg-surface-subtle border border-border-subtle mb-5 flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={interestNote}
                    onChange={(e) => setInterestNote(e.target.value)}
                    placeholder={
                      amIInterested
                        ? "You're listed! Click to remove or update..."
                        : "Add a quick note (e.g. Looking for twin sharing partner from Dec 1)..."
                    }
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-pure-white border border-border-subtle text-xs text-on-surface focus:outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={handleToggleMyInterest}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                      amIInterested
                        ? "bg-secondary text-white"
                        : "bg-gradient-to-r from-primary to-primary-container text-white shadow-sm"
                    }`}
                  >
                    {amIInterested ? "✓ You're Interested (Remove)" : "+ Mark Me Interested"}
                  </button>
                </div>

                {/* Interested Seekers List */}
                {interestedSeekers.length === 0 ? (
                  <div className="text-center py-8 bg-surface-subtle rounded-2xl border border-border-subtle">
                    <Users className="w-8 h-8 text-outline mx-auto mb-2" />
                    <p className="text-sm font-bold text-on-surface">No seekers marked interested yet</p>
                    <p className="text-xs text-on-surface-variant mt-1">
                      Be the first to mark yourself interested above!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {interestedSeekers.map((seeker) => {
                      const isMe = user?.id === seeker.userId;
                      const connState = connections[seeker.userId];
                      return (
                        <div
                          key={seeker.id}
                          className="p-4 rounded-2xl bg-surface-subtle/70 border border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-primary/40 transition-colors"
                        >
                          <div className="flex items-start gap-3.5">
                            <img
                              src={seeker.avatar}
                              alt={seeker.userName}
                              className="w-12 h-12 rounded-2xl object-cover border border-border-subtle shrink-0"
                            />
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-sm text-on-surface">
                                  {seeker.userName} {isMe && "(You)"}
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[10px] font-bold">
                                  {seeker.moveInDate}
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-primary text-[10px] font-bold">
                                  {seeker.vibe}
                                </span>
                              </div>
                              <div className="text-xs text-on-surface-variant mt-0.5">
                                {seeker.profession} · {seeker.company} · ₹{seeker.budget.toLocaleString()}/mo
                              </div>
                              <p className="text-xs text-on-surface mt-1.5 italic">
                                &ldquo;{seeker.note}&rdquo;
                              </p>
                            </div>
                          </div>

                          {!isMe && (
                            <div className="flex sm:flex-col gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleConnectSeeker(seeker)}
                                disabled={Boolean(connState)}
                                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                  connState
                                    ? "bg-secondary-fixed text-on-secondary-fixed cursor-default"
                                    : "bg-pure-white border border-border-subtle hover:border-primary text-on-surface"
                                }`}
                              >
                                {connState ? (
                                  <>
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Request Sent</span>
                                  </>
                                ) : (
                                  <>
                                    <UserPlus className="w-3.5 h-3.5 text-primary" />
                                    <span>Connect</span>
                                  </>
                                )}
                              </button>
                              <Link
                                href={`/messages?to=${encodeURIComponent(seeker.userId)}&name=${encodeURIComponent(seeker.userName)}&type=roommate&subtitle=${encodeURIComponent(`Interested in ${pg.name}`)}`}
                                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:shadow-md transition-all"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                <span>Chat</span>
                              </Link>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* About */}
            <div className="bg-pure-white border border-border-subtle rounded-3xl p-6 shadow-xs">
              <h2 className="text-lg font-black text-on-surface mb-3">About this PG</h2>
              <p className="text-sm text-on-surface-variant leading-relaxed">{pg.description}</p>
            </div>

            {/* Room Types */}
            {pg.roomTypes && pg.roomTypes.length > 0 && (
              <div className="bg-pure-white border border-border-subtle rounded-3xl p-6 shadow-xs">
                <h2 className="text-lg font-black text-on-surface mb-4 flex items-center gap-2">
                  <BedDouble className="w-5 h-5 text-primary" /> Room Types &amp; Pricing
                </h2>
                <div className="space-y-3">
                  {pg.roomTypes.map((rt) => (
                    <div
                      key={rt.label}
                      className={`flex items-center justify-between p-4 rounded-2xl border ${
                        rt.available
                          ? "border-border-subtle bg-surface-subtle"
                          : "border-border-subtle bg-surface-muted opacity-60"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-2.5 h-2.5 rounded-full ${rt.available ? "bg-secondary" : "bg-outline"}`} />
                        <div>
                          <div className="font-bold text-on-surface text-sm">{rt.label}</div>
                          <div className="text-xs text-on-surface-variant">
                            {rt.available ? "Available Now" : "Currently Full"}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-black text-primary">₹{rt.price.toLocaleString()}</div>
                        <div className="text-[11px] text-on-surface-variant">/month</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Amenities */}
            <div className="bg-pure-white border border-border-subtle rounded-3xl p-6 shadow-xs">
              <h2 className="text-lg font-black text-on-surface mb-4">Amenities</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {pg.amenities.map((amenity) => {
                  const Icon = AMENITY_ICONS[amenity] || CheckCircle2;
                  return (
                    <div
                      key={amenity}
                      className="flex items-center gap-2.5 p-3 bg-surface-subtle rounded-2xl border border-border-subtle"
                    >
                      <Icon className="w-4 h-4 text-primary shrink-0" />
                      <span className="text-xs font-semibold text-on-surface">{amenity}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* House Rules */}
            {pg.rules && pg.rules.length > 0 && (
              <div className="bg-pure-white border border-border-subtle rounded-3xl p-6 shadow-xs">
                <h2 className="text-lg font-black text-on-surface mb-4">House Rules</h2>
                <ul className="space-y-2.5">
                  {pg.rules.map((rule) => (
                    <li key={rule} className="flex items-center gap-3 text-sm text-on-surface-variant">
                      <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Reviews */}
            {pg.reviews && pg.reviews.length > 0 && (
              <div className="bg-pure-white border border-border-subtle rounded-3xl p-6 shadow-xs">
                <h2 className="text-lg font-black text-on-surface mb-4 flex items-center gap-2">
                  <Star className="w-5 h-5 text-amber-400 fill-amber-400" /> Resident Reviews
                </h2>
                <div className="space-y-4">
                  {pg.reviews.map((review, i) => (
                    <div key={i} className="border-b border-border-subtle pb-4 last:border-0 last:pb-0">
                      <div className="flex items-start justify-between mb-1.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-primary-container text-white flex items-center justify-center text-xs font-bold">
                            {review.name[0]}
                          </div>
                          <div>
                            <div className="font-bold text-on-surface text-sm">{review.name}</div>
                            <div className="text-[11px] text-on-surface-variant flex items-center gap-1">
                              <Clock className="w-3 h-3" /> {review.date}
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-0.5">
                          {Array.from({ length: 5 }).map((_, si) => (
                            <Star
                              key={si}
                              className={`w-3.5 h-3.5 ${
                                si < review.rating ? "text-amber-400 fill-amber-400" : "text-outline"
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-on-surface-variant ml-10.5">{review.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Sidebar — Inquiry to Owner */}
          <div className="space-y-4">
            <div className="glass-panel rounded-3xl p-6 sticky top-20 shadow-xl">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-primary-container text-white flex items-center justify-center font-black text-lg">
                  {pg.ownerName ? pg.ownerName[0] : "R"}
                </div>
                <div>
                  <div className="font-bold text-on-surface">{pg.ownerName || "Rajesh Sharma"}</div>
                  <div className="text-xs text-secondary font-semibold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
                    Verified PG Owner · Direct Inquiry
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                {!isOwner && (
                  <button
                    type="button"
                    onClick={() => setShowInquiryModal(true)}
                    className="w-full py-3 bg-gradient-to-r from-primary to-primary-container text-white rounded-xl font-bold text-xs shadow-md hover:shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Send Inquiry / Book Visit</span>
                  </button>
                )}

                <Link
                  href={`/messages?to=${encodeURIComponent(pg.ownerId || "demo-owner-rajesh")}&name=${encodeURIComponent(pg.ownerName || "PG Owner")}&type=owner&subtitle=${encodeURIComponent(pg.name)}`}
                  className="w-full py-3 bg-surface-subtle hover:bg-surface-muted text-on-surface rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 border border-border-subtle"
                >
                  <MessageSquare className="w-4 h-4 text-primary" />
                  <span>Chat with Owner</span>
                </Link>

                <button
                  type="button"
                  onClick={toggleSave}
                  className={`w-full py-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 border cursor-pointer ${
                    isSaved
                      ? "bg-rose-500/15 border-rose-500/30 text-accent-rose"
                      : "bg-surface-subtle border-border-subtle text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isSaved ? "fill-accent-rose" : ""}`} />
                  <span>{isSaved ? "Saved to Shortlist" : "Save PG"}</span>
                </button>
              </div>

              <div className="mt-5 pt-5 border-t border-border-subtle space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-on-surface-variant">Starting at</span>
                  <span className="font-bold text-on-surface">₹{pg.price.toLocaleString()}/mo</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-on-surface-variant">Occupancy</span>
                  <span className="font-bold text-on-surface">{pg.gender}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-on-surface-variant">Sharing Options</span>
                  <span className="font-bold text-on-surface">{pg.sharing.join(", ")}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-on-surface-variant">Phone</span>
                  <span className="font-bold text-primary flex items-center gap-1">
                    <Phone className="w-3 h-3" /> {isAuthenticated ? pg.phone || "+91 98112 23344" : "Sign in to view"}
                  </span>
                </div>
              </div>
            </div>

            <Link
              href="/pgs"
              className="flex items-center gap-2 text-xs font-bold text-on-surface-variant hover:text-primary transition-colors p-3"
            >
              <ArrowLeft className="w-4 h-4" /> Back to all PGs
            </Link>
          </div>
        </div>
      </div>

      {/* Send Inquiry Modal */}
      {showInquiryModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/60 backdrop-blur-sm animate-fade-in"
          onClick={() => setShowInquiryModal(false)}
        >
          <div
            className="bg-pure-white border border-border-subtle rounded-3xl p-6 max-w-md w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {inquirySent ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="w-12 h-12 text-secondary mx-auto mb-3" />
                <h3 className="text-lg font-black text-on-surface">Inquiry Sent to Owner!</h3>
                <p className="text-xs text-on-surface-variant mt-1">
                  {pg.ownerName || "The PG owner"} received your inquiry live in their Owner Dashboard.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitInquiry} className="space-y-4">
                <div>
                  <h3 className="text-lg font-black text-on-surface">Send Inquiry to Owner</h3>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Sent directly to {pg.ownerName || "PG Owner"} for {pg.name}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-on-surface-variant mb-1">
                      Room Preference
                    </label>
                    <select
                      value={inquirySharing}
                      onChange={(e) => setInquirySharing(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-bold text-on-surface"
                    >
                      <option>Single Room</option>
                      <option>Twin Sharing</option>
                      <option>Triple Sharing</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-on-surface-variant mb-1">
                      Move-in Timeline
                    </label>
                    <select
                      value={inquiryMoveIn}
                      onChange={(e) => setInquiryMoveIn(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-bold text-on-surface"
                    >
                      <option>Immediate</option>
                      <option>Within 7 Days</option>
                      <option>1st Next Month</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1">
                    Message / Preferred Visit Time
                  </label>
                  <textarea
                    rows={3}
                    value={inquiryMsg}
                    onChange={(e) => setInquiryMsg(e.target.value)}
                    placeholder="Hi, I'd love to schedule a property visit tomorrow around 5 PM..."
                    className="w-full px-3 py-2 rounded-xl bg-surface-subtle border border-border-subtle text-xs text-on-surface resize-none focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowInquiryModal(false)}
                    className="flex-1 py-2.5 rounded-xl bg-surface-subtle text-xs font-bold text-on-surface-variant cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold cursor-pointer"
                  >
                    Send Inquiry →
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function PGDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface flex items-center justify-center">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <PGDetailContent />
    </Suspense>
  );
}
