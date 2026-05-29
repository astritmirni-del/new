import { useRef, useState } from "react";
import { Loader2, Camera, Save, Plus, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { NORTH_MACEDONIA_CITIES } from "@/lib/macedonia";

const DEFAULT_HOURS: Record<string, { open: string; close: string; closed: boolean }> = {
  mon: { open: "09:00", close: "18:00", closed: false },
  tue: { open: "09:00", close: "18:00", closed: false },
  wed: { open: "09:00", close: "18:00", closed: false },
  thu: { open: "09:00", close: "18:00", closed: false },
  fri: { open: "09:00", close: "18:00", closed: false },
  sat: { open: "10:00", close: "16:00", closed: false },
  sun: { open: "10:00", close: "14:00", closed: true },
};

const DAY_LABELS: Record<string, string> = {
  mon: "Hënë", tue: "Martë", wed: "Mërkurë", thu: "Enjte", fri: "Premte", sat: "Shtunë", sun: "Diel",
};

function readImageDims(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.width, height: img.height });
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

export type BusinessProfileEditorBiz = {
  id: string;
  owner_id: string;
  name: string;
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
  loyalty_enabled?: boolean;
  loyalty_rate?: number;
  amenities?: Record<string, boolean> | null;
  show_service_prices?: boolean;
  show_service_duration?: boolean;
  show_service_workers?: boolean;
  verified?: boolean;
};

