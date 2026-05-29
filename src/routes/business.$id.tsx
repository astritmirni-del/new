import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Heart, Share2, Star, MapPin, Clock, Phone, MessageCircle, Crown, Zap, Loader2, Send, Users, Building2, Camera, X, Reply, ChevronRight, BadgeCheck, Wifi, Car, CreditCard, Truck, Home, Sparkles, ThumbsUp, Award, Shield, ShieldCheck, Calendar as CalIcon, ImageIcon, Copy, ExternalLink, ChevronLeft, Package, Eye } from "lucide-react";
import { MobileShell } from "@/components/upio/MobileShell";
import { OptimizedImage } from "@/components/upio/OptimizedImage";
import { resolveVerification, VerifiedUsername } from "@/components/upio/VerifiedUsername";
import { BookingCalendar } from "@/components/upio/BookingCalendar";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { coverFor } from "@/hooks/useBusinesses";
import { logoFor } from "@/lib/business-avatar";
import { toast } from "sonner";
import { WaitlistButton } from "@/components/upio/WaitlistButton";
import { ProductsPanel } from "@/components/upio/ProductsPanel";
import { MessageCenter } from "@/components/upio/MessageCenter";
import { formatMKD } from "@/lib/currency";
import { activeAmenities } from "@/lib/amenities";
import { getCoverImageClassName } from "@/lib/profile-hero";
import { getReviewAuthorDisplay } from "@/lib/review-privacy";
import { mergeLocalVerificationOverride } from "@/lib/verification";
import { canUseDatabaseBusinessId, fetchBusinessByRef } from "@/lib/fetch-business";
import type { BusinessPackage } from "@/components/upio/BusinessPackagesPanel";

export const Route = createFileRoute("/business/$id")({
  validateSearch: (s: Record<string, unknown>): { preview?: string } => ({
    preview: typeof s.preview === "string" ? s.preview : undefined,
  }),
  loader: async ({ params }) => {
    const { data } = await fetchBusinessByRef(params.id);
    return { biz: data ? {
      id: data.id,
      name: data.name,
      description: data.description,
      city: data.city,
      category: data.category,
      cover_url: data.cover_url ?? data.coverImage ?? data.backgroundImage ?? data.image ?? null,
      rating: data.rating ?? 0,
      reviews_count: data.reviews_count ?? data.reviews ?? 0,
    } : null };
  },
  head: ({ loaderData }) => {
    const b = loaderData?.biz;
    if (!b) return { meta: [{ title: "Biznesi — UPIO" }] };
    const title = `${b.name} — ${b.city} · UPIO`;
    const desc = (b.description?.slice(0, 155)) ||
      `${b.name} në ${b.city}. Kategoria: ${b.category}. Rezervo online në UPIO.`;
    const img = b.cover_url || undefined;
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "business.business" },
        ...(img ? [{ property: "og:image", content: img }, { name: "twitter:image", content: img }] : []),
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: desc },
      ],
    };
  },
  component: BusinessPage,
});

const DAYS: Array<{ key: string; label: string }> = [
  { key: "mon", label: "Hënë" }, { key: "tue", label: "Martë" }, { key: "wed", label: "Mërkurë" },
  { key: "thu", label: "Enjte" }, { key: "fri", label: "Premte" }, { key: "sat", label: "Shtunë" }, { key: "sun", label: "Diel" },
];

type Biz = any;
type Service = { id: string; name: string; duration_minutes: number; price: number };
type Review = {
  id: string; rating: number; comment: string | null; created_at: string; user_id: string;
  photos: string[]; owner_response: string | null; owner_response_at: string | null; is_hidden: boolean;
  user?: { full_name?: string | null; email?: string | null };
};
type Branch = { id: string; name: string; address: string | null; city: string | null; phone: string | null; is_main: boolean };
type StaffMember = { id: string; full_name: string; role: string; avatar_url: string | null; rating: number };

