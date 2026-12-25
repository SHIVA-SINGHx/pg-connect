"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Building2,
  CheckCircle,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Image as ImageIcon,
} from "lucide-react";
import { api, type RoomTypeCreate } from "@/lib/api";
import { emitRealtimeSync } from "@/lib/realtime-store";
import { useAuth } from "@/lib/auth-context";

const MAX_LISTING_PHOTOS = 8;
const MAX_PHOTO_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_PHOTO_BATCH_BYTES = 30 * 1024 * 1024;

type SelectedPhoto = {
  file: File;
  previewUrl: string;
};

export default function ListYourPGPage() {
  const { user, role, isOwner, isAdmin } = useAuth();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [createdId, setCreatedId] = useState<string>("");
  const [selectedPhotos, setSelectedPhotos] = useState<SelectedPhoto[]>([]);
  const [submitStatus, setSubmitStatus] = useState("");
  const previewUrls = useRef<string[]>([]);

  const [formData, setFormData] = useState({
    name: "",
    area: "Sector 22",
    address: "",
    description: "",
    houseRules: "No smoking inside rooms. Visitors allowed in common lounge till 10 PM.",
    gender: "ANY" as "ANY" | "MALE" | "FEMALE",
    singleRent: "15000",
    singleBeds: "4",
    twinRent: "10000",
    twinBeds: "8",
    tripleRent: "",
    tripleBeds: "6",
    depositMonths: "1",
    mealsIncluded: true,
    hasWifi: true,
    hasPowerBackup: true,
    hasAC: true,
    hasHousekeeping: true,
    hasSecurity: true,
  });

  useEffect(
    () => () => previewUrls.current.forEach((url) => URL.revokeObjectURL(url)),
    []
  );

  const handlePhotoSelection = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (files.length === 0) return;

    if (files.length > MAX_LISTING_PHOTOS) {
      setErrorMsg(`Choose no more than ${MAX_LISTING_PHOTOS} photos.`);
      return;
    }

    if (
      files.some(
        (file) =>
          !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
          file.size > MAX_PHOTO_SIZE_BYTES
      )
    ) {
      setErrorMsg("Use JPEG, PNG, or WebP photos that are each no larger than 10 MB.");
      return;
    }

    if (files.reduce((total, file) => total + file.size, 0) > MAX_PHOTO_BATCH_BYTES) {
      setErrorMsg("The combined photo upload must be no larger than 30 MB.");
      return;
    }

    setErrorMsg("");
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
    const photos = files.map((file) => ({ file, previewUrl: URL.createObjectURL(file) }));
    previewUrls.current = photos.map((photo) => photo.previewUrl);
    setSelectedPhotos(photos);
  };

  const removePhoto = (index: number) => {
    const photo = selectedPhotos[index];
    if (!photo) return;

    URL.revokeObjectURL(photo.previewUrl);
    previewUrls.current = previewUrls.current.filter((url) => url !== photo.previewUrl);
    setSelectedPhotos((current) => current.filter((_, photoIndex) => photoIndex !== index));
  };

  if (!isOwner && !isAdmin) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center animate-fade-in">
        <div className="w-16 h-16 rounded-3xl bg-primary-fixed text-primary flex items-center justify-center mx-auto mb-4 border border-primary/20 shadow-xs">
          <Building2 className="w-8 h-8" />
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-fixed text-primary text-xs font-bold mb-3">
          <ShieldCheck className="w-3.5 h-3.5" />
          PG Owner Authentication Required
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-on-surface mb-2">
          PG Owner Portal Access Only
        </h1>
        <p className="text-sm text-on-surface-variant max-w-lg mx-auto leading-relaxed mb-6">
          To list your PG property and receive tenant inquiries, sign in or register with a <strong>PG Owner</strong> account.
          {user && (
            <span className="block mt-2 text-xs font-semibold text-secondary">
              Currently signed in as: <strong>{user.name}</strong> ({role === "USER" ? "Seeker" : role})
            </span>
          )}
        </p>

        <div className="p-6 rounded-3xl bg-pure-white border border-border-subtle shadow-lg grid grid-cols-2 gap-3 max-w-md mx-auto">
          <Link
            href="/auth/login?role=owner&redirect=/list-your-pg"
            className="py-3 px-4 rounded-xl border border-border-subtle hover:border-primary text-center text-xs font-bold text-on-surface hover:bg-surface-subtle transition-all"
          >
            Sign In as Owner
          </Link>
          <Link
            href="/auth/register?role=owner&redirect=/list-your-pg"
            className="py-3 px-4 rounded-xl bg-gradient-to-r from-primary to-primary-container text-center text-xs font-bold text-white shadow-md transition-all"
          >
            Register as Owner
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSubmitting(true);

    try {
      setSubmitStatus(
        selectedPhotos.length > 0
          ? `Uploading ${selectedPhotos.length} ${selectedPhotos.length === 1 ? "photo" : "photos"}...`
          : "Publishing listing..."
      );
      const uploadedImages =
        selectedPhotos.length > 0
          ? await api.owner.uploadListingImages(selectedPhotos.map((photo) => photo.file))
          : { images: [] };

      setSubmitStatus("Publishing listing...");
      const roomTypes: RoomTypeCreate[] = [];
      const single = parseInt(formData.singleRent, 10);
      const twin = parseInt(formData.twinRent, 10);
      const triple = parseInt(formData.tripleRent, 10);

      if (!isNaN(single) && single > 0) {
        const beds = parseInt(formData.singleBeds, 10) || 4;
        roomTypes.push({
          sharing_type: "SINGLE",
          price_per_month: single,
          total_beds: beds,
          available_beds: beds,
        });
      }
      if (!isNaN(twin) && twin > 0) {
        const beds = parseInt(formData.twinBeds, 10) || 8;
        roomTypes.push({
          sharing_type: "TWIN",
          price_per_month: twin,
          total_beds: beds,
          available_beds: beds,
        });
      }
      if (!isNaN(triple) && triple > 0) {
        const beds = parseInt(formData.tripleBeds, 10) || 6;
        roomTypes.push({
          sharing_type: "TRIPLE",
          price_per_month: triple,
          total_beds: beds,
          available_beds: beds,
        });
      }

      if (roomTypes.length === 0) {
        roomTypes.push({
          sharing_type: "TWIN",
          price_per_month: 10000,
          total_beds: 6,
          available_beds: 6,
        });
      }

      const prices = roomTypes.map((r) => r.price_per_month);
      const minPrice = Math.min(...prices);
      const maxPrice = Math.max(...prices);
      const depositMultiplier = parseInt(formData.depositMonths, 10) || 0;

      const amenities: string[] = [];
      if (formData.hasWifi) amenities.push("wifi");
      if (formData.mealsIncluded) amenities.push("meals");
      if (formData.hasPowerBackup) amenities.push("power-backup");
      if (formData.hasAC) amenities.push("ac");
      if (formData.hasHousekeeping) amenities.push("housekeeping");
      if (formData.hasSecurity) amenities.push("security");

      const created = await api.owner.createListing({
        name: formData.name.trim(),
        area: formData.area,
        address: formData.address.trim() || `${formData.area}, Gurgaon, Haryana`,
        description:
          formData.description.trim() ||
          `Verified ${formData.name.trim()} in ${formData.area}, Gurgaon with zero brokerage.`,
        house_rules: formData.houseRules.trim(),
        price_from: minPrice,
        price_to: maxPrice,
        security_deposit: minPrice * depositMultiplier,
        gender_preference: formData.gender,
        room_types: roomTypes,
        amenities,
        media: uploadedImages.images.map((image, index) => ({
          media_type: "IMAGE",
          storage_path: image.storage_path,
          sort_order: index,
        })),
      });

      setCreatedId(created.id);
      setSubmitted(true);
      emitRealtimeSync("pgs_updated");
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to publish PG listing.");
    } finally {
      setSubmitting(false);
      setSubmitStatus("");
    }
  };

  if (submitted) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center animate-fade-in">
        <div className="w-16 h-16 rounded-full bg-secondary-fixed text-secondary flex items-center justify-center mx-auto mb-4 shadow-sm">
          <CheckCircle className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-on-surface mb-2">Your PG is Now Live!</h1>
        <p className="text-sm text-on-surface-variant leading-relaxed mb-6">
          <strong>{formData.name}</strong> in {formData.area} has been published and is now visible to seekers across PGConnect.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {createdId && (
            <Link
              href={`/pgs/${createdId}`}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white font-bold text-xs shadow-md transition-colors"
            >
              <span>View Live Listing</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
          <Link
            href="/owner/dashboard"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-surface-subtle border border-border-subtle text-on-surface font-bold text-xs hover:bg-surface-muted transition-colors"
          >
            <span>Owner Dashboard</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full animate-fade-in">
      <div className="mb-8 text-center sm:text-left">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-primary uppercase tracking-wider mb-1">
          <Sparkles className="w-4 h-4" />
          PG Owner Portal
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-on-surface">
          List Your PG Property in Gurgaon
        </h1>
        <p className="text-xs text-on-surface-variant mt-1">
          Publish your property directly to verified seekers in Gurgaon with zero brokerage.
        </p>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-3 gap-2 mb-8">
        {[
          { stepNum: 1, title: "1. Basic Details" },
          { stepNum: 2, title: "2. Rooms & Pricing" },
          { stepNum: 3, title: "3. Amenities & Photo" },
        ].map((s) => (
          <div
            key={s.stepNum}
            className={`p-2.5 rounded-xl text-center text-xs font-bold border transition-colors ${
              step === s.stepNum
                ? "bg-primary text-white border-primary shadow-xs"
                : step > s.stepNum
                ? "bg-secondary-fixed text-on-secondary-fixed border-secondary"
                : "bg-surface-subtle text-on-surface-variant border-border-subtle"
            }`}
          >
            {s.title}
          </div>
        ))}
      </div>

      {errorMsg && (
        <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-accent-rose text-xs font-bold">
          {errorMsg}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-pure-white p-6 sm:p-8 rounded-3xl border border-border-subtle shadow-xs flex flex-col gap-6"
      >
        {step === 1 && (
          <div className="flex flex-col gap-4">
            <h3 className="text-base font-black text-on-surface">Property Location &amp; Name</h3>

            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Property / PG Name *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Royal Residency Co-Living"
                className="w-full px-4 py-2.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-medium text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Gurgaon Locality *
                </label>
                <select
                  value={formData.area}
                  onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-semibold text-on-surface cursor-pointer"
                >
                  <option value="Sector 22">Sector 22 (Near Maruti Gate)</option>
                  <option value="Cyber City">Cyber City / DLF Phase 2</option>
                  <option value="Udyog Vihar">Udyog Vihar (Phase 1-5)</option>
                  <option value="DLF Phase 3">DLF Phase 3</option>
                  <option value="Golf Course Road">Golf Course Road</option>
                  <option value="Sohna Road">Sohna Road</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Target Tenant Type *
                </label>
                <select
                  value={formData.gender}
                  onChange={(e) =>
                    setFormData({ ...formData, gender: e.target.value as "ANY" | "MALE" | "FEMALE" })
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-semibold text-on-surface cursor-pointer"
                >
                  <option value="ANY">Unisex / Co-Living</option>
                  <option value="MALE">Boys PG Only</option>
                  <option value="FEMALE">Girls PG Only</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Complete Street Address &amp; Landmark *
              </label>
              <input
                type="text"
                required
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="House / Plot No., Sector, Nearest Metro"
                className="w-full px-4 py-2.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-medium text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe food quality, metro distance, room vibe..."
                className="w-full px-4 py-2.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-medium text-on-surface focus:outline-none focus:border-primary resize-none"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                if (!formData.name.trim() || !formData.address.trim()) {
                  setErrorMsg("Please fill Property Name and Address.");
                  return;
                }
                setErrorMsg("");
                setStep(2);
              }}
              className="mt-2 w-full py-3 rounded-xl bg-primary hover:bg-primary-container text-white text-xs font-bold shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Next: Room Pricing</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-4">
            <h3 className="text-base font-black text-on-surface">Monthly Rent &amp; Bed Counts</h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-2xl bg-surface-subtle border border-border-subtle space-y-2">
                <label className="block text-xs font-bold text-on-surface">Single Room (₹)</label>
                <input
                  type="number"
                  placeholder="15000"
                  value={formData.singleRent}
                  onChange={(e) => setFormData({ ...formData, singleRent: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-pure-white border border-border-subtle text-xs font-bold text-on-surface"
                />
                <input
                  type="number"
                  placeholder="Beds (e.g. 4)"
                  value={formData.singleBeds}
                  onChange={(e) => setFormData({ ...formData, singleBeds: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-pure-white border border-border-subtle text-[11px] text-on-surface-variant"
                />
              </div>

              <div className="p-3 rounded-2xl bg-surface-subtle border border-border-subtle space-y-2">
                <label className="block text-xs font-bold text-on-surface">Twin Sharing (₹)</label>
                <input
                  type="number"
                  placeholder="10000"
                  value={formData.twinRent}
                  onChange={(e) => setFormData({ ...formData, twinRent: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-pure-white border border-border-subtle text-xs font-bold text-on-surface"
                />
                <input
                  type="number"
                  placeholder="Beds (e.g. 8)"
                  value={formData.twinBeds}
                  onChange={(e) => setFormData({ ...formData, twinBeds: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-pure-white border border-border-subtle text-[11px] text-on-surface-variant"
                />
              </div>

              <div className="p-3 rounded-2xl bg-surface-subtle border border-border-subtle space-y-2">
                <label className="block text-xs font-bold text-on-surface">Triple Sharing (₹)</label>
                <input
                  type="number"
                  placeholder="Optional"
                  value={formData.tripleRent}
                  onChange={(e) => setFormData({ ...formData, tripleRent: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-pure-white border border-border-subtle text-xs font-bold text-on-surface"
                />
                <input
                  type="number"
                  placeholder="Beds (e.g. 6)"
                  value={formData.tripleBeds}
                  onChange={(e) => setFormData({ ...formData, tripleBeds: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-pure-white border border-border-subtle text-[11px] text-on-surface-variant"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Security Deposit
              </label>
              <select
                value={formData.depositMonths}
                onChange={(e) => setFormData({ ...formData, depositMonths: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs font-semibold text-on-surface"
              >
                <option value="1">1 Month Rent</option>
                <option value="2">2 Months Rent</option>
                <option value="0">Zero Deposit</option>
              </select>
            </div>

            <div className="flex items-center gap-3 mt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2.5 rounded-xl bg-surface-muted text-on-surface text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="flex-1 py-3 rounded-xl bg-primary hover:bg-primary-container text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Next: Amenities &amp; Photo</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="flex flex-col gap-4">
            <h3 className="text-base font-black text-on-surface">Amenities &amp; Property Photo</h3>

            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  { label: "Homely Meals (3 Times)", key: "mealsIncluded" },
                  { label: "High-Speed WiFi", key: "hasWifi" },
                  { label: "Power Backup (24x7)", key: "hasPowerBackup" },
                  { label: "Air Conditioning (AC)", key: "hasAC" },
                  { label: "Daily Housekeeping", key: "hasHousekeeping" },
                  { label: "24/7 Security & CCTV", key: "hasSecurity" },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-2 p-3 bg-surface-subtle rounded-xl border border-border-subtle cursor-pointer hover:bg-surface-muted transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(formData[item.key])}
                    onChange={(e) => setFormData({ ...formData, [item.key]: e.target.checked })}
                    className="w-4 h-4 accent-primary"
                  />
                  <span className="text-xs font-medium text-on-surface">{item.label}</span>
                </label>
              ))}
            </div>

            <div>
              <label
                htmlFor="listing-photos"
                className="block text-xs font-semibold text-on-surface-variant mb-1 flex items-center gap-1.5"
              >
                <ImageIcon className="w-3.5 h-3.5 text-primary" /> Property Photos
              </label>
              <input
                id="listing-photos"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handlePhotoSelection}
                className="block w-full text-xs text-on-surface-variant file:mr-3 file:rounded-lg file:border-0 file:bg-primary-fixed file:px-3 file:py-2 file:text-xs file:font-bold file:text-primary"
              />
              <p className="mt-1 text-[11px] text-on-surface-variant">
                Up to 8 JPEG, PNG, or WebP photos; 10 MB each. Photos are resized and optimized on upload.
              </p>
              {selectedPhotos.length > 0 && (
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {selectedPhotos.map((photo, index) => (
                    <div
                      key={`${photo.file.name}-${index}`}
                      className="relative aspect-square overflow-hidden rounded-xl border border-border-subtle"
                    >
                      <Image
                        src={photo.previewUrl}
                        alt={`Selected property photo ${index + 1}`}
                        width={320}
                        height={320}
                        unoptimized
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        aria-label={`Remove photo ${index + 1}`}
                        onClick={() => removePhoto(index)}
                        className="absolute right-1 top-1 rounded-lg bg-black/70 px-2 py-1 text-[10px] font-bold text-white"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                House Rules
              </label>
              <input
                type="text"
                value={formData.houseRules}
                onChange={(e) => setFormData({ ...formData, houseRules: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-surface-subtle border border-border-subtle text-xs text-on-surface"
              />
            </div>

            <div className="flex items-center gap-3 mt-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2.5 rounded-xl bg-surface-muted text-on-surface text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-primary to-primary-container text-white text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{submitting ? submitStatus || "Publishing..." : "Publish PG"}</span>
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