export function BusinessProfileEditor({
  biz,
  onSaved,
}: {
  biz: BusinessProfileEditorBiz;
  onSaved: () => void;
}) {
  const [name, setName] = useState(biz.name);
  const [city, setCity] = useState(biz.city);
  const [category, setCategory] = useState(biz.category ?? "");
  const [address, setAddress] = useState(biz.address ?? "");
  const [phone, setPhone] = useState(biz.phone ?? "");
  const [description, setDescription] = useState(biz.description ?? "");
  const [coverUrl, setCoverUrl] = useState<string | null>(biz.cover_url);
  const [logoUrl, setLogoUrl] = useState<string | null>(biz.logo_url ?? null);
  const [galleryUrls, setGalleryUrls] = useState<string[]>(biz.gallery_urls ?? []);
  const [hours, setHours] = useState(biz.opening_hours ?? DEFAULT_HOURS);
  const [instant, setInstant] = useState(biz.instant_approval ?? false);
  const [cancelWindow, setCancelWindow] = useState(biz.cancellation_window_hours ?? 24);
  const [verified, setVerified] = useState(Boolean(biz.verified));
  const [showPrices, setShowPrices] = useState(biz.show_service_prices !== false);
  const [busy, setBusy] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);

  const coverRef = useRef<HTMLInputElement>(null);
  const logoRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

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

  const onCover = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) return toast.error("Max 5 MB");
    setUploadingCover(true);
    try {
      setCoverUrl(await uploadFile(file, "cover"));
      toast.success("Foto kapaku u ngarkua");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploadingCover(false);
    }
  };

  const onLogo = async (file: File) => {
    if (file.size > 2 * 1024 * 1024) return toast.error("Logo max 2 MB");
    setUploadingLogo(true);
    try {
      const dims = await readImageDims(file);
      if (dims.width < 200 || dims.height < 200) return toast.error("Logo min 200×200 px");
      setLogoUrl(await uploadFile(file, "logo"));
      toast.success("Logo u ngarkua");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploadingLogo(false);
    }
  };

  const onGallery = async (files: FileList) => {
    if (galleryUrls.length + files.length > 12) return toast.error("Max 12 foto");
    setUploadingGallery(true);
    const added: string[] = [];
    try {
      for (const file of Array.from(files)) {
        if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) continue;
        added.push(await uploadFile(file, `gal-${Math.random().toString(36).slice(2, 6)}`));
      }
      setGalleryUrls((g) => [...g, ...added]);
      if (added.length) toast.success(`${added.length} foto në galeri`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploadingGallery(false);
    }
  };

  const save = async () => {
    if (!name.trim()) return toast.error("Emri është i detyrueshëm");
    setBusy(true);
    const { error } = await supabase.from("businesses").update({
      name: name.trim(),
      city,
      category: category || biz.category,
      address: address || null,
      phone: phone || null,
      description: description || null,
      cover_url: coverUrl,
      logo_url: logoUrl,
      gallery_urls: galleryUrls,
      opening_hours: hours,
      instant_approval: instant,
      cancellation_window_hours: cancelWindow,
      verified,
      show_service_prices: showPrices,
      show_service_duration: biz.show_service_duration !== false,
      show_service_workers: biz.show_service_workers !== false,
    }).eq("id", biz.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Profili i biznesit u ruajt");
    onSaved();
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-5">
      <div>
        <h3 className="text-base font-extrabold text-gray-900">Profili & fotot e biznesit</h3>
        <p className="text-xs text-gray-500 mt-0.5">Ndryshimet shfaqen si te faqja publike e klientëve.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase text-gray-500 mb-2">Foto kapaku</p>
          <div className="aspect-video rounded-xl overflow-hidden bg-gray-100 border relative">
            {coverUrl ? <img src={coverUrl} alt="" className="w-full h-full object-cover object-top" /> : <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">Pa foto</div>}
            {uploadingCover && <div className="absolute inset-0 bg-black/40 flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-white" /></div>}
          </div>
          <input ref={coverRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && void onCover(e.target.files[0])} />
          <button type="button" onClick={() => coverRef.current?.click()} className="mt-2 w-full h-10 rounded-xl bg-gray-100 text-sm font-bold flex items-center justify-center gap-2">
            <Camera className="w-4 h-4" /> {coverUrl ? "Ndrysho kapakun" : "Ngarko kapak"}
          </button>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase text-gray-500 mb-2">Logo</p>
          <div className="w-24 h-24 rounded-2xl overflow-hidden bg-gray-100 border relative">
            {logoUrl ? <img src={logoUrl} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-[10px] text-gray-400">Logo</div>}
            {uploadingLogo && <div className="absolute inset-0 bg-black/40 flex items-center justify-center"><Loader2 className="w-4 h-4 animate-spin text-white" /></div>}
          </div>
          <input ref={logoRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && void onLogo(e.target.files[0])} />
          <button type="button" onClick={() => logoRef.current?.click()} className="mt-2 w-full h-10 rounded-xl bg-gray-100 text-sm font-bold">Ngarko logo</button>
        </div>
      </div>

      <div>
        <p className="text-[11px] font-bold uppercase text-gray-500 mb-2">Galeri ({galleryUrls.length}/12)</p>
        <div className="flex gap-2 flex-wrap mb-2">
          {galleryUrls.map((url, i) => (
            <div key={url} className="relative w-20 h-20 rounded-lg overflow-hidden border">
              <img src={url} alt="" className="w-full h-full object-cover" />
              <button type="button" onClick={() => setGalleryUrls((g) => g.filter((_, idx) => idx !== i))} className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center">
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
        <input ref={galleryRef} type="file" accept="image/*" multiple hidden onChange={(e) => e.target.files && void onGallery(e.target.files)} />
        <button type="button" onClick={() => galleryRef.current?.click()} disabled={uploadingGallery} className="h-10 px-4 rounded-xl border text-sm font-bold flex items-center gap-2">
          {uploadingGallery ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Shto foto
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <label className="block">
          <span className="text-xs font-bold text-gray-600">Emri i biznesit</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full h-10 px-3 rounded-xl border text-sm" />
        </label>
        <label className="block">
          <span className="text-xs font-bold text-gray-600">Qyteti</span>
          <select value={city} onChange={(e) => setCity(e.target.value)} className="mt-1 w-full h-10 px-3 rounded-xl border text-sm">
            {NORTH_MACEDONIA_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="block sm:col-span-2">
          <span className="text-xs font-bold text-gray-600">Adresa</span>
          <input value={address} onChange={(e) => setAddress(e.target.value)} className="mt-1 w-full h-10 px-3 rounded-xl border text-sm" />
        </label>
        <label className="block">
          <span className="text-xs font-bold text-gray-600">Telefon</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 w-full h-10 px-3 rounded-xl border text-sm" />
        </label>
        <label className="block">
          <span className="text-xs font-bold text-gray-600">Kategoria</span>
          <input value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full h-10 px-3 rounded-xl border text-sm" />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-xs font-bold text-gray-600">Përshkrimi</span>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="mt-1 w-full px-3 py-2 rounded-xl border text-sm resize-none" />
        </label>
      </div>

      <div>
        <p className="text-xs font-bold text-gray-600 mb-2">Orari</p>
        <div className="space-y-1.5">
          {Object.keys(DAY_LABELS).map((key) => {
            const d = hours[key] ?? { open: "09:00", close: "18:00", closed: false };
            return (
              <div key={key} className="flex items-center gap-2 text-sm">
                <span className="w-14 font-semibold">{DAY_LABELS[key]}</span>
                <label className="flex items-center gap-1 text-xs">
                  <input type="checkbox" checked={d.closed} onChange={(e) => setHours((h) => ({ ...h, [key]: { ...d, closed: e.target.checked } }))} />
                  Mbyllur
                </label>
                {!d.closed && (
                  <>
                    <input type="time" value={d.open} onChange={(e) => setHours((h) => ({ ...h, [key]: { ...d, open: e.target.value } }))} className="h-8 px-2 rounded border text-xs" />
                    <span>–</span>
                    <input type="time" value={d.close} onChange={(e) => setHours((h) => ({ ...h, [key]: { ...d, close: e.target.value } }))} className="h-8 px-2 rounded border text-xs" />
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={instant} onChange={(e) => setInstant(e.target.checked)} /> Konfirmim i menjëhershëm</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} /> Verified</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={showPrices} onChange={(e) => setShowPrices(e.target.checked)} /> Shfaq çmimet</label>
      </div>

      <button type="button" onClick={() => void save()} disabled={busy} className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-60">
        {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
        Ruaj profilin e biznesit
      </button>
    </div>
  );
}