function BusinessPage() {
  const { id } = Route.useParams();
  const { user, roles, isBusiness, session } = useAuth();
  const { preview } = Route.useSearch();
  const navigate = useNavigate();
  const [b, setB] = useState<Biz | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [packages, setPackages] = useState<BusinessPackage[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [todayViews, setTodayViews] = useState<number | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [posting, setPosting] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const photoRef = useRef<HTMLInputElement>(null);
  const [replyOpen, setReplyOpen] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [isFav, setIsFav] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "services" | "reviews">("overview");
  const [lightbox, setLightbox] = useState<{ photos: string[]; index: number } | null>(null);
  const [reviewFilter, setReviewFilter] = useState<"all" | 5 | 4 | 3 | 2 | 1>("all");

  const openLightbox = (photos: string[], index: number) => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
    }
    setLightbox({ photos, index });
  };

  const closeLightbox = () => {
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
    setLightbox(null);
  };

  useEffect(() => {
    if (!lightbox) {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
      return;
    }

    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    };
  }, [lightbox]);
  const [todayBookings, setTodayBookings] = useState<number>(0);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const isPreviewOwner = preview === "business" && roles.includes("admin");
  const isOwner = !!user && !!b && (b.owner_id === user.id || isPreviewOwner);
  const isPlatformStaff = roles.includes("admin") || roles.includes("moderator");
  const canSeeViews = isOwner || isPlatformStaff;
  const showBusinessPanel = isBusiness || isPreviewOwner;

  const load = async () => {
    const { data: bizFromRef } = await fetchBusinessByRef(id);
    const resolvedBiz = (bizFromRef ?? null) as any;
    const bizId = resolvedBiz?.id ?? id;

    const canUseDb = canUseDatabaseBusinessId(bizId);
    const [{ data: svc }, { data: rv }, { data: br }, { data: st }, pkgRes] = canUseDb
      ? await Promise.all([
          supabase.from("services").select("id,name,duration_minutes,price").eq("business_id", bizId).eq("is_active", true).order("price"),
          supabase.from("reviews").select("id,rating,comment,created_at,user_id,photos,owner_response,owner_response_at,is_hidden").eq("business_id", bizId).eq("is_hidden", false).order("created_at", { ascending: false }).limit(20),
          supabase.from("branches").select("id,name,address,city,phone,is_main").eq("business_id", bizId).eq("is_active", true).order("is_main", { ascending: false }),
          supabase.from("staff").select("id,full_name,role,avatar_url,rating").eq("business_id", bizId).eq("is_active", true).order("created_at"),
          supabase.from("business_packages").select("*").eq("business_id", bizId).eq("is_active", true).order("sort_order").order("created_at"),
        ])
      : [
          { data: [] as Service[], error: null } as any,
          { data: [] as Review[], error: null } as any,
          { data: [] as Branch[], error: null } as any,
          { data: [] as StaffMember[], error: null } as any,
          { data: [] as BusinessPackage[], error: null } as any,
        ];
    const normalizedBiz = resolvedBiz ? mergeLocalVerificationOverride("business", resolvedBiz.id, resolvedBiz) : null;
    setB(normalizedBiz);
    setServices((svc as Service[]) || []);
    
    // Enrich reviews with user profile data
    const enrichedReviews = (rv as Review[]) || [];
    if (enrichedReviews.length > 0) {
      try {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id,full_name,email")
          .in("id", enrichedReviews.map(r => r.user_id));
        
        const profileMap = new Map((profiles || []).map(p => [p.id, p]));
        enrichedReviews.forEach(r => {
          r.user = profileMap.get(r.user_id) || { full_name: null, email: null };
        });
      } catch (err) {
        console.error("Failed to enrich reviews with user data", err);
      }
    }
    
    setReviews(enrichedReviews);
    setBranches((br as Branch[]) || []);
    setStaff((st as StaffMember[]) || []);
    if (!pkgRes.error) setPackages((pkgRes.data as BusinessPackage[]) || []);
    setLoading(false);
  };

  useEffect(() => { void load(); }, [id]);

  // Live availability — count today's active bookings
  useEffect(() => {
    if (!canUseDatabaseBusinessId(id)) {
      setTodayBookings(0);
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    void supabase
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .eq("business_id", id)
      .eq("booking_date", today)
      .in("status", ["pending", "approved"])
      .then(({ count }) => setTodayBookings(count ?? 0));
  }, [id]);

  // Distance — request user geolocation once
  useEffect(() => {
    if (!("geolocation" in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {},
      { enableHighAccuracy: false, timeout: 4000, maximumAge: 600000 }
    );
  }, []);

  // Record view (anon ok); count only for owner / super admin
  useEffect(() => {
    if (loading || !b) return;
    const bizId = id;
    void fetch(`/api/business/view`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessId: bizId, userId: user?.id ?? null }),
    }).catch(() => {});
  }, [loading, b, id, user]);

  useEffect(() => {
    if (loading || !b || !canSeeViews || !session?.access_token) {
      if (!canSeeViews) setTodayViews(null);
      return;
    }
    void fetch(`/api/business/view?businessId=${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((js) => setTodayViews(js?.count ?? 0))
      .catch(() => setTodayViews(null));
  }, [loading, b, id, canSeeViews, session?.access_token]);

  useEffect(() => {
    if (!user || !canUseDatabaseBusinessId(id)) { setIsFav(false); return; }
    void supabase.from("user_favorites").select("id").eq("user_id", user.id).eq("business_id", id).maybeSingle()
      .then(({ data }) => setIsFav(!!data));
  }, [user, id]);

  const toggleFav = async () => {
    if (!user) return navigate({ to: "/auth" });
    if (!canUseDatabaseBusinessId(id)) {
      toast.error("Ky biznes nuk është ende i lidhur me databazën e rezervimeve.");
      return;
    }
    if (isFav) {
      await supabase.from("user_favorites").delete().eq("user_id", user.id).eq("business_id", id);
      setIsFav(false);
      toast.success("U hoq nga të preferuarat");
    } else {
      await supabase.from("user_favorites").insert({ user_id: user.id, business_id: id });
      setIsFav(true);
      toast.success("U shtua te të preferuarat ❤");
    }
  };

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      window.history.back();
      return;
    }
    navigate({ to: "/" });
  };

  const shareBiz = async () => {
    if (!b) return;
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: b.name, text: `${b.name} në UPIO`, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Linku u kopjua");
      }
    } catch { /* ignore */ }
  };

  // Owner management panel
  const [ownerPanelOpen, setOwnerPanelOpen] = useState(false);
  const [ownerBookings, setOwnerBookings] = useState<any[]>([]);
  const [ownerLoading, setOwnerLoading] = useState(false);

  const loadOwnerBookings = async () => {
    setOwnerLoading(true);
    try {
      const { data } = await supabase.from("bookings").select("*").eq("business_id", id).order("booking_date", { ascending: false }).limit(500);
      setOwnerBookings((data as any[]) || []);
    } catch (e) {
      console.error(e);
      toast.error("Gabim gjatë ngarkimit të rezervimeve");
    } finally {
      setOwnerLoading(false);
    }
  };

  const ownerChangeStatus = async (bid: string, status: string) => {
    const { error } = await supabase.from("bookings").update({ status }).eq("id", bid);
    if (error) return toast.error(error.message);
    toast.success("Statusi u përditësua");
    await loadOwnerBookings();
  };

  const submitReview = async () => {
    if (!user) return navigate({ to: "/auth" });
    setPosting(true);
    const { error } = await supabase.from("reviews").insert({
      business_id: id, user_id: user.id, rating, comment: comment.trim() || null, photos,
    });
    setPosting(false);
    if (error) return toast.error(error.message);
    setComment(""); setRating(5); setPhotos([]);
    toast.success("Faleminderit për vlerësimin!");
    void load();
  };

  const onPickPhoto = async (file: File) => {
    if (!user) return;
    if (file.size > 5 * 1024 * 1024) return toast.error("Foto duhet të jetë nën 5 MB");
    if (photos.length >= 4) return toast.error("Maksimumi 4 foto");
    setUploadingPhoto(true);
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${user.id}/${id}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("review-photos").upload(path, file, { upsert: false, contentType: file.type });
    if (error) { setUploadingPhoto(false); return toast.error(error.message); }
    const { data: pub } = supabase.storage.from("review-photos").getPublicUrl(path);
    setPhotos((p) => [...p, pub.publicUrl]);
    setUploadingPhoto(false);
  };

  const submitReply = async (reviewId: string) => {
    if (!replyText.trim()) return toast.error("Shkruani përgjigjen");
    const { error } = await supabase.from("reviews").update({
      owner_response: replyText.trim(),
      owner_response_at: new Date().toISOString(),
    }).eq("id", reviewId);
    if (error) return toast.error(error.message);
    setReplyOpen(null); setReplyText("");
    toast.success("Përgjigja u publikua");
    void load();
  };

  const startChat = async () => {
    if (!user) return navigate({ to: "/auth" });
    if (!b) return;
    const { data: existing } = await supabase
      .from("conversations").select("id")
      .eq("business_id", b.id).eq("customer_id", user.id).maybeSingle();
    let convId = existing?.id;
    if (!convId) {
      const { data: created, error } = await supabase
        .from("conversations").insert({ business_id: b.id, customer_id: user.id }).select("id").single();
      if (error) return toast.error(error.message);
      convId = created.id;
    }
    navigate({ to: "/inbox", search: { c: convId } });
  };

  if (loading) return <MobileShell><div className="p-20 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div></MobileShell>;
  if (!b) return <MobileShell><div className="p-10 text-center"><p>Biznesi nuk u gjet.</p><Link to="/" className="text-primary font-semibold">Kreu</Link></div></MobileShell>;

  const cover = coverFor(b as any);
  const logoUrl = logoFor(b as any);
  const oh = b.opening_hours || {};
  const today = new Date().getDay(); // 0=Sun
  const todayKey = ["sun","mon","tue","wed","thu","fri","sat"][today];
  const todayOh = oh[todayKey];
  const todayLabel = todayOh?.closed ? "Mbyllur sot" : todayOh ? `Sot ${todayOh.open}–${todayOh.close}` : "Orari i papërcaktuar";
  const isOpen = !todayOh?.closed && todayOh && (() => {
    const now = new Date();
    const cur = now.getHours() * 60 + now.getMinutes();
    const [oh1, om1] = todayOh.open.split(":").map(Number);
    const [ch1, cm1] = todayOh.close.split(":").map(Number);
    return cur >= oh1 * 60 + om1 && cur <= ch1 * 60 + cm1;
  })();

  // Aggregate gallery from review photos + cover
  const galleryPhotos: string[] = [
    ...(b.cover_url ? [b.cover_url] : []),
    ...((b as { coverImage?: string | null }).coverImage ? [(b as { coverImage?: string | null }).coverImage as string] : []),
    ...((b as { backgroundImage?: string | null }).backgroundImage ? [(b as { backgroundImage?: string | null }).backgroundImage as string] : []),
    ...((b as { profileImage?: string | null }).profileImage ? [(b as { profileImage?: string | null }).profileImage as string] : []),
    ...((b as { gallery?: string[] | null }).gallery ?? []),
    ...((b as { images?: string[] | null }).images ?? []),
    ...((b as { photos?: string[] | null }).photos ?? []),
    ...((((b as { gallery_urls?: string[] }).gallery_urls) ?? []).filter(Boolean)),
    ...reviews.flatMap((r) => r.photos || []),
  ].filter(Boolean).slice(0, 12);

  // Rating breakdown
  const ratingBreakdown = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((r) => r.rating === star).length,
    pct: reviews.length ? (reviews.filter((r) => r.rating === star).length / reviews.length) * 100 : 0,
  }));

  // Filtered reviews
  const filteredReviews = reviewFilter === "all" ? reviews : reviews.filter((r) => r.rating === reviewFilter);

  const activeAmenitiesList = activeAmenities(b.amenities);

  // Trust signals
  const trustScore = b.trust_score ?? 50;
  const yearsActive = Math.max(1, Math.floor((Date.now() - new Date(b.created_at).getTime()) / (1000 * 60 * 60 * 24 * 365)));
  const businessVerification = resolveVerification((b as any).verification, (b as any).verified_tier, Boolean((b as any).verified), (b as any).badges ?? null);
  // Live availability tone — green (free), yellow (busy), red (full / closed / holiday)
  // Heuristic: bookings per business per day. <5 = green, 5-12 = yellow, 12+ = red.
  const busyTone =
    todayBookings >= 12 ? "red" : todayBookings >= 5 ? "yellow" : "green";
  const availabilityTone = b.is_on_holiday
    ? "red"
    : todayOh?.closed
      ? "red"
      : !isOpen
        ? "yellow"
        : busyTone;
  const availabilityLabel = b.is_on_holiday
    ? "Në pushim"
    : todayOh?.closed
      ? "Mbyllur sot"
      : !isOpen
        ? "Jashtë orarit"
        : availabilityTone === "green"
          ? "I lirë sot"
          : availabilityTone === "yellow"
            ? "Mesatarisht i zënë"
            : "Shumë i zënë sot";
  const availabilityClass = availabilityTone === "green"
    ? "text-emerald-600"
    : availabilityTone === "yellow"
      ? "text-amber-600"
      : "text-destructive";
  const availabilityDot = availabilityTone === "green"
    ? "bg-emerald-500"
    : availabilityTone === "yellow"
      ? "bg-amber-500"
      : "bg-destructive";

  // Distance from user to business (Haversine, km)
  const distanceKm: number | null = (() => {
    if (!userCoords || !b.lat || !b.lng) return null;
    const toRad = (n: number) => (n * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(b.lat - userCoords.lat);
    const dLng = toRad(b.lng - userCoords.lng);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(userCoords.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  })();

  // Visibility toggles set by the business owner
  const showPrices = (b as { show_service_prices?: boolean }).show_service_prices !== false;
  const showDuration = (b as { show_service_duration?: boolean }).show_service_duration !== false;
  const showWorkers = (b as { show_service_workers?: boolean }).show_service_workers !== false;
  const publicBadges = [
    ...(Boolean((b as { verified?: boolean }).verified) ? ["Verified"] : []),
    ...(b.rating >= 4.8 ? ["Top Rated"] : []),
    ...(b.reviews_count >= 25 ? ["Most Booked"] : []),
    ...(b.instant_approval ? ["Fast Response"] : []),
    ...(b.is_vip ? ["VIP Trusted"] : []),
    ...(((b.badges as string[] | undefined) ?? []).filter(Boolean)),
  ].filter((value, index, arr) => arr.indexOf(value) === index);

  return (
    <MobileShell hideBell>
      {/* JSON-LD LocalBusiness for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "LocalBusiness",
            name: b.name,
            description: b.description ?? undefined,
            image: cover,
            telephone: b.phone ?? undefined,
            address: {
              "@type": "PostalAddress",
              streetAddress: b.address ?? undefined,
              addressLocality: b.city,
              addressCountry: "MK",
            },
            geo: b.lat && b.lng ? { "@type": "GeoCoordinates", latitude: b.lat, longitude: b.lng } : undefined,
            aggregateRating: b.reviews_count > 0 ? {
              "@type": "AggregateRating",
              ratingValue: Number(b.rating),
              reviewCount: b.reviews_count,
            } : undefined,
          }),
        }}
      />

      {/* HERO — cinematic */}
      <div className="relative aspect-[4/3] overflow-hidden bg-secondary">
        {/* Cover image (fills hero) */}
        {cover && (
          <div className="absolute inset-0 -z-10">
            <OptimizedImage src={cover} alt={`${b.name} cover`} className={getCoverImageClassName()} />
            <div className="absolute inset-0 bg-black/12" />
          </div>
        )}

        {/* Photo count pill (opens gallery) */}
        {galleryPhotos.length > 1 && (
          <button
            onClick={() => openLightbox(galleryPhotos, 0)}
            className="absolute bottom-12 right-5 flex items-center gap-1 px-3 h-8 rounded-full glass text-white text-[11px] font-extrabold press-scale shadow-pop"
          >
            <ImageIcon className="w-3.5 h-3.5" /> {galleryPhotos.length} foto
          </button>
        )}

        {/* Top action bar */}
        <div className="absolute left-4 right-4 flex items-center justify-between z-30" style={{ top: "calc(var(--app-safe-top-tight) + 0.6rem)" }}>
          <button
            type="button"
            onClick={handleBack}
            className="w-10 h-10 rounded-full glass flex items-center justify-center shadow-pop press-scale"
            aria-label="Kthehu"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex gap-2">
            <button onClick={shareBiz} className="w-10 h-10 rounded-full glass flex items-center justify-center shadow-pop press-scale">
              <Share2 className="w-4 h-4" />
            </button>
              <button onClick={toggleFav} className={`w-10 h-10 rounded-full flex items-center justify-center shadow-pop press-scale ${isFav ? "bg-destructive text-destructive-foreground" : "glass"}`}>
              <Heart className={`w-4 h-4 ${isFav ? "fill-current" : ""}`} />
            </button>
              {isOwner && (
                <button onClick={() => { setOwnerPanelOpen(true); void loadOwnerBookings(); }} className="ml-2 px-3 py-2 rounded-full bg-primary text-primary-foreground font-semibold hidden md:inline-block">
                  Menaxho
                </button>
              )}
          </div>
        </div>
        {/* Floating badges — aligned to the right so they do not cover the profile image area */}
        <div className="absolute right-4 left-4 flex flex-wrap justify-end gap-1.5 z-20" style={{ bottom: "0.75rem" }}>
          {/* Live availability pill — green/yellow/red based on today's load */}
          <span
            className={`text-white text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full flex items-center gap-1 shadow-pop ${
              availabilityTone === "green"
                ? "bg-emerald-500"
                : availabilityTone === "yellow"
                  ? "bg-amber-500"
                  : "bg-rose-500"
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-white/90 animate-pulse" />
            {availabilityLabel}
          </span>
          {b.is_on_holiday && (
            <span className="bg-orange-500 text-white text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full shadow-pop">
              Pushim
            </span>
          )}
          {b.license_expires_at && new Date(b.license_expires_at) <= new Date() && (
            <span className="bg-rose-500 text-white text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full shadow-pop">
              Licenca skaduar
            </span>
          )}
          {trustScore >= 80 && (
            <span className="bg-blue-500 text-white text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full flex items-center gap-1 shadow-pop">
              <Shield className="w-3 h-3" /> Trusted
            </span>
          )}
          {b.loyalty_enabled && (
            <span className="bg-purple-500 text-white text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full flex items-center gap-1 shadow-pop">
              <Award className="w-3 h-3" /> Cashback {b.loyalty_rate}%
            </span>
          )}
        </div>
      </div>

      {/* CONTENT — overlapping sheet */}
      <div className="px-5 pt-4 pb-4 -mt-4 relative bg-background rounded-t-[28px] shadow-card">
        {/* Logo (overlaps cover) — badges sit above in hero */}
        {logoUrl && (
          <div className="-mt-12 mb-3 flex items-end gap-3">
            <div className="w-20 h-20 rounded-2xl bg-card border-4 border-background shadow-pop overflow-hidden shrink-0">
              <img src={logoUrl} alt={`${b.name} logo`} className="w-full h-full object-cover" />
            </div>
            <div className="flex flex-wrap gap-1.5 pb-1 min-w-0">
              {b.is_vip && (
                <span className="bg-gradient-vip text-white text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full flex items-center gap-1 shadow-soft">
                  <Crown className="w-3 h-3" /> VIP
                </span>
              )}
              {b.instant_approval && (
                <span className="bg-emerald-500 text-white text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full flex items-center gap-1 shadow-soft">
                  <Zap className="w-3 h-3" /> Konfirmim i menjëhershëm
                </span>
              )}
            </div>
          </div>
        )}
        {!logoUrl && (b.is_vip || b.instant_approval) && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {b.is_vip && (
              <span className="bg-gradient-vip text-white text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full flex items-center gap-1">
                <Crown className="w-3 h-3" /> VIP
              </span>
            )}
            {b.instant_approval && (
              <span className="bg-emerald-500 text-white text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full flex items-center gap-1">
                <Zap className="w-3 h-3" /> Konfirmim i menjëhershëm
              </span>
            )}
          </div>
        )}
        {/* Title block */}
        <div className="flex items-center gap-2 mb-1">
          <p className="text-[10px] font-extrabold text-primary uppercase tracking-[0.18em]">{b.category}</p>
          {b.subcategory && <span className="text-[10px] text-muted-foreground">· {b.subcategory}</span>}
        </div>
        <h1 className="text-[26px] font-extrabold leading-[1.1] tracking-tight mb-2" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
          <VerifiedUsername name={b.name} verification={businessVerification} className="max-w-full" size={14} />
        </h1>

        {/* Stats row pill */}
        <div className="flex items-center gap-2.5 text-[13px] mb-3 flex-wrap">
          <div className="inline-flex items-center gap-1 px-2.5 h-7 bg-foreground text-background rounded-full font-extrabold">
            <Star className="w-3.5 h-3.5 fill-current text-[oklch(0.95_0.14_85)]" />
            {Number(b.rating).toFixed(1)}
            <span className="font-bold opacity-70 ml-0.5">({b.reviews_count})</span>
          </div>
          <span className="inline-flex items-center gap-1 text-muted-foreground"><MapPin className="w-3.5 h-3.5" />{b.city}</span>
          {distanceKm !== null && (
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <MapPin className="w-3.5 h-3.5" />
              {distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${distanceKm.toFixed(1)} km`}
            </span>
          )}
          {todayViews !== null && (
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <Eye className="w-3.5 h-3.5" />
              {todayViews} sot
            </span>
          )}
          <span className={`inline-flex items-center gap-1 font-bold ${availabilityClass}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${availabilityDot} ${availabilityTone === "green" ? "animate-pulse" : ""}`} />
            {availabilityLabel}
            <span className="text-muted-foreground font-normal">· {todayLabel}</span>
          </span>
        </div>

        {/* Premium 4-stat KPI strip */}
        <div className="grid grid-cols-4 gap-1.5 mb-4">
          <div className="bg-card border border-border rounded-2xl p-2 text-center shadow-soft">
            <div className="flex items-center justify-center gap-0.5 text-amber-500">
              <Star className="w-3 h-3 fill-current" />
              <p className="text-sm font-extrabold">{Number(b.rating).toFixed(1)}</p>
            </div>
            <p className="text-[9px] text-muted-foreground font-bold">vlerësim</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-2 text-center shadow-soft">
            <div className="flex items-center justify-center gap-0.5 text-primary">
              <ThumbsUp className="w-3 h-3" />
              <p className="text-sm font-extrabold">{b.reviews_count}</p>
            </div>
            <p className="text-[9px] text-muted-foreground font-bold">review</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-2 text-center shadow-soft">
            <div className="flex items-center justify-center gap-0.5 text-blue-500">
              <Shield className="w-3 h-3" />
              <p className="text-sm font-extrabold">{trustScore}</p>
            </div>
            <p className="text-[9px] text-muted-foreground font-bold">trust</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-2 text-center shadow-soft">
            <div className="flex items-center justify-center gap-0.5 text-emerald-500">
              <CalIcon className="w-3 h-3" />
              <p className="text-sm font-extrabold">{yearsActive}+</p>
            </div>
            <p className="text-[9px] text-muted-foreground font-bold">vite aktiv</p>
          </div>
        </div>

        {/* Tab nav (not sticky on mobile) */}
        <div className="-mx-5 px-5 py-2 mb-4 bg-background/95 backdrop-blur-xl border-b border-border/60">
          <div className="flex gap-1.5">
            {(["overview", "services", "reviews"] as const).map((t) => {
              const lblMap = { overview: "Përmbledhje", services: `Shërbime · ${services.length}`, reviews: `Vlerësime · ${reviews.length}` };
              const active = activeTab === t;
              return (
                <button
                  key={t}
                  onClick={() => setActiveTab(t)}
                  className={`flex-1 h-9 text-[11px] font-extrabold rounded-full transition press-scale ${
                    active ? "bg-foreground text-background shadow-pop" : "bg-secondary text-secondary-foreground"
                  }`}
                >
                  {lblMap[t]}
                </button>
              );
            })}
          </div>
        </div>

        {b.description && <p className="text-sm text-foreground/75 leading-relaxed mb-5">{b.description}</p>}

        {/* OVERVIEW TAB */}
        {activeTab === "overview" && (<>
        {/* Quick actions */}
        <div className="grid grid-cols-4 gap-2 mb-6">
          {[
            { icon: Phone, label: "Telefono", href: b.phone ? `tel:${b.phone}` : undefined, disabled: !b.phone },
            { icon: MessageCircle, label: "Bisedo", onClick: startChat },
            { icon: Share2, label: "Ndaj", onClick: shareBiz },
            { icon: MapPin, label: "Drejtimet", href: b.lat && b.lng ? `https://www.google.com/maps?q=${b.lat},${b.lng}` : `https://www.google.com/maps/search/${encodeURIComponent((b.address||"")+" "+b.city)}`, target: "_blank" },
          ].map((a, i) => {
            const Inner = (
              <>
                <div className="w-9 h-9 rounded-full bg-primary-soft text-primary flex items-center justify-center mb-1.5">
                  <a.icon className="w-4 h-4" />
                </div>
                <span className="text-[11px] font-extrabold">{a.label}</span>
              </>
            );
            const cls = `flex flex-col items-center justify-center py-3 bg-card border border-border/70 rounded-2xl shadow-card press-scale hover:border-primary/40 transition ${a.disabled ? "opacity-40 pointer-events-none" : ""}`;
            return a.href
              ? <a key={i} href={a.href} target={a.target} rel={a.target === "_blank" ? "noreferrer" : undefined} className={cls}>{Inner}</a>
              : <button key={i} onClick={a.onClick} className={cls}>{Inner}</button>;
          })}
        </div>

        {/* Photo gallery */}
        {galleryPhotos.length > 1 && (
          <section className="mb-3">
            <div className="flex items-center justify-between mb-1.5">
              <h2 className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-muted-foreground">Galeri</h2>
              <button onClick={() => openLightbox(galleryPhotos, 0)} className="text-[11px] font-extrabold text-primary press-scale flex items-center gap-0.5">
                Shih të gjitha <ChevronRight className="w-3 h-3" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1 md:gap-1.5">
              {galleryPhotos.slice(0, 6).map((p, i) => (
                  <button key={i} onClick={() => openLightbox(galleryPhotos, i)} className="relative aspect-[4/5] rounded-xl overflow-hidden bg-black/90 shadow-soft press-scale">
                    <OptimizedImage src={p} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
                  {i === 5 && galleryPhotos.length > 6 && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white font-extrabold">
                      +{galleryPhotos.length - 6}
                    </div>
                  )}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Amenities */}
        {activeAmenitiesList.length > 0 && (
          <section className="mb-6">
            <h2 className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-muted-foreground mb-3">Shërbime ekstra</h2>
            <div className="grid grid-cols-3 gap-2">
              {activeAmenitiesList.map((a) => {
                const Icon = a.icon;
                return (
                  <div key={a.key} className="bg-card border border-border rounded-2xl p-3 text-center shadow-soft">
                    <div className="w-9 h-9 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto mb-1.5">
                      <Icon className="w-4 h-4" />
                    </div>
                    <p className="text-[10px] font-extrabold">{a.label}</p>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Trust card */}
        <div className="bg-gradient-to-br from-blue-500/10 via-card to-card border border-blue-500/20 rounded-2xl p-4 mb-6 shadow-soft">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-glow shrink-0">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-extrabold">Biznes i besueshëm</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Trust score <b className="text-foreground">{trustScore}/100</b> · {yearsActive}+ vite në UPIO · {b.reviews_count} review të verifikuara</p>
            </div>
          </div>
        </div>
        </>)}

        {/* SERVICES TAB */}
        {activeTab === "services" && (<>
        <SectionTitle>Shërbimet · {services.length}</SectionTitle>
        {services.length === 0 ? (
          <div className="bg-card border border-dashed border-border rounded-2xl p-8 text-center mb-6">
            <Sparkles className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-50" />
            <p className="text-xs text-muted-foreground">Ende nuk janë shtuar shërbime.</p>
          </div>
        ) : (
          <div className="space-y-2 mb-6">
            {services.map((s, i) => (
              <Link
                key={s.id}
                to="/book/$id" params={{ id: b.id }}
                search={{ service: i } as any}
                className="group flex items-center justify-between bg-card border border-border/70 rounded-2xl px-4 py-3.5 shadow-card press-scale hover:border-primary/40 transition"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold text-sm truncate">{s.name}</p>
                  {showDuration && (
                    <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3" />{s.duration_minutes} min
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0 ml-3">
                  {showPrices && s.price != null && Number(s.price) > 0 && (
                    <p className="font-extrabold text-base text-foreground tracking-tight" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                      {formatMKD(Number(s.price))}
                    </p>
                  )}
                  <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition" />
                </div>
              </Link>
            ))}
          </div>
        )}
        {services.length > 0 && (
          <div className="mb-6">
            <WaitlistButton businessId={b.id} services={services} />
          </div>
        )}

        {packages.length > 0 && (
          <>
            <SectionTitle>Paketa & abonime · {packages.length}</SectionTitle>
            <div className="space-y-2 mb-6">
              {packages.map((p) => (
                <div key={p.id} className="bg-card border border-primary/20 rounded-2xl px-4 py-3.5 shadow-card">
                  <div className="flex items-start gap-2">
                    <Package className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="font-extrabold text-sm">{p.name}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {p.sessions_total} seanca
                        {p.price != null && Number(p.price) > 0 ? ` · ${formatMKD(Number(p.price))}` : ""}
                        {p.validity_days ? ` · vlefshme ${p.validity_days} ditë` : ""}
                      </p>
                      {p.description && <p className="text-xs mt-1 text-foreground/80">{p.description}</p>}
                    </div>
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-2 pl-6">
                    Kontaktoni biznesin ose rezervoni për të aktivizuar paketën.
                  </p>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="mb-6">
          <ProductsPanel businessId={b.id} canEdit={false} />
        </div>
        </>)}

        {activeTab === "overview" && (<>

        {showWorkers && staff.length > 0 && (
          <section className="mb-6">
            <SectionTitle>Stafi</SectionTitle>
            <div className="flex gap-3 overflow-x-auto scrollbar-hide -mx-5 px-5 pb-1">
              {staff.map((s) => (
                <div key={s.id} className="min-w-[100px] bg-card border border-border rounded-2xl p-3 shadow-soft text-center">
                  {s.avatar_url ? (
                    <img src={s.avatar_url} alt={s.full_name} className="w-14 h-14 rounded-full mx-auto object-cover" />
                  ) : (
                    <div className="w-14 h-14 rounded-full mx-auto bg-gradient-primary text-primary-foreground flex items-center justify-center font-extrabold">
                      {s.full_name.split(" ").map((p) => p[0]).slice(0,2).join("").toUpperCase()}
                    </div>
                  )}
                  <p className="text-[12px] font-extrabold mt-1.5 truncate">{s.full_name}</p>
                  <p className="text-[10px] text-muted-foreground capitalize">{s.role}</p>
                  {Number(s.rating) > 0 && (
                    <p className="text-[10px] mt-0.5 flex items-center justify-center gap-0.5">
                      <Star className="w-2.5 h-2.5 fill-[oklch(0.78_0.16_80)] text-[oklch(0.78_0.16_80)]" /> {Number(s.rating).toFixed(1)}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {branches.length > 0 && (
          <section className="mb-6">
            <SectionTitle>Degët</SectionTitle>
            <div className="space-y-2">
              {branches.map((br) => (
                <div key={br.id} className="bg-card border border-border rounded-2xl p-3.5 shadow-soft">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="font-extrabold text-sm">{br.name}</p>
                        {br.is_main && <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700">Kryesore</span>}
                      </div>
                      <p className="text-[11px] text-muted-foreground">{[br.city, br.address].filter(Boolean).join(" · ") || "—"}</p>
                      {br.phone && <a href={`tel:${br.phone}`} className="text-[11px] text-primary font-bold flex items-center gap-1 mt-1"><Phone className="w-3 h-3" /> {br.phone}</a>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Opening hours */}
        <SectionTitle>Orari</SectionTitle>
        <div className="bg-card border border-border rounded-2xl p-4 mb-6 shadow-soft">
          <ul className="space-y-1.5">
            {DAYS.map((d) => {
              const x = oh[d.key];
              const isToday = d.key === todayKey;
              return (
                <li key={d.key} className={`flex items-center justify-between text-sm ${isToday ? "font-bold text-primary" : ""}`}>
                  <span>{d.label}</span>
                  <span className="text-muted-foreground">{x?.closed ? "Mbyllur" : x ? `${x.open} – ${x.close}` : "—"}</span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Map */}
        <SectionTitle>Vendndodhja</SectionTitle>
        <a
          href={b.lat && b.lng ? `https://www.google.com/maps?q=${b.lat},${b.lng}` : `https://www.google.com/maps/search/${encodeURIComponent((b.address||"")+" "+b.city)}`}
          target="_blank" rel="noreferrer"
          className="block rounded-2xl overflow-hidden border border-border shadow-soft mb-6"
        >
          <div className="aspect-[16/10] bg-gradient-to-br from-secondary to-muted relative flex items-center justify-center">
            <div className="absolute inset-0 opacity-40" style={{
              backgroundImage: "linear-gradient(oklch(0.62 0.16 195 / 0.12) 1px, transparent 1px), linear-gradient(90deg, oklch(0.62 0.16 195 / 0.12) 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }} />
            <div className="relative w-12 h-12 rounded-full bg-gradient-primary flex items-center justify-center shadow-glow">
              <MapPin className="w-6 h-6 text-primary-foreground" />
            </div>
          </div>
          <div className="p-3 flex items-center justify-between">
            <p className="text-sm font-medium truncate">{b.address || b.city}, {b.city}</p>
            <span className="text-xs font-bold text-primary">Hap</span>
          </div>
        </a>
        </>)}

        {/* REVIEWS TAB */}
        {activeTab === "reviews" && (<>
        {/* Rating breakdown card */}
        <div className="bg-card border border-border rounded-2xl p-4 mb-3 shadow-soft">
          <div className="flex items-center gap-4">
            <div className="text-center shrink-0">
              <p className="text-4xl font-extrabold leading-none" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                {Number(b.rating).toFixed(1)}
              </p>
              <div className="flex justify-center gap-0.5 mt-1">
                {[1,2,3,4,5].map((n) => (
                  <Star key={n} className={`w-3 h-3 ${n <= Math.round(b.rating) ? "fill-[oklch(0.78_0.16_80)] text-[oklch(0.78_0.16_80)]" : "text-muted-foreground/40"}`} />
                ))}
              </div>
              <p className="text-[10px] text-muted-foreground mt-1">{reviews.length} review</p>
            </div>
            <div className="flex-1 space-y-1">
              {ratingBreakdown.map((r) => (
                <button key={r.star} onClick={() => setReviewFilter(reviewFilter === r.star ? "all" : (r.star as any))} className="w-full flex items-center gap-2 text-[10px] press-scale">
                  <span className={`font-extrabold w-3 ${reviewFilter === r.star ? "text-primary" : ""}`}>{r.star}</span>
                  <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                  <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${reviewFilter === r.star ? "bg-primary" : "bg-amber-400"}`} style={{ width: `${r.pct}%` }} />
                  </div>
                  <span className="text-muted-foreground w-6 text-right">{r.count}</span>
                </button>
              ))}
            </div>
          </div>
          {reviewFilter !== "all" && (
            <button onClick={() => setReviewFilter("all")} className="mt-3 w-full text-[11px] font-extrabold text-primary press-scale flex items-center justify-center gap-1">
              <X className="w-3 h-3" /> Hiq filtrin ({reviewFilter} yje)
            </button>
          )}
        </div>

        {user && (
          <div className="bg-card border border-border rounded-2xl p-4 mb-3 shadow-soft">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Lër një vlerësim</p>
            <div className="flex gap-1 mb-2">
              {[1,2,3,4,5].map((n) => (
                <button key={n} onClick={() => setRating(n)} type="button">
                  <Star className={`w-6 h-6 ${n <= rating ? "fill-[oklch(0.78_0.16_80)] text-[oklch(0.78_0.16_80)]" : "text-muted-foreground"}`} />
                </button>
              ))}
            </div>
            <textarea
              value={comment} onChange={(e) => setComment(e.target.value)}
              rows={3} placeholder="Koment (opsional) — mund të lini vetëm yjet"
              className="w-full px-3 py-2 rounded-xl bg-background border border-border text-sm resize-none"
            />
            {/* Photo upload */}
            <div className="flex gap-2 mt-2 overflow-x-auto pb-1">
              {photos.map((p, i) => (
                <div key={i} className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-border">
                  <img src={p} alt="" className="w-full h-full object-cover" />
                  <button onClick={() => setPhotos((arr) => arr.filter((_, idx) => idx !== i))}
                    className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {photos.length < 4 && (
                <button type="button" onClick={() => photoRef.current?.click()}
                  className="w-16 h-16 rounded-xl border-2 border-dashed border-border flex items-center justify-center text-muted-foreground shrink-0 hover:bg-secondary">
                  {uploadingPhoto ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-5 h-5" />}
                </button>
              )}
              <input ref={photoRef} type="file" accept="image/*" hidden
                onChange={(e) => e.target.files?.[0] && onPickPhoto(e.target.files[0])} />
            </div>
            <button onClick={submitReview} disabled={posting}
              className="mt-2 w-full h-11 rounded-xl bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60">
              {posting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Dërgo vlerësimin
            </button>
          </div>
        )}
        {filteredReviews.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-6">{reviewFilter === "all" ? "Ende nuk ka vlerësime. Bëhuni i pari!" : `Asnjë vlerësim me ${reviewFilter} yje.`}</p>
        ) : (
          <div className="space-y-2">
            {filteredReviews.map((r) => (
              <div key={r.id} className="bg-card border border-border rounded-2xl p-4 shadow-soft">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex items-center gap-1">
                      {[1,2,3,4,5].map((n) => (
                        <Star key={n} className={`w-3.5 h-3.5 ${n <= r.rating ? "fill-[oklch(0.78_0.16_80)] text-[oklch(0.78_0.16_80)]" : "text-muted-foreground/40"}`} />
                      ))}
                    </div>
                    <span className="text-[10px] text-muted-foreground">{new Date(r.created_at).toLocaleDateString("sq-AL")}</span>
                  </div>
                </div>
                <div className="mb-2">
                  <p className="text-xs font-semibold text-muted-foreground">
                    {getReviewAuthorDisplay(
                      isOwner ? "business" : "public",
                      r.user ? { id: r.user_id, full_name: r.user.full_name, email: r.user.email } : null
                    )}
                  </p>
                </div>
                {r.comment ? (
                  <p className="text-sm text-foreground/80">{r.comment}</p>
                ) : (
                  <p className="text-xs text-muted-foreground italic">Vlerësim me yje — pa koment</p>
                )}
                {r.photos && r.photos.length > 0 && (
                  <div className="flex gap-2 mt-2 overflow-x-auto pb-1">
                    {r.photos.map((p, i) => (
                      <button key={i} onClick={() => openLightbox(r.photos, i)} className="shrink-0 press-scale">
                        <img src={p} alt="" className="w-20 h-20 rounded-xl object-cover border border-border" />
                      </button>
                    ))}
                  </div>
                )}
                {r.owner_response && (
                  <div className="mt-3 pl-3 border-l-2 border-primary/40 bg-primary/5 rounded-r-xl p-2.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-primary flex items-center gap-1"><Reply className="w-3 h-3" /> Përgjigja e biznesit</p>
                    <p className="text-xs mt-1 text-foreground/80">{r.owner_response}</p>
                    {r.owner_response_at && <p className="text-[10px] text-muted-foreground mt-1">{new Date(r.owner_response_at).toLocaleDateString("sq-AL")}</p>}
                  </div>
                )}
                {isOwner && !r.owner_response && (
                  <div className="mt-2">
                    {replyOpen === r.id ? (
                      <div className="space-y-2">
                        <textarea value={replyText} onChange={(e) => setReplyText(e.target.value)} rows={2}
                          placeholder="Përgjigjuni publikisht..."
                          className="w-full px-3 py-2 rounded-xl bg-background border border-border text-sm resize-none" />
                        <div className="flex gap-2">
                          <button onClick={() => { setReplyOpen(null); setReplyText(""); }}
                            className="flex-1 h-9 rounded-xl bg-secondary text-secondary-foreground text-xs font-bold">Anulo</button>
                          <button onClick={() => submitReply(r.id)}
                            className="flex-1 h-9 rounded-xl bg-primary text-primary-foreground text-xs font-bold">Publiko</button>
                        </div>
                      </div>
                    ) : (
                      <button onClick={() => { setReplyOpen(r.id); setReplyText(""); }}
                        className="text-[11px] font-bold text-primary flex items-center gap-1 press-scale">
                        <Reply className="w-3 h-3" /> Përgjigjuni
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        </>)}
      </div>

      {/* Spacer so page sections end above the sticky CTA without leaving an oversized white gap */}
      <div style={{ height: "calc(var(--app-nav-height) + 1rem)" }} />

      {/* Sticky book CTA — fund i faqes */}
      <div
        className="fixed left-1/2 -translate-x-1/2 w-full max-w-[480px] px-4 z-80"
        style={{ bottom: "calc(var(--app-shell-bottom-offset) + 0.25rem)" }}
      >
        <Link
          to="/book/$id" params={{ id: b.id }}
          className="flex items-center justify-between gap-2 w-full bg-foreground text-background pl-4 pr-2 py-2 rounded-full shadow-glow press-scale overflow-hidden"
        >
          <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
            {(() => {
              const priced = services.filter((s) => s.price != null && Number(s.price) > 0);
              if (priced.length === 0) {
                return <span className="font-extrabold text-sm whitespace-nowrap truncate">Rezervo tani</span>;
              }
              return (
                <>
                  <span className="text-[11px] font-bold uppercase tracking-wider opacity-70 shrink-0 whitespace-nowrap">Nga</span>
                  <span className="font-extrabold text-base whitespace-nowrap truncate" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                    {formatMKD(Math.min(...priced.map((s) => Number(s.price))))}
                  </span>
                </>
              );
            })()}
          </div>
          <span className="bg-primary text-primary-foreground font-extrabold text-sm px-4 h-10 rounded-full flex items-center gap-1.5 shrink-0 whitespace-nowrap" aria-label="Rezervo tani">
            Rezervo tani <Zap className="w-4 h-4" />
          </span>
        </Link>
      </div>

      {/* Lightbox gallery */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black/95 animate-fade-in"
          style={{ top: 0, left: 0, right: 0, bottom: 0, width: "100vw", height: "100dvh" }}
          onClick={closeLightbox}
        >
          <div
            className="relative flex h-full w-full max-w-[100vw] items-center justify-center overflow-hidden px-3 pb-3 pt-14 sm:px-4 sm:pt-16"
            style={{ minHeight: "100dvh" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="absolute left-0 right-0 top-0 z-20 flex items-center justify-between px-3 sm:px-4"
              style={{ paddingTop: "max(8px, env(safe-area-inset-top, 0px) + 8px)" }}
            >
              <div className="text-foreground text-xs font-extrabold bg-white/95 px-3 py-1 rounded-full border border-border shadow-sm">
                {lightbox.index + 1} / {lightbox.photos.length}
              </div>
              <button
                onClick={closeLightbox}
                aria-label="Mbyll"
                className="w-11 h-11 rounded-full bg-white/95 text-foreground flex items-center justify-center shadow-lg border border-border/60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              className="relative z-10 flex h-[88dvh] w-full max-w-[980px] items-center justify-center overflow-hidden rounded-[28px] bg-black/90 shadow-2xl"
              style={{ minHeight: "88dvh" }}
            >
              <img
                src={lightbox.photos[lightbox.index]}
                alt=""
                className="h-full w-full max-h-[88dvh] max-w-full object-contain"
                style={{ objectPosition: "center", display: "block" }}
              />
            </div>

            {lightbox.index > 0 && (
              <button
                onClick={() => setLightbox({ ...lightbox, index: lightbox.index - 1 })}
                className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white text-foreground flex items-center justify-center shadow-sm border border-border"
                aria-label="I mëparshmi"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            {lightbox.index < lightbox.photos.length - 1 && (
              <button
                onClick={() => setLightbox({ ...lightbox, index: lightbox.index + 1 })}
                className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white text-foreground flex items-center justify-center shadow-sm border border-border"
                aria-label="I ardhshmi"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      )}
      {/* Owner management panel (drawer) */}
      {ownerPanelOpen && b && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-center justify-center" onClick={() => setOwnerPanelOpen(false)}>
          <div className="w-full md:w-3/4 max-h-[90vh] bg-card rounded-t-xl md:rounded-xl p-4 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold">Paneli i Pronarit — Menaxho {b.name}</h2>
              <button onClick={() => setOwnerPanelOpen(false)} className="px-3 py-1 rounded bg-muted">Mbyll</button>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <h3 className="text-sm font-medium mb-2">Rezervimet ({ownerBookings.length})</h3>
                <div className="mb-3">
                  <BookingCalendar
                    bookings={ownerBookings.map((ob) => ({ id: ob.id, booking_date: ob.booking_date, booking_time: ob.booking_time, status: ob.status, total_price: ob.total_price, business_id: ob.business_id, user_id: ob.user_id })) as any}
                    staff={staff.map((s) => ({ id: s.id, full_name: s.full_name }))}
                    customers={[]} 
                    services={services.map((s) => ({ id: s.id, name: s.name })) as any}
                    onChanged={loadOwnerBookings}
                    editable={!!b && (!(b as any).license_expires_at || new Date((b as any).license_expires_at) > new Date())}
                  />
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {ownerLoading ? <p className="text-xs text-muted-foreground">Ngarkim...</p> : ownerBookings.map((ob) => (
                    <div key={ob.id} className="p-2 rounded bg-muted/30 text-sm flex items-center justify-between">
                      <div>
                        <div className="font-medium">{ob.booking_date} · {String(ob.booking_time).slice(0,5)}</div>
                        <div className="text-xs text-muted-foreground">Status: {ob.status} · Klient: {ob.user_id}</div>
                      </div>
                      <div className="flex gap-1">
                        <button disabled={!!b && (b as any).license_expires_at && new Date((b as any).license_expires_at) <= new Date()} onClick={() => ownerChangeStatus(ob.id, ob.status === 'pending' ? 'approved' : ob.status === 'approved' ? 'completed' : 'cancelled')} className="px-2 py-1 rounded bg-blue-500/10 text-blue-700 text-xs">Ndrysho</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-sm font-medium mb-2">Mesazhe</h3>
                <MessageCenter businessId={id} />
              </div>
            </div>
          </div>
        </div>
      )}
    </MobileShell>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-muted-foreground mb-3" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      {children}
    </h2>
  );
}
