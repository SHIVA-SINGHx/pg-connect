"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { getCustomPGs, LivePGItem } from "@/lib/realtime-store";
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
    phone: "+91 98100 11234",
    address: "Tower B, DLF Cyber City, Phase 2, Gurugram - 122002",
    description: "Modern co-living space in the heart of Cyber City, Gurgaon's premier tech hub. Fully furnished rooms with premium amenities and round-the-clock security. Walking distance to top MNCs, cafes, and the metro.",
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
      { name: "Rahul V.", rating: 4, text: "Great place overall. WiFi could be faster but location is unbeatable.", date: "1 month ago" },
    ],
    photos: [
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=800&q=80",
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
    phone: "+91 98100 55678",
    address: "Plot 22B, Sector 22A, Gurugram - 122015",
    description: "Budget-friendly luxury PG for working men near Maruti Suzuki Sector 22 gate. Spacious rooms, home-cooked food, and a friendly community vibe.",
    rules: ["Male residents only", "No alcohol on premises", "Visitors allowed in common area only", "10 PM curfew (extendable)"],
    roomTypes: [
      { label: "Twin Sharing", price: 8500, available: true },
      { label: "Triple Sharing", price: 6500, available: true },
    ],
    nearbyPlaces: [
      { name: "Maruti Suzuki Gate 2", distance: "200m" },
      { name: "IndusInd Metro", distance: "1.2 km" },
      { name: "Sector 22 Market", distance: "600m" },
    ],
    reviews: [
      { name: "Deepak K.", rating: 5, text: "Best food quality I've had in any PG. Owner is very helpful.", date: "3 weeks ago" },
      { name: "Nitin B.", rating: 4, text: "Good value for money. Clean and well-maintained.", date: "2 months ago" },
    ],
    photos: [
      "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?auto=format&fit=crop&w=800&q=80",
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
    phone: "+91 98100 99012",
    address: "Phase 4, Udyog Vihar, Gurugram - 122016",
    description: "Premium ladies-only co-living with gym, café, and 24/7 security in Udyog Vihar. Perfect for working women in the IT/BPO sector.",
    rules: ["Female residents only", "Guests allowed in common lounge till 9 PM", "No smoking or alcohol", "Quiet hours: 11 PM – 7 AM"],
    roomTypes: [
      { label: "Single Occupancy", price: 16500, available: true },
      { label: "Twin Sharing", price: 13200, available: true },
    ],
    nearbyPlaces: [
      { name: "Moulsari Avenue Metro", distance: "800m" },
      { name: "Udyog Vihar IT Park", distance: "300m" },
      { name: "Nucleus Mall", distance: "2 km" },
    ],
    reviews: [
      { name: "Sneha R.", rating: 5, text: "Super safe and well-managed. The gym is a great bonus!", date: "1 week ago" },
      { name: "Ananya P.", rating: 5, text: "Best ladies PG in Udyog Vihar, hands down.", date: "3 weeks ago" },
    ],
    photos: [
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1536079768-312bb6a99e01?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1565536421961-b78bbf2a5285?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    id: "pg-sohna-road-1",
    name: "HomeFirst Sohna Road Suites",
    area: "Sohna Road, Sector 48",
    price: 9800,
    gender: "Unisex",
    sharing: ["Twin", "Single", "Triple"],
    rating: 4.5,
    reviewsCount: 31,
    verified: false,
    amenities: ["WiFi", "Power Backup", "Housekeeping", "Attached Washroom"],
    image: "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80",
    distanceToMetro: "1.8 km from Ghata Metro",
    phone: "+91 98100 77654",
    address: "Sector 48, Sohna Road, Gurugram - 122018",
    description: "Spacious and affordable PG suites on Sohna Road. Ideal for professionals working in Sohna Road corridor startups and IT companies.",
    rules: ["No loud noise post 11 PM", "Common areas to be kept clean", "Guests must register at front desk"],
    roomTypes: [
      { label: "Single Occupancy", price: 13500, available: true },
      { label: "Twin Sharing", price: 9800, available: true },
      { label: "Triple Sharing", price: 7200, available: true },
    ],
    nearbyPlaces: [
      { name: "Ghata Metro", distance: "1.8 km" },
      { name: "South Point Mall", distance: "1 km" },
      { name: "Sector 48 Market", distance: "400m" },
    ],
    reviews: [
      { name: "Kartik N.", rating: 4, text: "Decent place for the price. WiFi works well.", date: "1 month ago" },
    ],
    photos: [
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80",
    ],
  },
  {
    id: "pg-golf-course-1",
    name: "Elitia Executive Co-Living",
    area: "Golf Course Extension Rd",
    price: 18000,
    gender: "Unisex",
    sharing: ["Single"],
    rating: 4.9,
    reviewsCount: 19,
    verified: true,
    amenities: ["WiFi", "AC", "Swimming Pool", "Gym", "Food Included", "Concierge"],
    image: "https://images.unsplash.com/photo-1567767292278-a4f21aa2d36e?auto=format&fit=crop&w=800&q=80",
    distanceToMetro: "600m from Sector 54 Chowk Metro",
    phone: "+91 98100 88234",
    address: "Golf Course Extension Road, Sector 65, Gurugram - 122101",
    description: "Ultra-premium co-living for executives and senior professionals. Rooftop pool, fully serviced studios, and concierge support. Gurgaon's most aspirational address.",
    rules: ["Quiet and professional community", "Visitors by appointment", "Pets not allowed"],
    roomTypes: [
      { label: "Studio Single", price: 18000, available: true },
      { label: "Executive Suite", price: 24000, available: true },
    ],
    nearbyPlaces: [
      { name: "Sector 54 Chowk Metro", distance: "600m" },
      { name: "DLF Cyber Park", distance: "2 km" },
      { name: "Garden Galleria Mall", distance: "1.5 km" },
    ],
    reviews: [
      { name: "Rohan A.", rating: 5, text: "Absolutely worth it. The pool and gym are world-class. Feels like a 5-star hotel.", date: "5 days ago" },
      { name: "Nisha S.", rating: 5, text: "Best co-living in Gurgaon, period.", date: "2 weeks ago" },
    ],
    photos: [
      "https://images.unsplash.com/photo-1567767292278-a4f21aa2d36e?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1455587734955-081b22074882?auto=format&fit=crop&w=800&q=80",
    ],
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
  "Swimming Pool": Droplets,
  Concierge: Users,
  Parking: Car,
  TV: Tv,
  Housekeeping: CheckCircle2,
  "Attached Washroom": Droplets,
};

export default function PGDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [pg, setPg] = useState<PGDetail | null>(null);
  const [currentPhoto, setCurrentPhoto] = useState(0);
  const [isSaved, setIsSaved] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const id = params?.id as string;
    const customPGs = getCustomPGs();
    const customPG = customPGs.find((p) => p.id === id);
    if (customPG) {
      setPg({
        ...customPG,
        phone: "+91 98100 00000",
        address: `${customPG.area}, Gurugram`,
        description: `A newly listed PG in ${customPG.area}, Gurugram. Contact the owner for more details.`,
        rules: ["No smoking inside", "Visitors by prior notice"],
        roomTypes: customPG.sharing.map((s) => ({
          label: `${s} Sharing`,
          price: customPG.price,
          available: true,
        })),
        nearbyPlaces: [],
        reviews: [],
        photos: [customPG.image],
      });
    } else {
      const found = ALL_PGS.find((p) => p.id === id);
      setPg(found || null);
    }
    try {
      const savedIds: string[] = JSON.parse(localStorage.getItem("pgconnect_saved_pgs_ids") || "[]");
      setIsSaved(savedIds.includes(id));
    } catch {}
  }, [params?.id]);

  const toggleSave = () => {
    const id = params?.id as string;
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

  if (!pg) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-violet-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Loading PG details...</p>
        </div>
      </div>
    );
  }

  const photos = pg.photos && pg.photos.length > 0 ? pg.photos : [pg.image];

  return (
    <div className="min-h-screen bg-gray-950 text-white pb-20">
      {/* Photo Gallery */}
      <div className="relative h-72 md:h-96 lg:h-[480px] overflow-hidden">
        <img src={photos[currentPhoto]} alt={pg.name} className="w-full h-full object-cover transition-opacity duration-500" />
        <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-transparent to-black/40" />
        <button onClick={() => router.back()} className="absolute top-4 left-4 p-2 rounded-full bg-black/50 backdrop-blur-sm hover:bg-black/70 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="absolute top-4 right-4 flex gap-2">
          <button onClick={handleShare} className="p-2 rounded-full bg-black/50 backdrop-blur-sm hover:bg-black/70 transition-colors">
            {copied ? <CheckCircle2 className="w-5 h-5 text-green-400" /> : <Share2 className="w-5 h-5" />}
          </button>
          <button onClick={toggleSave} className={`p-2 rounded-full backdrop-blur-sm transition-colors ${isSaved ? "bg-rose-500/80" : "bg-black/50 hover:bg-black/70"}`}>
            <Heart className={`w-5 h-5 ${isSaved ? "fill-white" : ""}`} />
          </button>
        </div>
        {photos.length > 1 && (
          <>
            <button onClick={() => setCurrentPhoto((p) => (p - 1 + photos.length) % photos.length)} className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 backdrop-blur-sm">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button onClick={() => setCurrentPhoto((p) => (p + 1) % photos.length)} className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 backdrop-blur-sm">
              <ChevronRight className="w-5 h-5" />
            </button>
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-1.5">
              {photos.map((_, i) => (
                <button key={i} onClick={() => setCurrentPhoto(i)} className={`w-2 h-2 rounded-full transition-all ${i === currentPhoto ? "bg-white scale-125" : "bg-white/40"}`} />
              ))}
            </div>
            <div className="absolute bottom-6 right-4 flex items-center gap-1 bg-black/60 backdrop-blur-sm px-2 py-1 rounded-full text-xs">
              <Camera className="w-3 h-3" />
              {currentPhoto + 1}/{photos.length}
            </div>
          </>
        )}
      </div>

      <div className="max-w-5xl mx-auto px-4 -mt-6 relative z-10">
        {/* Header */}
        <div className="bg-gray-900/80 backdrop-blur-xl border border-white/10 rounded-2xl p-6 mb-6 shadow-2xl">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              {pg.verified && (
                <div className="inline-flex items-center gap-1.5 bg-emerald-500/15 text-emerald-400 text-xs font-medium px-3 py-1 rounded-full mb-3 border border-emerald-500/20">
                  <Shield className="w-3 h-3" /> Verified PG
                </div>
              )}
              <h1 className="text-2xl md:text-3xl font-bold text-white mb-2 leading-tight">{pg.name}</h1>
              <div className="flex items-center gap-2 text-gray-400 mb-3">
                <MapPin className="w-4 h-4 text-violet-400 flex-shrink-0" />
                <span className="text-sm">{pg.address || pg.area}</span>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                  <span className="font-semibold text-white">{pg.rating}</span>
                  <span className="text-gray-500 text-sm">({pg.reviewsCount} reviews)</span>
                </div>
                <div className="w-1 h-1 rounded-full bg-gray-600" />
                <span className="text-sm text-gray-400">{pg.gender}</span>
                <div className="w-1 h-1 rounded-full bg-gray-600" />
                <div className="flex items-center gap-1 text-sm text-gray-400">
                  <Navigation className="w-3 h-3 text-violet-400" />
                  {pg.distanceToMetro}
                </div>
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <div className="text-3xl font-bold text-white"><span className="text-lg text-gray-400 font-normal">₹</span>{pg.price.toLocaleString()}</div>
              <div className="text-gray-500 text-sm">per month onwards</div>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Description */}
            <div className="bg-gray-900/60 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
              <h2 className="text-lg font-semibold text-white mb-3">About this PG</h2>
              <p className="text-gray-300 leading-relaxed">{pg.description}</p>
            </div>

            {/* Room Types */}
            {pg.roomTypes && pg.roomTypes.length > 0 && (
              <div className="bg-gray-900/60 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
                <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <BedDouble className="w-5 h-5 text-violet-400" /> Room Types & Pricing
                </h2>
                <div className="space-y-3">
                  {pg.roomTypes.map((rt) => (
                    <div key={rt.label} className={`flex items-center justify-between p-4 rounded-xl border ${rt.available ? "border-white/10 bg-white/5" : "border-white/5 bg-white/2 opacity-60"}`}>
                      <div className="flex items-center gap-3">
                        <div className={`w-2 h-2 rounded-full ${rt.available ? "bg-emerald-400" : "bg-gray-600"}`} />
                        <div>
                          <div className="font-medium text-white text-sm">{rt.label}</div>
                          <div className="text-xs text-gray-500">{rt.available ? "Available Now" : "Currently Full"}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-white">₹{rt.price.toLocaleString()}</div>
                        <div className="text-xs text-gray-500">/month</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Amenities */}
            <div className="bg-gray-900/60 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
              <h2 className="text-lg font-semibold text-white mb-4">Amenities</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {pg.amenities.map((amenity) => {
                  const Icon = AMENITY_ICONS[amenity] || CheckCircle2;
                  return (
                    <div key={amenity} className="flex items-center gap-2.5 p-3 bg-white/5 rounded-xl border border-white/8 hover:bg-white/8 transition-colors">
                      <Icon className="w-4 h-4 text-violet-400 flex-shrink-0" />
                      <span className="text-sm text-gray-200">{amenity}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* House Rules */}
            {pg.rules && pg.rules.length > 0 && (
              <div className="bg-gray-900/60 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
                <h2 className="text-lg font-semibold text-white mb-4">House Rules</h2>
                <ul className="space-y-2">
                  {pg.rules.map((rule) => (
                    <li key={rule} className="flex items-start gap-3 text-gray-300">
                      <div className="w-5 h-5 rounded-full bg-violet-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <CheckCircle2 className="w-3 h-3 text-violet-400" />
                      </div>
                      {rule}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Nearby */}
            {pg.nearbyPlaces && pg.nearbyPlaces.length > 0 && (
              <div className="bg-gray-900/60 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
                <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <Navigation className="w-5 h-5 text-violet-400" /> Nearby Places
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {pg.nearbyPlaces.map((place) => (
                    <div key={place.name} className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/8">
                      <span className="text-sm text-gray-200">{place.name}</span>
                      <span className="text-xs font-medium text-violet-400 bg-violet-500/10 px-2 py-1 rounded-full">{place.distance}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Reviews */}
            {pg.reviews && pg.reviews.length > 0 && (
              <div className="bg-gray-900/60 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
                <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <Star className="w-5 h-5 text-amber-400" /> Reviews
                  <span className="text-sm font-normal text-gray-500">({pg.reviewsCount})</span>
                </h2>
                <div className="space-y-4">
                  {pg.reviews.map((review, i) => (
                    <div key={i} className="border-b border-white/5 pb-4 last:border-0 last:pb-0">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center text-xs font-bold">
                            {review.name[0]}
                          </div>
                          <div>
                            <div className="font-medium text-white text-sm">{review.name}</div>
                            <div className="text-xs text-gray-500 flex items-center gap-1"><Clock className="w-3 h-3" />{review.date}</div>
                          </div>
                        </div>
                        <div className="flex gap-0.5">
                          {Array.from({ length: 5 }).map((_, si) => (
                            <Star key={si} className={`w-3.5 h-3.5 ${si < review.rating ? "text-amber-400 fill-amber-400" : "text-gray-600"}`} />
                          ))}
                        </div>
                      </div>
                      <p className="text-sm text-gray-300 ml-11">{review.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            <div className="bg-gray-900/80 backdrop-blur-xl border border-violet-500/20 rounded-2xl p-6 sticky top-4 shadow-xl shadow-violet-500/5">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center font-bold text-lg">
                  {pg.ownerName ? pg.ownerName[0] : "O"}
                </div>
                <div>
                  <div className="font-semibold text-white">{pg.ownerName || "PG Owner"}</div>
                  <div className="text-xs text-emerald-400 flex items-center gap-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Usually responds in 1 hour
                  </div>
                </div>
              </div>
              <div className="space-y-3">
                <button onClick={() => setShowContactModal(true)} className="w-full py-3 bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-500 hover:to-pink-500 text-white rounded-xl font-semibold transition-all transform hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2">
                  <Phone className="w-4 h-4" /> Request Contact
                </button>
                <Link href={`/messages?to=${pg.ownerId || pg.id}&name=${encodeURIComponent(pg.ownerName || "PG Owner")}&type=owner&pgName=${encodeURIComponent(pg.name)}`} className="w-full py-3 bg-white/10 hover:bg-white/15 text-white rounded-xl font-medium transition-all flex items-center justify-center gap-2 border border-white/10">
                  <MessageSquare className="w-4 h-4" /> Message Owner
                </Link>
                <button onClick={toggleSave} className={`w-full py-3 rounded-xl font-medium transition-all flex items-center justify-center gap-2 border ${isSaved ? "bg-rose-500/20 border-rose-500/30 text-rose-400" : "bg-white/5 border-white/10 text-gray-300 hover:bg-white/10"}`}>
                  <Heart className={`w-4 h-4 ${isSaved ? "fill-rose-400" : ""}`} />
                  {isSaved ? "Saved" : "Save PG"}
                </button>
              </div>
              <div className="mt-5 pt-5 border-t border-white/10 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Starting at</span>
                  <span className="font-semibold text-white">₹{pg.price.toLocaleString()}/mo</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Allowed</span>
                  <span className="font-medium text-white">{pg.gender}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Room Types</span>
                  <span className="font-medium text-white">{pg.sharing.join(", ")}</span>
                </div>
              </div>
            </div>
            <Link href="/pgs" className="flex items-center gap-2 text-sm text-gray-400 hover:text-violet-400 transition-colors p-3 rounded-xl hover:bg-white/5">
              <ArrowLeft className="w-4 h-4" /> Back to all PGs
            </Link>
          </div>
        </div>
      </div>

      {/* Contact Modal */}
      {showContactModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={() => setShowContactModal(false)}>
          <div className="bg-gray-900 border border-white/15 rounded-2xl p-6 max-w-sm w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-white mb-2">Contact Owner</h3>
            {isAuthenticated ? (
              <>
                <p className="text-gray-400 text-sm mb-5">The owner&apos;s number will be shared with you. Please ensure you are serious about the booking.</p>
                <div className="bg-white/5 rounded-xl p-4 border border-white/10 mb-4 flex items-center gap-3">
                  <Phone className="w-5 h-5 text-violet-400" />
                  <span className="text-white font-semibold tracking-wide">{pg.phone || "+91 98100 00000"}</span>
                </div>
                <button onClick={() => setShowContactModal(false)} className="w-full py-2.5 bg-white/10 hover:bg-white/15 rounded-xl text-sm text-gray-300 transition-colors">Close</button>
              </>
            ) : (
              <>
                <p className="text-gray-400 text-sm mb-5">Please log in to view the owner&apos;s contact details.</p>
                <Link href="/auth/login" className="block w-full py-3 bg-gradient-to-r from-violet-600 to-pink-600 text-white rounded-xl font-semibold text-center mb-3" onClick={() => setShowContactModal(false)}>Log In</Link>
                <button onClick={() => setShowContactModal(false)} className="w-full py-2.5 bg-white/10 hover:bg-white/15 rounded-xl text-sm text-gray-300 transition-colors">Cancel</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
