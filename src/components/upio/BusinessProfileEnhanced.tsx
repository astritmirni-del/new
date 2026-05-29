import { useState } from "react";
import { Loader2, Save, Camera, Plus, X, AlertCircle, CheckCircle2, Info, Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { NORTH_MACEDONIA_CITIES } from "@/lib/macedonia";

import { AMENITY_DEFS, normalizeAmenities } from "@/lib/amenities";
import VerifiedBadge from "./VerifiedBadge";

import VerificationToggle from "./VerificationToggle";

const BUSINESS_CATEGORIES = [
  "Berber", "Salon", "Dentist", "Restaurant", "Hotel", "Fitness",
  "Clinic", "Car Service", "Phone Repair", "Tattoo", "Photography",
  "Veterinary", "Cleaning", "Lawyer", "Real Estate", "Travel"
];

export type BusinessProfileBiz = {
  id: string;
  owner_id: string;
  name: string;
  slug?: string | null;
  city: string;
  category?: string;
  address: string | null;
  phone: string | null;
  description: string | null;
  cover_url: string | null;
  logo_url?: string | null;
  gallery_urls?: string[] | null;
  opening_hours?: Record<string, { open: string; close: string; closed: boolean }> | null;
  is_on_holiday?: boolean;
  holiday_until?: string | null;
  instant_approval?: boolean;
  cancellation_window_hours?: number;
  verified_tier?: "unverified" | "blue" | "gold";
  is_vip?: boolean;
  amenities?: Record<string, boolean> | null;
  badges?: string[] | null;
  show_service_prices?: boolean;
  show_service_duration?: boolean;
  show_service_workers?: boolean;
};

interface Props {
  biz: BusinessProfileBiz;
  onSaved: () => void;
}

export function BusinessProfileEnhanced({ biz, onSaved }: Props) {
  const [tab, setTab] = useState<"basic" | "hours" | "images" | "settings" | "amenities">("basic");
  const [busy, setBusy] = useState(false);
  
  // Basic Info
  const [name, setName] = useState(biz.name);
  const [slug, setSlug] = useState(biz.slug ?? "");
  const [city, setCity] = useState(biz.city);
  const [category, setCategory] = useState(biz.category ?? "");
  const [address, setAddress] = useState(biz.address ?? "");
  const [phone, setPhone] = useState(biz.phone ?? "");
  const [description, setDescription] = useState(biz.description ?? "");
  
  // Hours
  const [hours, setHours] = useState(biz.opening_hours ?? getDefaultHours());
  
  // Images
  const [coverUrl, setCoverUrl] = useState<string | null>(biz.cover_url);
  const [logoUrl, setLogoUrl] = useState<string | null>(biz.logo_url ?? null);
  const [galleryUrls, setGalleryUrls] = useState<string[]>(biz.gallery_urls ?? []);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  
  // Settings
  const [instant, setInstant] = useState(biz.instant_approval ?? false);
  const [cancelWindow, setCancelWindow] = useState(biz.cancellation_window_hours ?? 24);
  const [onHoliday, setOnHoliday] = useState(biz.is_on_holiday ?? false);
  const [holidayUntil, setHolidayUntil] = useState(biz.holiday_until ?? "");
  const [showPrices, setShowPrices] = useState(biz.show_service_prices !== false);
  const [showDuration, setShowDuration] = useState(biz.show_service_duration !== false);
  const [showWorkers, setShowWorkers] = useState(biz.show_service_workers !== false);
  
  // Amenities
  const [amenityState, setAmenityState] = useState(() => normalizeAmenities(biz.amenities));

  const save = async () => {
    if (!name.trim()) return toast.error("Emri i biznesit është i detyrueshëm");
    if (!city.trim()) return toast.error("Qyteti është i detyrueshëm");
    
    setBusy(true);
    try {
      const { error } = await supabase.from("businesses").update({
        name: name.trim(),
        slug: slug.trim() || null,
        city,
        category,
        address: address || null,
        phone: phone || null,
        description: description || null,
        cover_url: coverUrl,
        logo_url: logoUrl,
        gallery_urls: galleryUrls,
        opening_hours: hours,
        instant_approval: instant,
        cancellation_window_hours: cancelWindow,
        is_on_holiday: onHoliday,
        holiday_until: onHoliday ? holidayUntil : null,
        show_service_prices: showPrices,
        show_service_duration: showDuration,
        show_service_workers: showWorkers,
        amenities: amenityState,
      }).eq("id", biz.id);

      if (error) throw error;
      toast.success("Profili i biznesit u ruajt me sukses");
      onSaved();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const uploadFile = async (file: File, suffix: string) => {
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${biz.owner_id}/${biz.id}-${suffix}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("business-covers").upload(path, file, {
      upsert: true,
      contentType: file.type,
    });
    if (error) throw error;
    const { data: pub } = supabase.storage.from("business-covers").getPublicUrl(path);
    return pub.publicUrl;
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast.error("Max 5 MB");
    
    setUploadingCover(true);
    try {
      setCoverUrl(await uploadFile(file, "cover"));
      toast.success("Foto kapaku u ngarkua");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setUploadingCover(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return toast.error("Max 2 MB");
    
    setUploadingLogo(true);
    try {
      setLogoUrl(await uploadFile(file, "logo"));
      toast.success("Logo u ngarkua");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || galleryUrls.length + files.length > 12) return toast.error("Max 12 foto");
    
    const added: string[] = [];
    try {
      for (const file of Array.from(files)) {
        if (file.type.startsWith("image/") && file.size <= 5 * 1024 * 1024) {
          added.push(await uploadFile(file, `gal-${Math.random().toString(36).slice(2, 6)}`));
        }
      }
      setGalleryUrls(g => [...g, ...added]);
      if (added.length) toast.success(`${added.length} foto u shtuhen`);
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm">
      {/* Header */}
      <div className="px-6 py-5 border-b border-gray-200">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
              Profili i biznesit
              <span>{biz.verified_tier && <VerifiedBadge tier={biz.verified_tier} />}</span>
            </h2>
            <p className="text-sm text-gray-600 mt-1">Menaxhoni të gjithë detajet e biznesit tuaj në një vend</p>
          </div>
          <div className="ml-4">
            <VerificationToggle entity="business" id={biz.id} currentTier={biz.verified_tier} onUpdated={() => {}} />
          </div>
          <button
            onClick={() => void save()}
            disabled={busy}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center gap-2 disabled:opacity-60"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Ruaj ndryshimet
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-gray-200">
          {["basic", "hours", "images", "amenities", "settings"].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t as any)}
              className={`px-4 py-2.5 font-semibold text-sm border-b-2 transition ${
                tab === t
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-600 hover:text-gray-900"
              }`}
            >
              {t === "basic" && "Bazat"}
              {t === "hours" && "Orarit"}
              {t === "images" && "Fotot"}
              {t === "amenities" && "Amenitete"}
              {t === "settings" && "Cilësimet"}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {tab === "basic" && (
          <div className="space-y-4 max-w-2xl">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Emri i biznesit *</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
                placeholder="P.sh. Floktar Barber Studio"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Slug (URL)</label>
                <input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
                  placeholder="floktar-barber"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Qyteti *</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
                >
                  {NORTH_MACEDONIA_CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Kategoria</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
                >
                  <option value="">Zgjidh kategorinë</option>
                  {BUSINESS_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Telefoni</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
                  placeholder="+389 2 123 4567"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Adresa</label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
                placeholder="Rr. Emri i rrugës, numri i ndërtesës"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Përshkrimi</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm resize-none"
                placeholder="Përshkruaj biznesin tuaj, specialitetet, përvojën..."
              />
              <p className="text-xs text-gray-500 mt-1">{description.length}/500 karaktere</p>
            </div>
          </div>
        )}

        {tab === "hours" && (
          <div className="space-y-4 max-w-2xl">
            <p className="text-sm text-gray-600 mb-4">Vendosni orarin e punës për çdo ditë të javës</p>
            {Object.entries(hours).map(([day, times]) => (
              <div key={day} className="flex items-center gap-3">
                <span className="w-20 font-semibold text-gray-700 capitalize">{getDay(day)}</span>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={times.closed}
                    onChange={(e) => setHours(h => ({
                      ...h,
                      [day]: { ...times, closed: e.target.checked }
                    }))}
                    className="rounded"
                  />
                  <span className="text-sm text-gray-600">Mbyllur</span>
                </label>
                {!times.closed && (
                  <div className="flex items-center gap-2 ml-auto">
                    <input
                      type="time"
                      value={times.open}
                      onChange={(e) => setHours(h => ({
                        ...h,
                        [day]: { ...times, open: e.target.value }
                      }))}
                      className="px-3 py-2 rounded-lg border border-gray-300 text-sm"
                    />
                    <span className="text-gray-600">–</span>
                    <input
                      type="time"
                      value={times.close}
                      onChange={(e) => setHours(h => ({
                        ...h,
                        [day]: { ...times, close: e.target.value }
                      }))}
                      className="px-3 py-2 rounded-lg border border-gray-300 text-sm"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === "images" && (
          <div className="space-y-6 max-w-3xl">
            {/* Cover */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-3">Foto kapaku (16:9)</label>
              <div className="aspect-video bg-gray-100 rounded-xl overflow-hidden border border-gray-300 relative">
                {coverUrl ? (
                  <img src={coverUrl} alt="" className="w-full h-full object-cover object-top" />
                ) : (
                  <div className="flex items-center justify-center text-gray-400">Pa foto</div>
                )}
                {uploadingCover && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-white" />
                  </div>
                )}
              </div>
              <label className="inline-block mt-3 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 rounded-xl cursor-pointer">
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={handleCoverUpload}
                  disabled={uploadingCover}
                />
                <span className="text-sm font-bold flex items-center gap-2">
                  <Camera className="w-4 h-4" />
                  {coverUrl ? "Ndryshoji kapakun" : "Ngarko kapakun"}
                </span>
              </label>
            </div>

            {/* Logo */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-3">Logo (1:1, min 200×200)</label>
              <div className="w-32 h-32 bg-gray-100 rounded-xl overflow-hidden border border-gray-300 relative">
                {logoUrl ? (
                  <img src={logoUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="flex items-center justify-center text-xs text-gray-400">Logo</div>
                )}
                {uploadingLogo && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                  </div>
                )}
              </div>
              <label className="inline-block mt-3 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 rounded-xl cursor-pointer">
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={handleLogoUpload}
                  disabled={uploadingLogo}
                />
                <span className="text-sm font-bold flex items-center gap-2">
                  <Camera className="w-4 h-4" />
                  Ngarko logo
                </span>
              </label>
            </div>

            {/* Gallery */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-3">Galeria ({galleryUrls.length}/12)</label>
              <div className="grid grid-cols-4 gap-2 mb-3">
                {galleryUrls.map((url, i) => (
                  <div key={url} className="relative aspect-square rounded-lg overflow-hidden border border-gray-300">
                    <img src={url} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setGalleryUrls(g => g.filter((_, idx) => idx !== i))}
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <label className="inline-block px-4 py-2.5 bg-gray-100 hover:bg-gray-200 rounded-xl cursor-pointer">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={handleGalleryUpload}
                  disabled={galleryUrls.length >= 12}
                />
                <span className="text-sm font-bold flex items-center gap-2">
                  <Plus className="w-4 h-4" />
                  Shto foto
                </span>
              </label>
            </div>
          </div>
        )}

        {tab === "amenities" && (
          <div className="space-y-4 max-w-2xl">
            <p className="text-sm text-gray-600 mb-4">Zgjidh lehtësirat që shfaqen te profili publik</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {AMENITY_DEFS.map((a) => (
                <label key={a.key} className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={amenityState[a.key]}
                    onChange={(e) => setAmenityState((s) => ({ ...s, [a.key]: e.target.checked }))}
                    className="w-4 h-4 accent-primary"
                  />
                  <span className="text-sm text-gray-700 font-medium">{a.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {tab === "settings" && (
          <div className="space-y-6 max-w-2xl">
            {/* Holiday Status */}
            <div className="border border-gray-200 rounded-xl p-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onHoliday}
                  onChange={(e) => setOnHoliday(e.target.checked)}
                  className="w-5 h-5"
                />
                <div>
                  <p className="font-semibold text-gray-900">Biznes në pushim</p>
                  <p className="text-sm text-gray-600">Mos prijo rezervime për një periudhë</p>
                </div>
              </label>
              {onHoliday && (
                <input
                  type="date"
                  value={holidayUntil}
                  onChange={(e) => setHolidayUntil(e.target.value)}
                  className="mt-3 px-4 py-2 rounded-lg border border-gray-300 text-sm w-full"
                />
              )}
            </div>

            {/* Booking Settings */}
            <div className="border border-gray-200 rounded-xl p-4 space-y-4">
              <div>
                <p className="font-semibold text-gray-900 mb-2">Përmiresimi i menjëhershëm</p>
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={instant}
                    onChange={(e) => setInstant(e.target.checked)}
                    className="w-4 h-4"
                  />
                  <span className="text-sm text-gray-700">Miratin rezervimet automatikisht</span>
                </label>
              </div>
              <div>
                <p className="font-semibold text-gray-900 mb-2">Dritare anulimi (orë)</p>
                <input
                  type="number"
                  value={cancelWindow}
                  onChange={(e) => setCancelWindow(Math.max(0, parseInt(e.target.value)))}
                  min="0"
                  max="720"
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 text-sm"
                />
              </div>
            </div>

            {/* Display Settings */}
            <div className="border border-gray-200 rounded-xl p-4 space-y-3">
              <p className="font-semibold text-gray-900">Shfaqja e informacionit</p>
              <label className="flex items-center gap-3">
                <input type="checkbox" checked={showPrices} onChange={(e) => setShowPrices(e.target.checked)} className="w-4 h-4" />
                <span className="text-sm text-gray-700">Shfaq çmimet e shërbimeve</span>
              </label>
              <label className="flex items-center gap-3">
                <input type="checkbox" checked={showDuration} onChange={(e) => setShowDuration(e.target.checked)} className="w-4 h-4" />
                <span className="text-sm text-gray-700">Shfaq kohëzgjatjen e shërbimeve</span>
              </label>
              <label className="flex items-center gap-3">
                <input type="checkbox" checked={showWorkers} onChange={(e) => setShowWorkers(e.target.checked)} className="w-4 h-4" />
                <span className="text-sm text-gray-700">Shfaq punonjësit e disponueshëm</span>
              </label>
            </div>

            <p className="text-xs text-muted-foreground border border-dashed rounded-xl p-3">
              Verifikimi Blue/Gold caktohet nga super admini (Kontroll i Verifikimit).
            </p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex justify-end">
        <button
          onClick={() => void save()}
          disabled={busy}
          className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center gap-2 disabled:opacity-60"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Ruaj të gjithë ndryshimet
        </button>
      </div>
    </div>
  );
}

function getDefaultHours() {
  return {
    mon: { open: "09:00", close: "18:00", closed: false },
    tue: { open: "09:00", close: "18:00", closed: false },
    wed: { open: "09:00", close: "18:00", closed: false },
    thu: { open: "09:00", close: "18:00", closed: false },
    fri: { open: "09:00", close: "18:00", closed: false },
    sat: { open: "10:00", close: "16:00", closed: false },
    sun: { open: "10:00", close: "14:00", closed: true },
  };
}

function getDay(key: string) {
  const days: Record<string, string> = {
    mon: "Hënë", tue: "Martë", wed: "Mërkurë", thu: "Enjte", fri: "Premte", sat: "Shtunë", sun: "Diel"
  };
  return days[key] || key;
}
