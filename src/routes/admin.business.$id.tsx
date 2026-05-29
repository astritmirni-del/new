import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import {
  ArrowLeft,
  Loader2,
  Building2,
  Calendar,
  Users,
  Star,
  Wrench,
  Clock,
  PauseCircle,
  Megaphone,
  MessageSquare,
  BarChart3,
  Settings,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Crown,
  Ban,
  Eye,
  EyeOff,
  Phone,
  Mail,
  Download,
  Plus,
  Edit3,
  Trash2,
  Save,
  AlertTriangle,
  TrendingUp,
  Activity,
  Heart,
  Key,
  RefreshCw,
  Send,
  Tag,
  Award,
  FileText,
  DollarSign,
  Percent,
  Zap,
  Package,
  ExternalLink,
  UserCircle,
  LayoutDashboard,
  Monitor,
} from "lucide-react";
import { BusinessProfileEnhanced } from "@/components/upio/BusinessProfileEnhanced";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { formatMKD } from "@/lib/currency";
import { getReviewAuthorDisplay } from "@/lib/review-privacy";
import { BookingCalendar, type CalendarBooking } from "@/components/upio/BookingCalendar";
import { ProductsPanel } from "@/components/upio/ProductsPanel";
import { MessageCenter } from "@/components/upio/MessageCenter";
import { BusinessPdfExports } from "@/components/upio/BusinessPdfExports";
import { BusinessStaffManager } from "@/components/upio/BusinessStaffManager";
import { businesses as sampleBusinesses } from "@/data/businesses";
import { getDemoBusinessSeedData } from "@/lib/demo-business-seed";
import { getLocalBusinesses, saveLocalBusinesses } from "@/lib/local-business-store";
import { resolveAdminBookingData } from "@/lib/admin-business-data";
import {
  BusinessWorkspaceLayout,
  WorkspaceQuickActions,
  WorkspacePageTitle,
  type WorkspaceNavGroup,
} from "@/components/upio/BusinessWorkspaceLayout";

export const Route = createFileRoute("/admin/business/$id")({
  head: () => ({ meta: [{ title: "Qendra e Kontrollit — UPIO Super Admin" }] }),
  component: AdminBusinessDetail,
});

type Tab =
  | "overview"
  | "liveviews"
  | "profile"
  | "bookings"
  | "customers"
  | "staff"
  | "services"
  | "products"
  | "reviews"
  | "hours"
  | "modes"
  | "promotions"
  | "messages"
  | "reports"
  | "recovery"
  | "settings"
  | "audit"
  | "superpowers"
  | "danger";

type Biz = {
  id: string;
  name: string;
  slug: string | null;
  category: string;
  subcategory: string | null;
  city: string;
  address: string | null;
  phone: string | null;
  description: string | null;
  cover_url: string | null;
  status: string;
  is_vip: boolean;
  rating: number;
  reviews_count: number;
  trust_score: number;
  is_on_holiday: boolean;
  holiday_until: string | null;
  instant_approval: boolean;
  cancellation_window_hours: number;
  loyalty_enabled: boolean;
  loyalty_rate: number;
  commission_percent: number | null;
  badges: string[];
  amenities: Record<string, boolean>;
  opening_hours: Record<string, { open: string; close: string; closed: boolean }>;
  owner_id: string;
  created_at: string;
  updated_at: string;
};

type Booking = {
  id: string;
  booking_date: string;
  booking_time: string;
  status: string;
  total_price: number | null;
  user_id: string;
  service_id: string | null;
  staff_id: string | null;
  notes: string | null;
  created_at: string;
};

type CustomerAgg = {
  user_id: string;
  full_name: string | null;
  phone: string | null;
  bookings_total: number;
  completed: number;
  cancelled: number;
  no_show: number;
  revenue: number;
  last_visit: string | null;
  first_visit: string | null;
  is_returning: boolean;
  note?: {
    is_vip: boolean;
    is_problematic: boolean;
    is_silent_blocked: boolean;
    tags: string[];
    note: string | null;
  };
};

type Mode = {
  id: string;
  mode: string;
  starts_at: string;
  ends_at: string | null;
  reason: string | null;
  message_to_customers: string | null;
  block_new_bookings: boolean;
  is_active: boolean;
  created_at: string;
};

type StaffRow = {
  id: string;
  full_name: string;
  role: string;
  phone: string | null;
  email: string | null;
  is_active: boolean;
  rating: number;
  bio: string | null;
  avatar_url?: string | null;
};

type ServiceRow = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  duration_minutes: number;
  is_active: boolean;
};

type ReviewRow = {
  id: string;
  rating: number;
  comment: string | null;
  user_id: string;
  created_at: string;
  is_hidden: boolean;
  owner_response: string | null;
};

type Promo = {
  id: string;
  title: string;
  description: string | null;
  discount_percent: number;
  is_active: boolean;
  starts_at: string;
  ends_at: string;
};

function getFallbackBusinessRecord(id: string): Biz | null {
  const localRecord = getLocalBusinesses().find((item) => String(item.id) === String(id));
  const demoRecord = getDemoBusinessSeedData().find((item) => String(item.id) === String(id));
  const sampleRecord = sampleBusinesses.find((item) => String(item.id) === String(id));
  const source = (localRecord ?? demoRecord ?? sampleRecord ?? null) as any;

  if (!source) return null;

  return {
    id: String(source.id ?? id),
    name: String(source.name ?? "Biznesi"),
    slug: String(source.slug ?? null),
    category: String(source.category ?? source.categorySlug ?? "General"),
    subcategory: source.subcategory ?? null,
    city: String(source.city ?? "Tirana"),
    address: source.address ?? null,
    phone: source.phone ?? null,
    description: source.description ?? null,
    cover_url: source.cover_url ?? source.coverImage ?? source.image ?? source.logo_url ?? null,
    status: String(source.status ?? "approved"),
    is_vip: Boolean(source.is_vip ?? source.vip ?? false),
    rating: Number(source.rating ?? 0),
    reviews_count: Number(source.reviews_count ?? source.reviews ?? 0),
    trust_score: Number(source.trust_score ?? 0),
    is_on_holiday: Boolean(source.is_on_holiday ?? false),
    holiday_until: source.holiday_until ?? null,
    instant_approval: Boolean(source.instant_approval ?? true),
    cancellation_window_hours: Number(source.cancellation_window_hours ?? 24),
    loyalty_enabled: Boolean(source.loyalty_enabled ?? false),
    loyalty_rate: Number(source.loyalty_rate ?? 0),
    commission_percent: source.commission_percent ?? null,
    badges: Array.isArray(source.badges) ? source.badges : [],
    amenities: typeof source.amenities === "object" && source.amenities ? source.amenities : {},
    opening_hours: typeof source.opening_hours === "object" && source.opening_hours ? source.opening_hours : {},
    owner_id: String(source.owner_id ?? "local-owner"),
    created_at: String(source.created_at ?? new Date().toISOString()),
    updated_at: String(source.updated_at ?? new Date().toISOString()),
  };
}

function AdminBusinessDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { user, roles, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");
  const [biz, setBiz] = useState<Biz | null>(null);
  const [loading, setLoading] = useState(true);
  const [todayViews, setTodayViews] = useState<number | null>(null);

  // Data
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [customers, setCustomers] = useState<CustomerAgg[]>([]);
  const [modes, setModes] = useState<Mode[]>([]);
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [reviewAuthors, setReviewAuthors] = useState<
    Record<string, { full_name: string | null; email?: string | null }>
  >({});
  const [promos, setPromos] = useState<Promo[]>([]);
  const [audit, setAudit] = useState<
    Array<{
      id: string;
      action: string;
      new_status: string | null;
      reason: string | null;
      created_at: string;
      actor_id: string;
    }>
  >([]);
  const [adminLog, setAdminLog] = useState<
    Array<{
      id: string;
      action: string;
      details: Record<string, unknown>;
      created_at: string;
      admin_id: string;
    }>
  >([]);
  const [editingReview, setEditingReview] = useState<ReviewRow | null>(null);
  const [addingReview, setAddingReview] = useState(false);
  const isAdmin = roles.includes("admin");
  const isModerator = roles.includes("moderator");
  const allowed = isAdmin || isModerator;

  const logAction = useCallback(
    async (action: string, details: Record<string, unknown> = {}) => {
      if (!user) return;
      await supabase.from("admin_actions_log").insert([
        {
          admin_id: user.id,
          target_type: "business",
          target_id: id,
          action,
          details,
        },
      ] as never);
    },
    [user, id],
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      console.log("Loading business with ID:", id);
      const [bizRes, bookRes, modeRes, staffRes, svcRes, revRes, promoRes, auditRes, adminRes] =
        await Promise.all([
          supabase.from("businesses").select("*").eq("id", id).maybeSingle(),
          supabase
            .from("bookings")
            .select("*")
            .eq("business_id", id)
            .order("booking_date", { ascending: false })
            .limit(5000),
          supabase
            .from("business_modes")
            .select("*")
            .eq("business_id", id)
            .order("created_at", { ascending: false }),
          supabase
            .from("staff")
            .select("*")
            .eq("business_id", id)
            .order("created_at", { ascending: false }),
          supabase
            .from("services")
            .select("*")
            .eq("business_id", id)
            .order("created_at", { ascending: false }),
          supabase
            .from("reviews")
            .select("*")
            .eq("business_id", id)
            .order("created_at", { ascending: false })
            .limit(1000),
          supabase
            .from("promotions")
            .select("*")
            .eq("business_id", id)
            .order("created_at", { ascending: false }),
          supabase
            .from("business_audit_log")
            .select("*")
            .eq("business_id", id)
            .order("created_at", { ascending: false })
            .limit(50),
          supabase
            .from("admin_actions_log")
            .select("*")
            .eq("target_id", id)
            .eq("target_type", "business")
            .order("created_at", { ascending: false })
            .limit(50),
        ]);
      const fallbackBiz = getFallbackBusinessRecord(id);
      if (bizRes.data) {
        console.log("Business found in DB:", bizRes.data.id, bizRes.data.name);
        setBiz(bizRes.data as unknown as Biz);
      } else if (bizRes.error) {
        const errorCode = (bizRes.error as any)?.code;
        const errorMessage = (bizRes.error as any)?.message || String(bizRes.error);
        console.error("Business query error:", { code: errorCode, message: errorMessage });
        setBiz(fallbackBiz);
      } else {
        console.log("No data, using local/app fallback for this business.");
        setBiz(fallbackBiz);
      }
      const bks = resolveAdminBookingData((bookRes.data ?? []) as Booking[]).bookings.filter(
        (booking) => String(booking.business_id) === String(id),
      ) as Booking[];
      setBookings(bks.length ? bks : ((bookRes.data ?? []) as Booking[]));
      setModes((modeRes.data ?? []) as Mode[]);
      setStaff((staffRes.data ?? []) as StaffRow[]);
      setServices((svcRes.data ?? []) as ServiceRow[]);
      const revList = (revRes.data ?? []) as ReviewRow[];
      setReviews(revList);
      const revUserIds = Array.from(new Set(revList.map((r) => r.user_id)));
      if (revUserIds.length && allowed) {
        const { data: revProfs } = await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", revUserIds);
        setReviewAuthors(
          Object.fromEntries(
            (revProfs ?? []).map((p) => [p.id, { full_name: p.full_name, email: p.email }]),
          ),
        );
      } else {
        setReviewAuthors({});
      }
      setPromos((promoRes.data ?? []) as Promo[]);
      setAudit((auditRes.data ?? []) as typeof audit);
      setAdminLog(
        (
          (adminRes.data ?? []) as Array<{
            id: string;
            action: string;
            details: unknown;
            created_at: string;
            admin_id: string;
          }>
        ).map((r) => ({
          ...r,
          details: (r.details ?? {}) as Record<string, unknown>,
        })),
      );

      // Today's profile views
      try {
        const start = new Date();
        start.setHours(0, 0, 0, 0);
        const { count } = await supabase
          .from("business_profile_views")
          .select("id", { count: "exact", head: true })
          .eq("business_id", id)
          .gte("created_at", start.toISOString());
        setTodayViews(count ?? 0);
      } catch (e) {
        console.warn("Failed to load today views", e);
        setTodayViews(null);
      }

      // Aggregate customers from bookings
      const userIds = Array.from(new Set(bks.map((b) => b.user_id)));
      let profiles: Record<string, { full_name: string | null; phone: string | null }> = {};
      let notes: Record<string, CustomerAgg["note"]> = {};
      if (userIds.length) {
        const [{ data: profs }, { data: cn }] = await Promise.all([
          allowed
            ? supabase.from("profiles").select("id, full_name, phone").in("id", userIds)
            : Promise.resolve({
                data: [] as Array<{ id: string; full_name: string | null; phone: string | null }>,
              }),
          supabase
            .from("customer_notes")
            .select("customer_id, is_vip, is_problematic, is_silent_blocked, tags, note")
            .eq("business_id", id),
        ]);
        profiles = Object.fromEntries(
          (profs ?? []).map((p) => [p.id, { full_name: p.full_name, phone: p.phone }]),
        );
        notes = Object.fromEntries(
          (cn ?? []).map((n) => [
            n.customer_id,
            {
              is_vip: n.is_vip,
              is_problematic: n.is_problematic,
              is_silent_blocked: n.is_silent_blocked,
              tags: n.tags ?? [],
              note: n.note,
            },
          ]),
        );
      }
      const agg = userIds
        .map<CustomerAgg>((uid) => {
          const ub = bks.filter((b) => b.user_id === uid);
          const dates = ub.map((b) => b.booking_date).sort();
          return {
            user_id: uid,
            full_name: profiles[uid]?.full_name ?? null,
            phone: profiles[uid]?.phone ?? null,
            bookings_total: ub.length,
            completed: ub.filter((b) => b.status === "completed").length,
            cancelled: ub.filter((b) => b.status === "cancelled").length,
            no_show: ub.filter((b) => b.status === "no_show").length,
            revenue: ub
              .filter((b) => b.status === "completed")
              .reduce((s, b) => s + (Number(b.total_price) || 0), 0),
            first_visit: dates[0] ?? null,
            last_visit: dates[dates.length - 1] ?? null,
            is_returning: ub.length > 1,
            note: notes[uid],
          };
        })
        .sort((a, b) => b.bookings_total - a.bookings_total);
      setCustomers(agg);
      // Auto-moderation: hide reviews containing banned words
      try {
        const bannedWords = ["spam", "badword", "fuck", "shit", "violation"];
        const toHide = ((revRes.data ?? []) as ReviewRow[]).filter(
          (r) =>
            !r.is_hidden &&
            r.comment &&
            bannedWords.some((w) => r.comment!.toLowerCase().includes(w)),
        );
        if (toHide.length) {
          const ids = toHide.map((t) => t.id);
          await supabase
            .from("reviews")
            .update({ is_hidden: true })
            .in("id", ids as unknown as string[]);
          await logAction("auto_moderation_hide", { count: ids.length, ids });
          // Refresh reviews
          const { data: refreshed } = await supabase
            .from("reviews")
            .select("*")
            .eq("business_id", id)
            .order("created_at", { ascending: false })
            .limit(200);
          if (refreshed) setReviews(refreshed as ReviewRow[]);
        }
      } catch (e) {
        console.warn("Auto moderation failed", e);
      }
    } catch (err) {
      console.error(err);
      toast.error("Gabim gjatë ngarkimit");
    } finally {
      setLoading(false);
    }
  }, [id, allowed, logAction]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate({ to: "/auth" });
      return;
    }
    if (!allowed) {
      toast.error("Vetëm super admin / moderator");
      navigate({ to: "/" });
      return;
    }
    void loadAll();
  }, [authLoading, user, allowed, loadAll, navigate]);

  // Computed metrics
  const metrics = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
    const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);

    const today_b = bookings.filter((b) => b.booking_date === today);
    const tomorrow_b = bookings.filter((b) => b.booking_date === tomorrow);
    const week_b = bookings.filter((b) => b.booking_date >= weekAgo);
    const month_b = bookings.filter((b) => b.booking_date >= monthAgo);
    const cancelled = bookings.filter((b) => b.status === "cancelled");
    const no_show = bookings.filter((b) => b.status === "no_show");
    const completed = bookings.filter((b) => b.status === "completed");
    const revenue30 = month_b
      .filter((b) => b.status === "completed")
      .reduce((s, b) => s + (Number(b.total_price) || 0), 0);

    // Peak hours
    const hourMap: Record<string, number> = {};
    bookings.forEach((b) => {
      const h = b.booking_time.slice(0, 2);
      hourMap[h] = (hourMap[h] ?? 0) + 1;
    });
    const peakHours = Object.entries(hourMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    // Peak days
    const dayMap: Record<string, number> = {
      "1": 0,
      "2": 0,
      "3": 0,
      "4": 0,
      "5": 0,
      "6": 0,
      "0": 0,
    };
    bookings.forEach((b) => {
      const d = new Date(b.booking_date).getDay();
      dayMap[String(d)] += 1;
    });
    const dayNames = ["Diel", "Hënë", "Mar", "Mërk", "Enjt", "Pre", "Sht"];
    const peakDays = Object.entries(dayMap)
      .map(([d, c]) => [dayNames[Number(d)], c] as [string, number])
      .sort((a, b) => b[1] - a[1]);

    // Most requested services
    const svcMap: Record<string, number> = {};
    bookings.forEach((b) => {
      if (b.service_id) svcMap[b.service_id] = (svcMap[b.service_id] ?? 0) + 1;
    });
    const topServices = Object.entries(svcMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([sid, count]) => ({
        name: services.find((s) => s.id === sid)?.name ?? "Pa emër",
        count,
      }));

    // Worker performance
    const staffPerf = staff
      .map((s) => {
        const sb = bookings.filter((b) => b.staff_id === s.id);
        return {
          ...s,
          total: sb.length,
          completed: sb.filter((b) => b.status === "completed").length,
          revenue: sb
            .filter((b) => b.status === "completed")
            .reduce((sum, b) => sum + (Number(b.total_price) || 0), 0),
        };
      })
      .sort((a, b) => b.total - a.total);

    const newCust = customers.filter((c) => !c.is_returning).length;
    const returningCust = customers.filter((c) => c.is_returning).length;
    const problematicCust = customers.filter((c) => c.note?.is_problematic).length;
    const conversion =
      bookings.length > 0 ? Math.round((completed.length / bookings.length) * 100) : 0;

    return {
      today_b,
      tomorrow_b,
      week_b,
      month_b,
      cancelled,
      no_show,
      completed,
      revenue30,
      peakHours,
      peakDays,
      topServices,
      staffPerf,
      newCust,
      returningCust,
      problematicCust,
      conversion,
    };
  }, [bookings, customers, services, staff]);

  // ===== Force Actions =====
  const setStatus = async (status: "approved" | "suspended" | "rejected" | "pending") => {
    if (!confirm(`Vendos statusin në "${status}"?`)) return;
    const reason =
      status === "rejected" || status === "suspended" ? (prompt("Arsyeja:") ?? "") : null;
    const { error } = await supabase
      .from("businesses")
      .update({ status, rejection_reason: reason })
      .eq("id", id);
    if (error) return toast.error(error.message);
    await logAction(`status_${status}`, { reason });
    toast.success("Statusi u përditësua");
    void loadAll();
  };

  const toggleVip = async () => {
    if (!biz) return;
    const nextVip = !biz.is_vip;
    const { error } = await supabase
      .from("businesses")
      .update({ is_vip: nextVip })
      .eq("id", id);
    if (error) {
      const saved = getLocalBusinesses().map((item) =>
        String(item.id) === String(id) ? { ...item, is_vip: nextVip } : item,
      );
      saveLocalBusinesses(saved);
      setBiz((prev) => (prev ? { ...prev, is_vip: nextVip } : prev));
      await logAction(nextVip ? "vip_grant" : "vip_remove");
      toast.success("U përditësua (lokalisht)");
      return;
    }
    setBiz((prev) => (prev ? { ...prev, is_vip: nextVip } : prev));
    await logAction(nextVip ? "vip_grant" : "vip_remove");
    toast.success("U përditësua");
    void loadAll();
  };

  const setTrustScore = async () => {
    const v = prompt("Trust score (0-100):", String(biz?.trust_score ?? 50));
    if (v === null) return;
    const n = Math.max(0, Math.min(100, Number(v)));
    const { error } = await supabase.from("businesses").update({ trust_score: n }).eq("id", id);
    if (error) return toast.error(error.message);
    await logAction("trust_score_set", { value: n });
    toast.success("U përditësua");
    void loadAll();
  };

  const setCommission = async () => {
    const v = prompt(
      "Komisioni në % (lëre bosh për default platforme):",
      String(biz?.commission_percent ?? ""),
    );
    if (v === null) return;
    const n = v === "" ? null : Number(v);
    const { error } = await supabase
      .from("businesses")
      .update({ commission_percent: n })
      .eq("id", id);
    if (error) return toast.error(error.message);
    await logAction("commission_override", { value: n });
    toast.success("U përditësua");
    void loadAll();
  };

  const deleteBusiness = async () => {
    if (!confirm("⚠️ Fshirje E PËRHERSHME e biznesit dhe të dhënave të lidhura. Vazhdo?")) return;
    if (!confirm("Sigurohu përfundimisht?")) return;
    const { error } = await supabase.from("businesses").delete().eq("id", id);
    if (error) return toast.error(error.message);
    await logAction("delete");
    toast.success("U fshi");
    navigate({ to: "/admin" });
  };

  const updateBookingStatus = async (bid: string, status: string) => {
    const { error } = await supabase.from("bookings").update({ status }).eq("id", bid);
    if (error) return toast.error(error.message);
    await logAction("booking_override", { booking_id: bid, status });
    toast.success("U përditësua");
    void loadAll();
  };

  const deleteBooking = async (bid: string) => {
    if (!confirm("Fshi këtë rezervim?")) return;
    const { error } = await supabase.from("bookings").delete().eq("id", bid);
    if (error) return toast.error(error.message);
    await logAction("booking_delete", { booking_id: bid });
    toast.success("Rezervimi u fshi");
    void loadAll();
  };

  const toggleReviewHidden = async (rid: string, hidden: boolean) => {
    const { error } = await supabase.from("reviews").update({ is_hidden: !hidden }).eq("id", rid);
    if (error) return toast.error(error.message);
    await logAction(hidden ? "review_unhide" : "review_hide", { review_id: rid });
    void loadAll();
  };

  const editReview = async (
    rid: string,
    payload: { rating?: number; comment?: string; owner_response?: string | null },
  ) => {
    const { error } = await supabase.from("reviews").update(payload).eq("id", rid);
    if (error) {
      toast.error(
        error.message.includes("policy") || error.message.includes("permission")
          ? `${error.message} — ekzekuto: npx supabase db push`
          : error.message,
      );
      return;
    }
    await logAction("review_edit", { review_id: rid, payload });
    toast.success("Review u përditësua");
    void loadAll();
  };

  const deleteReview = async (rid: string) => {
    if (!confirm("Fshi review-n?")) return;
    const { error } = await supabase.from("reviews").delete().eq("id", rid);
    if (error) return toast.error(error.message);
    await logAction("review_delete", { review_id: rid });
    toast.success("Review u fshi");
    void loadAll();
  };

  const createReview = async (payload: { user_id: string; rating: number; comment: string; author_name?: string; author_email?: string; author_phone?: string }) => {
    const manualName = (payload.author_name ?? "").trim();
    const manualEmail = (payload.author_email ?? "").trim();
    const manualPhone = (payload.author_phone ?? "").trim();
    const uid = payload.user_id.trim();
    const reviewUserId = uid || `manual-review-${Date.now()}`;

    if (!uid && !manualName) {
      return toast.error("Zgjidh klientin ekzistues ose shtyp emrin manual");
    }

    if (!uid && manualName) {
      try {
        await supabase.from("profiles").upsert(
          [{
            id: reviewUserId,
            full_name: manualName,
            email: manualEmail || null,
            phone: manualPhone || null,
            account_type: "personal",
            created_at: new Date().toISOString(),
          }],
          { onConflict: "id" },
        );
      } catch {
        // Ignore profile upsert failures and continue with the manual review entry.
      }
      setReviewAuthors((prev) => ({
        ...prev,
        [reviewUserId]: { full_name: manualName, email: manualEmail || null },
      }));
    }

    const { error } = await supabase.from("reviews").insert({
      business_id: id,
      user_id: reviewUserId,
      rating: Math.min(5, Math.max(1, payload.rating)),
      comment: payload.comment.trim() || null,
    });
    if (error) {
      toast.error(
        error.message.includes("policy") || error.message.includes("permission")
          ? `${error.message} — ekzekuto: npx supabase db push`
          : error.message,
      );
      return;
    }
    await logAction("review_create", { user_id: reviewUserId, rating: payload.rating, manual_name: manualName || null });
    toast.success("Review u shtua");
    setAddingReview(false);
    void loadAll();
  };

  const upsertMode = async (mode: string) => {
    const reason = prompt(`Arsyeja për "${mode}":`) ?? "";
    const ends = prompt("Deri më (YYYY-MM-DD), bosh = pa afat:") || null;
    const message = prompt("Mesazhi për klientët:") ?? "";
    const { error } = await supabase.from("business_modes").insert({
      business_id: id,
      mode,
      reason,
      message_to_customers: message,
      ends_at: ends,
      block_new_bookings: true,
      is_active: true,
      created_by: user?.id,
    });
    if (error) return toast.error(error.message);
    await logAction("mode_activate", { mode, reason });
    toast.success("Modi u aktivizua");
    void loadAll();
  };

  const deactivateMode = async (mid: string) => {
    const { error } = await supabase
      .from("business_modes")
      .update({ is_active: false })
      .eq("id", mid);
    if (error) return toast.error(error.message);
    await logAction("mode_deactivate", { mode_id: mid });
    void loadAll();
  };

  const setCustomerFlag = async (
    uid: string,
    field: "is_vip" | "is_problematic" | "is_silent_blocked",
    value: boolean,
  ) => {
    const { error } = await supabase.from("customer_notes").upsert(
      [
        {
          business_id: id,
          customer_id: uid,
          [field]: value,
          created_by: user?.id,
        },
      ] as never,
      { onConflict: "business_id,customer_id" },
    );
    if (error) return toast.error(error.message);
    await logAction(`customer_${field}`, { customer_id: uid, value });
    toast.success("U përditësua");
    void loadAll();
  };

  const exportCSV = (rows: Record<string, unknown>[], filename: string) => {
    if (!rows.length) return toast.error("Pa të dhëna");
    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(","),
      ...rows.map((r) =>
        headers
          .map((h) => {
            const v = r[h];
            const s = v == null ? "" : String(v);
            return s.includes(",") || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
          })
          .join(","),
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadBusinessBackup = () => {
    const payload = {
      business: biz,
      bookings,
      customers,
      modes,
      staff,
      services,
      reviews,
      promotions: promos,
      audit_log: audit,
      admin_actions: adminLog,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `business-backup-${biz?.slug ?? id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!biz) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background">
        <p className="text-muted-foreground">Biznesi nuk u gjet</p>
        <Link to="/admin" className="text-primary underline">
          Kthehu te admin
        </Link>
      </div>
    );
  }

  const pendingBookings = bookings.filter((b) => b.status === "pending").length;

  const navGroups: WorkspaceNavGroup[] = [
    {
      title: "Qendra",
      items: [
        { id: "overview", label: "Përmbledhje", icon: BarChart3 },
        { id: "liveviews", label: "Pamja si përdorues", icon: Monitor },
        { id: "profile", label: "Profili & fotot", icon: Building2 },
      ],
    },
    {
      title: "Operacione",
      items: [
        { id: "bookings", label: "Rezervime", icon: Calendar, badge: pendingBookings },
        { id: "messages", label: "Mesazhe", icon: MessageSquare },
        { id: "customers", label: "Klientët", icon: Users },
      ],
    },
    {
      title: "Oferta",
      items: [
        { id: "services", label: "Shërbimet", icon: Wrench },
        { id: "products", label: "Produktet", icon: Package },
        { id: "staff", label: "Stafi", icon: Users },
      ],
    },
    {
      title: "Reputacioni",
      items: [{ id: "reviews", label: "Review", icon: Star }],
    },
    {
      title: "Konfigurim",
      items: [
        { id: "hours", label: "Oraret", icon: Clock },
        { id: "modes", label: "Modet", icon: PauseCircle },
        { id: "promotions", label: "Promocione", icon: Megaphone },
        { id: "settings", label: "Cilësime", icon: Settings },
      ],
    },
    {
      title: "Platforma",
      items: [
        { id: "reports", label: "Raporte", icon: FileText },
        { id: "audit", label: "Audit", icon: Activity },
        { id: "superpowers", label: "Fuqi Admin", icon: Zap },
        { id: "danger", label: "Zona e rrezikut", icon: ShieldAlert },
      ],
    },
  ];

  const goTab = (t: Tab) => setTab(t);

  return (
    <BusinessWorkspaceLayout
      mode="admin"
      business={{
        id: biz.id,
        name: biz.name,
        city: biz.city,
        category: biz.category,
        status: biz.status,
        rating: biz.rating,
        reviews_count: biz.reviews_count,
        is_vip: biz.is_vip,
        cover_url: (biz as { cover_url?: string | null }).cover_url ?? null,
      }}
      activeTab={tab}
      onTabChange={(t) => setTab(t as Tab)}
      navGroups={navGroups}
      onBack={() => navigate({ to: "/admin" })}
      backLabel="Bizneset"
      onRefresh={() => void loadAll()}
      onPreview={() =>
        navigate({ to: "/business/$id", params: { id }, search: { preview: "business" } })
      }
    >
      {tab === "overview" && (
        <>
          <WorkspacePageTitle
            title="Qendra e kontrollit"
            subtitle="Menaxho këtë biznes si pronari — me fuqi të plota super admin. Zgjidh një zonë më poshtë."
          />
          <WorkspaceQuickActions
            actions={[
              {
                id: "liveviews",
                label: "Pamja live",
                description: "Si klient & si pronar",
                icon: Monitor,
                onClick: () => goTab("liveviews"),
                tone: "primary",
              },
              {
                id: "profile",
                label: "Profili",
                description: "Foto, logo, galeri, orar",
                icon: Building2,
                onClick: () => goTab("profile"),
              },
              {
                id: "bookings",
                label: "Rezervime",
                description: "Konfirmo, anulo, krijo",
                icon: Calendar,
                onClick: () => goTab("bookings"),
              },
              {
                id: "messages",
                label: "Mesazhe",
                description: "Bisedo me klientët",
                icon: MessageSquare,
                onClick: () => goTab("messages"),
              },
              {
                id: "customers",
                label: "Klientët",
                description: "Profile, VIP, shënime",
                icon: Users,
                onClick: () => goTab("customers"),
              },
              {
                id: "services",
                label: "Shërbimet",
                description: "Çmime & kohëzgjatje",
                icon: Wrench,
                onClick: () => goTab("services"),
              },
              {
                id: "staff",
                label: "Stafi",
                description: "Ekipi i biznesit",
                icon: Users,
                onClick: () => goTab("staff"),
              },
              {
                id: "products",
                label: "Produktet",
                description: "Katalogu",
                icon: Package,
                onClick: () => goTab("products"),
              },
              {
                id: "promotions",
                label: "Ofertat",
                description: "Promocione",
                icon: Megaphone,
                onClick: () => goTab("promotions"),
              },
              {
                id: "reviews",
                label: "Review",
                description: "Modero, edito, fshi",
                icon: Star,
                onClick: () => goTab("reviews"),
              },
              {
                id: "settings",
                label: "Cilësime",
                description: "Komision, VIP, trust",
                icon: Settings,
                onClick: () => goTab("settings"),
              },
            ]}
          />
          {todayViews !== null && (
            <div className="mt-4 mb-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-card border border-border rounded-2xl p-3 shadow-soft">
                <p className="text-xs text-muted-foreground">Pamje sot</p>
                <p className="text-2xl font-extrabold">{todayViews}</p>
                <p className="text-[11px] text-muted-foreground">
                  Pamje profile nga përdoruesit sot
                </p>
              </div>
            </div>
          )}
          <OwnerContactCard
            ownerId={biz.owner_id}
            businessId={biz.id}
            onExport={downloadBusinessBackup}
          />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <KPI icon={Calendar} label="Sot" value={metrics.today_b.length} color="text-blue-500" />
            <KPI
              icon={Calendar}
              label="Nesër"
              value={metrics.tomorrow_b.length}
              color="text-indigo-500"
            />
            <KPI
              icon={TrendingUp}
              label="7 ditë"
              value={metrics.week_b.length}
              color="text-green-500"
            />
            <KPI
              icon={BarChart3}
              label="30 ditë"
              value={metrics.month_b.length}
              color="text-purple-500"
            />
            <KPI
              icon={CheckCircle2}
              label="Të kryera"
              value={metrics.completed.length}
              color="text-green-600"
            />
            <KPI
              icon={XCircle}
              label="Anuluar"
              value={metrics.cancelled.length}
              color="text-red-500"
            />
            <KPI
              icon={AlertTriangle}
              label="No-show"
              value={metrics.no_show.length}
              color="text-orange-500"
            />
            <KPI
              icon={DollarSign}
              label="Të ardhura 30d"
              value={formatMKD(metrics.revenue30, 0)}
              color="text-emerald-500"
            />
            <KPI
              icon={Users}
              label="Klientë të rinj"
              value={metrics.newCust}
              color="text-cyan-500"
            />
            <KPI
              icon={RefreshCw}
              label="Që rikthehen"
              value={metrics.returningCust}
              color="text-violet-500"
            />
            <KPI
              icon={ShieldAlert}
              label="Problematikë"
              value={metrics.problematicCust}
              color="text-rose-500"
            />
            <KPI
              icon={Percent}
              label="Konvertim"
              value={`${metrics.conversion}%`}
              color="text-amber-500"
            />
          </div>

          <Card title="Orët më të kërkuara">
            {metrics.peakHours.length === 0 ? (
              <Empty />
            ) : (
              <div className="space-y-2">
                {metrics.peakHours.map(([h, c]) => (
                  <Bar key={h} label={`${h}:00`} value={c} max={metrics.peakHours[0][1]} />
                ))}
              </div>
            )}
          </Card>

          <Card title="Ditët më aktive">
            <div className="space-y-2">
              {metrics.peakDays.map(([d, c]) => (
                <Bar
                  key={d}
                  label={d}
                  value={c}
                  max={Math.max(...metrics.peakDays.map(([, x]) => x), 1)}
                />
              ))}
            </div>
          </Card>

          <Card title="Shërbimet më të kërkuara">
            {metrics.topServices.length === 0 ? (
              <Empty />
            ) : (
              <div className="space-y-2">
                {metrics.topServices.map((s) => (
                  <Bar
                    key={s.name}
                    label={s.name}
                    value={s.count}
                    max={metrics.topServices[0].count}
                  />
                ))}
              </div>
            )}
          </Card>

          <Card title="Performanca e stafit">
            {metrics.staffPerf.length === 0 ? (
              <Empty />
            ) : (
              <div className="space-y-2">
                {metrics.staffPerf.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-muted/40"
                  >
                    <div>
                      <p className="text-sm font-medium">{s.full_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {s.role} · ⭐ {Number(s.rating).toFixed(1)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold">
                        {s.completed}/{s.total}
                      </p>
                      <p className="text-xs text-emerald-600">{formatMKD(s.revenue, 0)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="Veprime të shpejta">
            <div className="grid grid-cols-2 gap-2">
              <ActionBtn
                icon={CheckCircle2}
                label="Aprovo"
                onClick={() => setStatus("approved")}
                variant="success"
              />
              <ActionBtn
                icon={PauseCircle}
                label="Suspendo"
                onClick={() => setStatus("suspended")}
                variant="warn"
              />
              <ActionBtn
                icon={XCircle}
                label="Refuzo"
                onClick={() => setStatus("rejected")}
                variant="danger"
              />
              <ActionBtn
                icon={Crown}
                label={biz.is_vip ? "Hiq VIP" : "Bëj VIP"}
                onClick={toggleVip}
                variant="primary"
              />
              <ActionBtn
                icon={ShieldAlert}
                label="Trust Score"
                onClick={setTrustScore}
                variant="ghost"
              />
              <ActionBtn icon={Percent} label="Komision" onClick={setCommission} variant="ghost" />
            </div>
          </Card>
        </>
      )}

      {tab === "liveviews" && (
        <LiveViewsPanel businessId={id} ownerId={biz.owner_id} businessName={biz.name} />
      )}

      {tab === "profile" && (
        <BusinessProfileEnhanced
          biz={{
            id: biz.id,
            owner_id: biz.owner_id,
            name: biz.name,
            slug: biz.slug,
            city: biz.city,
            category: biz.category,
            address: biz.address,
            phone: biz.phone,
            description: biz.description,
            cover_url: biz.cover_url,
            logo_url: (biz as { logo_url?: string | null }).logo_url ?? null,
            gallery_urls: (biz as { gallery_urls?: string[] | null }).gallery_urls ?? [],
            opening_hours: biz.opening_hours,
            is_on_holiday: biz.is_on_holiday,
            holiday_until: biz.holiday_until,
            instant_approval: biz.instant_approval,
            cancellation_window_hours: biz.cancellation_window_hours,
            verified_tier: ((biz as any).verified_tier as "gold" | "unverified" | "blue" | undefined),
            is_vip: biz.is_vip,
            amenities: biz.amenities,
            badges: biz.badges,
            show_service_prices: (biz as { show_service_prices?: boolean }).show_service_prices,
            show_service_duration: (biz as { show_service_duration?: boolean }).show_service_duration,
            show_service_workers: (biz as { show_service_workers?: boolean }).show_service_workers,
          }}
          onSaved={() => {
            void loadAll();
            void logAction("profile_update");
          }}
        />
      )}

      {tab === "bookings" && (
        <BookingsPanel
          businessId={id}
          bookings={bookings}
          services={services}
          staff={staff}
          customers={customers}
          onChange={() => {
            void loadAll();
          }}
          onLog={logAction}
          onExport={() =>
            exportCSV(
              bookings as unknown as Record<string, unknown>[],
              `bookings-${biz.slug ?? id}.csv`,
            )
          }
          onDelete={deleteBooking}
          onStatusChange={updateBookingStatus}
        />
      )}

      {tab === "customers" && (
        <CustomersPanel
          businessId={id}
          customers={customers}
          canEditProfile={allowed}
          onChange={() => {
            void loadAll();
          }}
          onLog={logAction}
          onFlag={setCustomerFlag}
          onExport={() =>
            exportCSV(
              customers as unknown as Record<string, unknown>[],
              `customers-${biz.slug ?? id}.csv`,
            )
          }
        />
      )}

      {tab === "staff" && (
        <div className="space-y-4">
          <BusinessStaffManager businessId={id} />
        </div>
      )}

      {tab === "services" && (
        <ServicesPanel
          businessId={id}
          services={services}
          onChange={() => {
            void loadAll();
          }}
          onLog={logAction}
        />
      )}

      {tab === "products" && <ProductsPanel businessId={id} canEdit={true} />}

      {tab === "reviews" && (
        <Card title={`Review (${reviews.length})`}>
          <div className="flex flex-wrap gap-2 mb-3">
            <button
              type="button"
              onClick={() => {
                setAddingReview((v) => !v);
                setEditingReview(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium"
            >
              <Plus className="w-4 h-4" /> Shto review
            </button>
          </div>
          {addingReview && (
            <ReviewAddForm
              customers={customers}
              onCancel={() => setAddingReview(false)}
              onSave={createReview}
            />
          )}
          {reviews.length === 0 ? (
            <Empty />
          ) : (
            <div className="space-y-2 max-h-[60vh] overflow-y-auto">
              {reviews.map((r) => (
                <div
                  key={r.id}
                  className={`p-3 rounded-lg ${r.is_hidden ? "bg-red-500/5 border border-red-500/20" : "bg-muted/30"}`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{"⭐".repeat(r.rating)}</p>
                      <p className="text-[11px] font-bold text-primary mt-0.5">
                        {getReviewAuthorDisplay(
                          "business",
                          reviewAuthors[r.user_id]
                            ? {
                                id: r.user_id,
                                full_name: reviewAuthors[r.user_id].full_name,
                                email: reviewAuthors[r.user_id].email,
                              }
                            : null,
                        )}
                      </p>
                      <p className="text-xs mt-1">{r.comment || "—"}</p>
                      {r.owner_response && (
                        <p className="text-xs mt-1 pl-2 border-l-2 border-primary text-muted-foreground">
                          ↳ {r.owner_response}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(r.created_at).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <button
                        onClick={() => void toggleReviewHidden(r.id, r.is_hidden)}
                        className="p-1.5 rounded bg-muted hover:bg-muted/70"
                      >
                        {r.is_hidden ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        onClick={() => setEditingReview(r)}
                        className="p-1.5 rounded bg-muted"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => void deleteReview(r.id)}
                        className="p-1.5 rounded bg-red-500/10 text-red-600 hover:bg-red-500/20"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          {editingReview && (
            <ReviewEditor
              review={editingReview}
              onCancel={() => setEditingReview(null)}
              onSave={async (rid, payload) => {
                await editReview(rid, payload);
                setEditingReview(null);
              }}
            />
          )}
        </Card>
      )}

      {tab === "hours" && (
        <HoursPanel
          biz={biz}
          onSaved={() => {
            void loadAll();
            void logAction("hours_update");
          }}
        />
      )}

      {tab === "modes" && (
        <>
          <Card title="Aktivizo një mod">
            <div className="grid grid-cols-2 gap-2">
              <ActionBtn
                icon={PauseCircle}
                label="Pushime"
                onClick={() => upsertMode("vacation")}
                variant="warn"
              />
              <ActionBtn
                icon={Clock}
                label="Festë"
                onClick={() => upsertMode("holiday")}
                variant="primary"
              />
              <ActionBtn
                icon={Users}
                label="Mungesë owner"
                onClick={() => upsertMode("owner_absence")}
                variant="ghost"
              />
              <ActionBtn
                icon={Ban}
                label="Mbyllur përkohësisht"
                onClick={() => upsertMode("closed_temporarily")}
                variant="danger"
              />
            </div>
          </Card>
          <Card title={`Modet (${modes.length})`}>
            {modes.length === 0 ? (
              <Empty />
            ) : (
              <div className="space-y-2">
                {modes.map((m) => (
                  <div
                    key={m.id}
                    className={`p-3 rounded-lg ${m.is_active ? "bg-amber-500/10 border border-amber-500/30" : "bg-muted/30"}`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm font-bold capitalize">{m.mode.replace("_", " ")}</p>
                        <p className="text-xs text-muted-foreground">{m.reason || "—"}</p>
                        <p className="text-xs mt-1">
                          {new Date(m.starts_at).toLocaleDateString()} →{" "}
                          {m.ends_at ? new Date(m.ends_at).toLocaleDateString() : "pa afat"}
                        </p>
                      </div>
                      {m.is_active && (
                        <button
                          onClick={() => void deactivateMode(m.id)}
                          className="text-xs px-2 py-1 rounded bg-red-500/10 text-red-600"
                        >
                          Çaktivizo
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}

      {tab === "promotions" && (
        <PromotionsPanel
          businessId={id}
          promos={promos}
          onChange={() => {
            void loadAll();
            void logAction("promotions_update");
          }}
        />
      )}

      {tab === "messages" && (
        <>
          <Card title="Mesazh i drejtpërdrejtë te owner">
            <MessageOwner
              ownerId={biz.owner_id}
              businessName={biz.name}
              onSent={() => logAction("message_owner")}
            />
          </Card>
          <Card
            title="Histori mesazhesh"
            action={
              <button onClick={() => void loadAll()} className="text-xs px-2 py-1 rounded bg-muted">
                Rifresko
              </button>
            }
          >
            <MessageCenter businessId={id} />
          </Card>
        </>
      )}

      {tab === "reports" && (
        <>
          <div className="px-1">
            <BusinessPdfExports businessId={id} businessName={biz.name} />
          </div>
          <Card title="Eksporte CSV (shtesë)">
            <div className="grid grid-cols-1 gap-2">
              <button
                onClick={() =>
                  exportCSV(
                    metrics.today_b as unknown as Record<string, unknown>[],
                    `today-${id}.csv`,
                  )
                }
                className="p-3 rounded-lg bg-muted hover:bg-muted/70 text-left flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span className="text-sm">CSV ditor ({metrics.today_b.length} rez.)</span>
              </button>
              <button
                onClick={() =>
                  exportCSV(
                    metrics.week_b as unknown as Record<string, unknown>[],
                    `week-${id}.csv`,
                  )
                }
                className="p-3 rounded-lg bg-muted hover:bg-muted/70 text-left flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span className="text-sm">CSV javor ({metrics.week_b.length} rez.)</span>
              </button>
              <button
                onClick={() =>
                  exportCSV(
                    customers as unknown as Record<string, unknown>[],
                    `customers-${id}.csv`,
                  )
                }
                className="p-3 rounded-lg bg-muted hover:bg-muted/70 text-left flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span className="text-sm">Lista klientëve CSV ({customers.length})</span>
              </button>
            </div>
          </Card>
          <Card title="Krahasim periodash">
            <ComparisonChart bookings={bookings} />
          </Card>
        </>
      )}

      {tab === "recovery" && (
        <RecoveryPanel
          businessId={id}
          customers={customers}
          onLog={(action, details) => logAction(action, details)}
        />
      )}

      {tab === "settings" && (
        <>
          <SettingsPanel
            biz={biz}
            onSaved={() => {
              void loadAll();
              void logAction("settings_update");
            }}
          />
          <p className="text-xs text-muted-foreground text-center">
            Për foto kapaku, logo dhe galeri → skeda{" "}
            <button
              type="button"
              className="text-primary font-bold underline"
              onClick={() => goTab("profile")}
            >
              Profili & fotot
            </button>
          </p>
        </>
      )}

      {tab === "audit" && (
        <>
          <Card title="Veprime të Adminit">
            {adminLog.length === 0 ? (
              <Empty />
            ) : (
              <div className="space-y-1 max-h-[50vh] overflow-y-auto">
                {adminLog.map((a) => (
                  <div key={a.id} className="p-2 rounded bg-muted/30 text-xs">
                    <p className="font-medium">{a.action}</p>
                    <p className="text-muted-foreground">
                      {new Date(a.created_at).toLocaleString()}
                    </p>
                    {Object.keys(a.details).length > 0 && (
                      <pre className="text-[10px] mt-1 bg-background/50 p-1 rounded overflow-x-auto">
                        {JSON.stringify(a.details, null, 0)}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
          <Card title="Audit i statusit">
            {audit.length === 0 ? (
              <Empty />
            ) : (
              <div className="space-y-1 max-h-[50vh] overflow-y-auto">
                {audit.map((a) => (
                  <div key={a.id} className="p-2 rounded bg-muted/30 text-xs">
                    <p className="font-medium">
                      {a.action} → {a.new_status || "—"}
                    </p>
                    <p className="text-muted-foreground">
                      {a.reason || "—"} · {new Date(a.created_at).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}

      {tab === "danger" && (
        <Card title="⚠️ Zona e Rrezikshme">
          <div className="space-y-3">
            <button
              onClick={() => setStatus("suspended")}
              className="w-full p-3 rounded-lg bg-orange-500/10 text-orange-700 hover:bg-orange-500/20 text-sm font-medium flex items-center gap-2"
            >
              <PauseCircle className="w-4 h-4" /> Suspendo biznesin
            </button>
            <button
              onClick={() => setStatus("rejected")}
              className="w-full p-3 rounded-lg bg-red-500/10 text-red-700 hover:bg-red-500/20 text-sm font-medium flex items-center gap-2"
            >
              <XCircle className="w-4 h-4" /> Refuzo biznesin
            </button>
            <button
              onClick={deleteBusiness}
              className="w-full p-3 rounded-lg bg-red-600 text-white hover:bg-red-700 text-sm font-medium flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" /> FSHI PËRGJITHMONË
            </button>
          </div>
        </Card>
      )}

      {tab === "superpowers" && (
        <SuperPowersPanel
          biz={biz}
          reviews={reviews}
          customers={customers}
          bookings={bookings}
          onChange={() => {
            void loadAll();
            void logAction("superpower_used");
          }}
          onLog={logAction}
        />
      )}
    </BusinessWorkspaceLayout>
  );
}

/* ============== Subcomponents ============== */

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    approved: "bg-green-500/15 text-green-600",
    pending: "bg-amber-500/15 text-amber-600",
    suspended: "bg-orange-500/15 text-orange-600",
    rejected: "bg-red-500/15 text-red-600",
  };
  return (
    <span
      className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${colors[status] ?? "bg-muted"}`}
    >
      {status}
    </span>
  );
}

function KPI({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: typeof Building2;
  label: string;
  value: string | number;
  color: string;
}) {
  return (
    <div className="p-3 rounded-xl bg-card border border-border">
      <Icon className={`w-4 h-4 ${color} mb-1`} />
      <p className="text-lg font-bold">{value}</p>
      <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{label}</p>
    </div>
  );
}

function Card({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-card rounded-xl border border-border p-4">
      <header className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-bold">{title}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}

function Empty() {
  return <p className="text-xs text-muted-foreground text-center py-4">Nuk ka të dhëna</p>;
}

function Bar({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div>
      <div className="flex justify-between text-xs mb-0.5">
        <span>{label}</span>
        <span className="font-medium">{value}</span>
      </div>
      <div className="h-2 bg-muted rounded overflow-hidden">
        <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function ActionBtn({
  icon: Icon,
  label,
  onClick,
  variant,
}: {
  icon: typeof Building2;
  label: string;
  onClick: () => void;
  variant: "primary" | "success" | "warn" | "danger" | "ghost";
}) {
  const styles: Record<string, string> = {
    primary: "bg-primary text-primary-foreground hover:opacity-90",
    success: "bg-green-500/10 text-green-700 hover:bg-green-500/20",
    warn: "bg-amber-500/10 text-amber-700 hover:bg-amber-500/20",
    danger: "bg-red-500/10 text-red-700 hover:bg-red-500/20",
    ghost: "bg-muted text-foreground hover:bg-muted/70",
  };
  return (
    <button
      onClick={onClick}
      className={`p-2.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 ${styles[variant]}`}
    >
      <Icon className="w-3.5 h-3.5" />
      {label}
    </button>
  );
}

function MessageOwner({
  ownerId,
  businessName,
  onSent,
}: {
  ownerId: string;
  businessName: string;
  onSent: () => void;
}) {
  const [title, setTitle] = useState("Nga Administratori UPIO");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  const send = async () => {
    if (!body.trim()) return;
    setSending(true);
    const { error } = await supabase.from("notifications").insert({
      user_id: ownerId,
      type: "admin_message",
      title,
      message: body,
      link: "/dashboard",
    });
    setSending(false);
    if (error) return toast.error(error.message);
    setBody("");
    void onSent();
    toast.success(`Mesazhi u dërgua te owner i ${businessName}`);
  };

  return (
    <div className="space-y-2">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
        placeholder="Titulli"
      />
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={4}
        className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
        placeholder="Mesazhi…"
      />
      <button
        onClick={() => void send()}
        disabled={sending || !body.trim()}
        className="w-full px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2"
      >
        <Send className="w-4 h-4" /> Dërgo
      </button>
    </div>
  );
}

function ComparisonChart({ bookings }: { bookings: Booking[] }) {
  const now = Date.now();
  const current30 = bookings.filter(
    (b) => new Date(b.booking_date).getTime() >= now - 30 * 86400000,
  );
  const previous30 = bookings.filter((b) => {
    const t = new Date(b.booking_date).getTime();
    return t >= now - 60 * 86400000 && t < now - 30 * 86400000;
  });
  const curRev = current30
    .filter((b) => b.status === "completed")
    .reduce((s, b) => s + (Number(b.total_price) || 0), 0);
  const prevRev = previous30
    .filter((b) => b.status === "completed")
    .reduce((s, b) => s + (Number(b.total_price) || 0), 0);
  const bookingDelta =
    previous30.length > 0
      ? Math.round(((current30.length - previous30.length) / previous30.length) * 100)
      : 0;
  const revDelta = prevRev > 0 ? Math.round(((curRev - prevRev) / prevRev) * 100) : 0;

  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="p-3 rounded-lg bg-muted/30">
        <p className="text-xs text-muted-foreground">Rezervime 30d</p>
        <p className="text-xl font-bold">{current30.length}</p>
        <p className="text-xs">
          vs {previous30.length}{" "}
          <span className={bookingDelta >= 0 ? "text-green-600" : "text-red-600"}>
            {bookingDelta >= 0 ? "+" : ""}
            {bookingDelta}%
          </span>
        </p>
      </div>
      <div className="p-3 rounded-lg bg-muted/30">
        <p className="text-xs text-muted-foreground">Të ardhura 30d</p>
        <p className="text-xl font-bold">{formatMKD(curRev, 0)}</p>
        <p className="text-xs">
          vs {prevRev.toFixed(0)}{" "}
          <span className={revDelta >= 0 ? "text-green-600" : "text-red-600"}>
            {revDelta >= 0 ? "+" : ""}
            {revDelta}%
          </span>
        </p>
      </div>
    </div>
  );
}

function RecoveryPanel({
  businessId,
  customers,
  onLog,
}: {
  businessId: string;
  customers: CustomerAgg[];
  onLog: (action: string, details: Record<string, unknown>) => Promise<unknown>;
}) {
  const lost = useMemo(() => {
    const cutoff = Date.now() - 60 * 86400000;
    return customers.filter(
      (c) => c.last_visit && new Date(c.last_visit).getTime() < cutoff && c.completed >= 1,
    );
  }, [customers]);
  const [name, setName] = useState("Na ke munguar!");
  const [message, setMessage] = useState("Kthehu dhe merr 15% zbritje në vizitën tjetër.");
  const [discount, setDiscount] = useState(15);
  const [sending, setSending] = useState(false);

  const launch = async () => {
    if (lost.length === 0) return toast.error("Pa klientë të humbur");
    setSending(true);
    const { data, error } = await supabase
      .from("reactivation_campaigns")
      .insert({
        business_id: businessId,
        name,
        message,
        discount_percent: discount,
        target_segment: "inactive_60d",
        status: "sent",
        recipients_count: lost.length,
        sent_at: new Date().toISOString(),
      })
      .select()
      .single();
    if (error) {
      setSending(false);
      return toast.error(error.message);
    }
    // Send notifications
    await supabase.from("notifications").insert(
      lost.map((c) => ({
        user_id: c.user_id,
        type: "reactivation",
        title: name,
        message,
        link: `/business/${businessId}`,
        metadata: { campaign_id: data.id, discount_percent: discount },
      })),
    );
    setSending(false);
    await onLog("recovery_campaign", { campaign_id: data.id, recipients: lost.length });
    toast.success(`U dërgua te ${lost.length} klientë`);
  };

  return (
    <>
      <Card title={`Klientë të humbur (${lost.length})`}>
        <p className="text-xs text-muted-foreground mb-3">
          Klientë që nuk janë kthyer prej më shumë se 60 ditësh
        </p>
        {lost.length === 0 ? (
          <Empty />
        ) : (
          <div className="space-y-1 max-h-60 overflow-y-auto">
            {lost.slice(0, 30).map((c) => (
              <div key={c.user_id} className="text-xs flex justify-between p-2 rounded bg-muted/30">
                <span>{c.full_name || "Pa emër"}</span>
                <span className="text-muted-foreground">Last: {c.last_visit}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
      <Card title="Fushatë rikthimi">
        <div className="space-y-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
            placeholder="Titulli"
          />
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
            placeholder="Mesazhi"
          />
          <div className="flex items-center gap-2">
            <label className="text-xs">Zbritje %:</label>
            <input
              type="number"
              value={discount}
              onChange={(e) => setDiscount(Number(e.target.value))}
              className="w-20 px-2 py-1 rounded border bg-background text-sm"
            />
          </div>
          <button
            onClick={() => void launch()}
            disabled={sending || lost.length === 0}
            className="w-full px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Zap className="w-4 h-4" /> Lësho fushatën te {lost.length} klientë
          </button>
        </div>
      </Card>
    </>
  );
}

function SettingsPanel({ biz, onSaved }: { biz: Biz; onSaved: () => void }) {
  const [name, setName] = useState(biz.name);
  const [phone, setPhone] = useState(biz.phone ?? "");
  const [address, setAddress] = useState(biz.address ?? "");
  const [description, setDescription] = useState(biz.description ?? "");
  const [logoUrl, setLogoUrl] = useState(
    (biz as Biz & { logo_url?: string | null }).logo_url ?? "",
  );
  const [galleryUrls, setGalleryUrls] = useState(
    ((biz as Biz & { gallery_urls?: string[] }).gallery_urls ?? []).join("\n"),
  );
  const initialVerified = (): string => {
    const b = biz as Biz & { verified_tier?: string | null; badges?: string[]; verified?: boolean };
    if (b.verified_tier === "gold" || b.badges?.includes("verified_gold")) return "gold";
    if (b.verified_tier === "blue" || b.badges?.includes("verified_blue") || b.verified) return "blue";
    return "unverified";
  };
  const [verified, setVerified] = useState(initialVerified);
  const [instantApproval, setInstantApproval] = useState(biz.instant_approval);
  const [cancelHours, setCancelHours] = useState(biz.cancellation_window_hours);
  const [loyaltyEnabled, setLoyaltyEnabled] = useState(biz.loyalty_enabled);
  const [loyaltyRate, setLoyaltyRate] = useState(Number(biz.loyalty_rate));
  const [showServicePrices, setShowServicePrices] = useState(
    (biz as Biz & { show_service_prices?: boolean }).show_service_prices ?? true,
  );
  const [showServiceDuration, setShowServiceDuration] = useState(
    (biz as Biz & { show_service_duration?: boolean }).show_service_duration ?? true,
  );
  const [showServiceWorkers, setShowServiceWorkers] = useState(
    (biz as Biz & { show_service_workers?: boolean }).show_service_workers ?? true,
  );
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    const tier = verified as "unverified" | "blue" | "gold";
    const base = {
      name,
      phone,
      address,
      description,
      logo_url: logoUrl || null,
      gallery_urls: galleryUrls
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean),
      instant_approval: instantApproval,
      cancellation_window_hours: cancelHours,
      loyalty_enabled: loyaltyEnabled,
      loyalty_rate: loyaltyRate,
      show_service_prices: showServicePrices,
      show_service_duration: showServiceDuration,
      show_service_workers: showServiceWorkers,
    };
    const { applyBusinessVerification } = await import("@/lib/verification");
    const vResult = await applyBusinessVerification(supabase, biz.id, tier);
    if (!vResult.ok) {
      setSaving(false);
      return toast.error(vResult.error);
    }
    const { error } = await supabase.from("businesses").update(base).eq("id", biz.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("U ruajt");
    onSaved();
  };

  return (
    <Card title="Cilësimet e biznesit (override admin)">
      <div className="space-y-3">
        <Field label="Emri">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
          />
        </Field>
        <Field label="Telefon">
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
          />
        </Field>
        <Field label="Adresa">
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
          />
        </Field>
        <Field label="Përshkrim">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
          />
        </Field>
        <Field label="Logo URL">
          <input
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
          />
        </Field>
        <Field label="Gallery URLs (një për rresht)">
          <textarea
            value={galleryUrls}
            onChange={(e) => setGalleryUrls(e.target.value)}
            rows={4}
            className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
          />
        </Field>
        <Field label="Niveli i verifikimit">
          <select
            value={verified}
            onChange={(e) => setVerified(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
          >
            <option value="unverified">🔲 Nuk është verifikuar</option>
            <option value="blue">🔵 Verifikuar (Blue)</option>
            <option value="gold">⭐ Verifikuar (Gold)</option>
          </select>
        </Field>
        <Field label="Aprovim i menjëhershëm i rezervimeve">
          <input
            type="checkbox"
            checked={instantApproval}
            onChange={(e) => setInstantApproval(e.target.checked)}
          />
        </Field>
        <Field label="Orë para se të mos lejohet anulimi">
          <input
            type="number"
            value={cancelHours}
            onChange={(e) => setCancelHours(Number(e.target.value))}
            className="w-24 px-2 py-1 rounded border bg-background text-sm"
          />
        </Field>
        <Field label="Loyalty i aktivizuar">
          <input
            type="checkbox"
            checked={loyaltyEnabled}
            onChange={(e) => setLoyaltyEnabled(e.target.checked)}
          />
        </Field>
        <Field label="Norma loyalty (%)">
          <input
            type="number"
            value={loyaltyRate}
            onChange={(e) => setLoyaltyRate(Number(e.target.value))}
            className="w-24 px-2 py-1 rounded border bg-background text-sm"
          />
        </Field>
        <Field label="Shfaq çmimet e shërbimeve">
          <input
            type="checkbox"
            checked={showServicePrices}
            onChange={(e) => setShowServicePrices(e.target.checked)}
          />
        </Field>
        <Field label="Shfaq kohëzgjatjen">
          <input
            type="checkbox"
            checked={showServiceDuration}
            onChange={(e) => setShowServiceDuration(e.target.checked)}
          />
        </Field>
        <Field label="Shfaq punëtorët">
          <input
            type="checkbox"
            checked={showServiceWorkers}
            onChange={(e) => setShowServiceWorkers(e.target.checked)}
          />
        </Field>
        <button
          onClick={() => void save()}
          disabled={saving}
          className="w-full px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <Save className="w-4 h-4" /> Ruaj ndryshimet
        </button>
      </div>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <label className="text-xs text-muted-foreground flex-1 pt-2">{label}</label>
      <div className="flex-shrink-0">{children}</div>
    </div>
  );
}

/* ============== SUPER POWERS PANEL ==============
   Heavy-handed admin tools beyond the regular settings/danger panels.
   Kept here so admins have one place for every override action. */

const ALL_BADGES = [
  "verified",
  "top_rated",
  "most_booked",
  "fast_response",
  "premium_partner",
  "vip_trusted",
] as const;

function SuperPowersPanel({
  biz,
  reviews,
  customers,
  bookings,
  onChange,
  onLog,
}: {
  biz: Biz;
  reviews: ReviewRow[];
  customers: CustomerAgg[];
  bookings: Booking[];
  onChange: () => void;
  onLog: (action: string, details?: Record<string, unknown>) => Promise<unknown>;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [forcedRating, setForcedRating] = useState<number>(Number(biz.rating));
  const [forcedReviewsCount, setForcedReviewsCount] = useState<number>(biz.reviews_count);
  const [trustScore, setTrustScore] = useState<number>(biz.trust_score);
  const [commission, setCommission] = useState<number>(biz.commission_percent ?? 0);
  const [badges, setBadges] = useState<string[]>(biz.badges ?? []);
  const [newOwnerQuery, setNewOwnerQuery] = useState("");
  const [broadcastTitle, setBroadcastTitle] = useState(`Lajm nga ${biz.name}`);
  const [broadcastBody, setBroadcastBody] = useState("");
  const [reasonNote, setReasonNote] = useState("");

  const guard = (label: string) => {
    if (!window.confirm(`Konfirmo: ${label}\n\nKy veprim do të regjistrohet në Audit Log.`))
      return false;
    return true;
  };

  const run = async (key: string, label: string, fn: () => Promise<unknown>) => {
    if (!guard(label)) return;
    setBusy(key);
    try {
      await fn();
      await onLog(key, { reason: reasonNote || undefined });
      toast.success("U krye");
      onChange();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Dështoi");
    } finally {
      setBusy(null);
    }
  };

  const recalcRating = async () => {
    const visible = reviews.filter((r) => !r.is_hidden);
    const avg = visible.length ? visible.reduce((s, r) => s + r.rating, 0) / visible.length : 0;
    const { error } = await supabase
      .from("businesses")
      .update({ rating: Number(avg.toFixed(2)), reviews_count: visible.length })
      .eq("id", biz.id);
    if (error) throw error;
  };

  const overrideRating = async () => {
    if (forcedRating < 0 || forcedRating > 5) throw new Error("Rating duhet 0–5");
    const { error } = await supabase
      .from("businesses")
      .update({ rating: forcedRating, reviews_count: forcedReviewsCount })
      .eq("id", biz.id);
    if (error) throw error;
  };

  const setBadgesAndTrust = async () => {
    const { error } = await supabase
      .from("businesses")
      .update({ badges, trust_score: trustScore })
      .eq("id", biz.id);
    if (error) throw error;
  };

  const setCommissionRate = async () => {
    if (commission < 0 || commission > 100) throw new Error("Komisioni duhet 0–100%");
    const { error } = await supabase
      .from("businesses")
      .update({ commission_percent: commission })
      .eq("id", biz.id);
    if (error) throw error;
  };

  const transferOwnership = async () => {
    const query = newOwnerQuery.trim();
    if (!query) throw new Error("Vendos email, emrin ose ID-në e pronarit të ri");
    const filters = [`full_name.ilike.%${query}%`, `email.ilike.%${query}%`];
    if (/^[0-9a-fA-F-]{8,}$/.test(query)) filters.push(`id.eq.${query}`);
    const { data: prof, error: pe } = await supabase
      .from("profiles")
      .select("id, full_name, email")
      .or(filters.join(","))
      .limit(1)
      .maybeSingle();
    if (pe || !prof) throw new Error("Përdoruesi nuk u gjet. Përdor email, emër ose ID.");
    const { error } = await supabase
      .from("businesses")
      .update({ owner_id: prof.id })
      .eq("id", biz.id);
    if (error) throw error;
    await supabase.from("notifications").insert([
      {
        user_id: prof.id,
        type: "ownership_transfer",
        title: "Pronësi e re",
        message: `Tani je pronari i "${biz.name}".`,
        link: "/dashboard",
      },
      {
        user_id: biz.owner_id,
        type: "ownership_transfer",
        title: "Pronësia u transferua",
        message: `Pronësia e "${biz.name}" u transferua nga admini.`,
        link: "/",
      },
    ]);
  };

  const broadcastToCustomers = async () => {
    if (!broadcastBody.trim()) throw new Error("Vendos tekstin e mesazhit");
    const recipients = customers.map((c) => c.user_id);
    if (!recipients.length) throw new Error("Asnjë klient për të njoftuar");
    const rows = recipients.map((uid) => ({
      user_id: uid,
      type: "admin_broadcast",
      title: broadcastTitle,
      message: broadcastBody,
      link: `/business/${biz.id}`,
      metadata: { business_id: biz.id, by_admin: true },
    }));
    const { error } = await supabase.from("notifications").insert(rows);
    if (error) throw error;
    toast.success(`Dërgua te ${recipients.length} klientë`);
  };

  const wipeAllReviews = async () => {
    const { error } = await supabase.from("reviews").delete().eq("business_id", biz.id);
    if (error) throw error;
    await supabase.from("businesses").update({ rating: 0, reviews_count: 0 }).eq("id", biz.id);
  };

  const cancelAllUpcoming = async () => {
    const today = new Date().toISOString().slice(0, 10);
    const upcoming = bookings.filter(
      (b) => b.booking_date >= today && (b.status === "pending" || b.status === "approved"),
    );
    if (!upcoming.length) throw new Error("Asnjë rezervim aktiv për të anuluar");
    const ids = upcoming.map((b) => b.id);
    const { error } = await supabase
      .from("bookings")
      .update({ status: "cancelled", cancellation_reason: reasonNote || "Anuluar nga admini" })
      .in("id", ids);
    if (error) throw error;
    toast.success(`${ids.length} rezervime u anuluan`);
  };

  const refreshSlugFromName = async () => {
    const slug = biz.name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60);
    const { error } = await supabase.from("businesses").update({ slug }).eq("id", biz.id);
    if (error) throw error;
  };

  const toggleBadge = (b: string) =>
    setBadges((arr) => (arr.includes(b) ? arr.filter((x) => x !== b) : [...arr, b]));

  return (
    <>
      <Card title="⚡ Veprime të menjëhershme">
        <div className="grid grid-cols-2 gap-2">
          <ActionBtn
            icon={Star}
            label={busy === "recalc_rating" ? "..." : "Rillogarit rating"}
            variant="primary"
            onClick={() =>
              void run("recalc_rating", "Rillogarit rating-un nga review-të aktive", recalcRating)
            }
          />
          <ActionBtn
            icon={RefreshCw}
            label="Rifresko slug-un"
            variant="ghost"
            onClick={() =>
              void run("refresh_slug", "Krijo slug të ri nga emri", refreshSlugFromName)
            }
          />
          <ActionBtn
            icon={Crown}
            label={biz.is_vip ? "Hiq VIP" : "Bëje VIP"}
            variant="warn"
            onClick={() =>
              void run("toggle_vip", biz.is_vip ? "Hiq statusin VIP" : "Bëje VIP", async () => {
                const { error } = await supabase
                  .from("businesses")
                  .update({ is_vip: !biz.is_vip })
                  .eq("id", biz.id);
                if (error) throw error;
              })
            }
          />
          <ActionBtn
            icon={CheckCircle2}
            label="Force-Verify"
            variant="success"
            onClick={() =>
              void run("force_verify", "Vendos verified_tier=gold", async () => {
                const { error } = await supabase
                  .from("businesses")
                  .update({ verified_tier: "gold" })
                  .eq("id", biz.id);
                if (error) throw error;
              })
            }
          />
        </div>
      </Card>

      <Card title="🎯 Override rating & review count">
        <p className="text-[11px] text-muted-foreground mb-2">
          Përdoret vetëm për migrime ose korrigjime; preferohet "Rillogarit".
        </p>
        <div className="grid grid-cols-2 gap-2 mb-2">
          <Field label="Rating (0–5)">
            <input
              type="number"
              step="0.1"
              min={0}
              max={5}
              value={forcedRating}
              onChange={(e) => setForcedRating(Number(e.target.value))}
              className="w-24 px-2 py-1 rounded border bg-background text-sm"
            />
          </Field>
          <Field label="Reviews #">
            <input
              type="number"
              min={0}
              value={forcedReviewsCount}
              onChange={(e) => setForcedReviewsCount(Number(e.target.value))}
              className="w-24 px-2 py-1 rounded border bg-background text-sm"
            />
          </Field>
        </div>
        <button
          onClick={() =>
            void run(
              "override_rating",
              `Vendos rating=${forcedRating}, reviews=${forcedReviewsCount}`,
              overrideRating,
            )
          }
          className="w-full px-3 py-2 rounded-lg bg-amber-500/15 text-amber-700 text-sm font-medium flex items-center justify-center gap-2"
        >
          <Save className="w-4 h-4" /> Ruaj override-in
        </button>
      </Card>

      <Card title="🏅 Badges & Trust">
        <div className="flex flex-wrap gap-1.5 mb-3">
          {ALL_BADGES.map((b) => (
            <button
              key={b}
              onClick={() => toggleBadge(b)}
              className={`text-[11px] font-bold px-2.5 py-1 rounded-full press-scale ${badges.includes(b) ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}
            >
              {b}
            </button>
          ))}
        </div>
        <Field label="Trust score (0–100)">
          <input
            type="number"
            min={0}
            max={100}
            value={trustScore}
            onChange={(e) => setTrustScore(Number(e.target.value))}
            className="w-24 px-2 py-1 rounded border bg-background text-sm"
          />
        </Field>
        <button
          onClick={() =>
            void run("set_badges_trust", "Përditëso badges & trust", setBadgesAndTrust)
          }
          className="w-full mt-2 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium flex items-center justify-center gap-2"
        >
          <Award className="w-4 h-4" /> Ruaj badges & trust
        </button>
      </Card>

      <Card title="💰 Komisioni i platformës">
        <Field label="Komision % (0–100)">
          <input
            type="number"
            min={0}
            max={100}
            step="0.5"
            value={commission}
            onChange={(e) => setCommission(Number(e.target.value))}
            className="w-24 px-2 py-1 rounded border bg-background text-sm"
          />
        </Field>
        <button
          onClick={() =>
            void run("set_commission", `Vendos komision ${commission}%`, setCommissionRate)
          }
          className="w-full mt-2 px-3 py-2 rounded-lg bg-emerald-500/15 text-emerald-700 text-sm font-medium flex items-center justify-center gap-2"
        >
          <Percent className="w-4 h-4" /> Apliko komisionin
        </button>
      </Card>

      <Card title="📣 Njoftim te të gjithë klientët">
        <input
          value={broadcastTitle}
          onChange={(e) => setBroadcastTitle(e.target.value)}
          placeholder="Titulli"
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm mb-2"
        />
        <textarea
          value={broadcastBody}
          onChange={(e) => setBroadcastBody(e.target.value)}
          rows={3}
          placeholder="Mesazhi për klientët…"
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm mb-2"
        />
        <button
          onClick={() =>
            void run(
              "broadcast_customers",
              `Dërgo te ${customers.length} klientë`,
              broadcastToCustomers,
            )
          }
          disabled={!broadcastBody.trim() || customers.length === 0}
          className="w-full px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <Send className="w-4 h-4" /> Dërgo te {customers.length} klientë
        </button>
      </Card>

      <Card title="🔄 Transfero pronësinë">
        <p className="text-[11px] text-muted-foreground mb-2">
          Kërko pronarin e ri sipas email, emri, ose ID.
        </p>
        <input
          value={newOwnerQuery}
          onChange={(e) => setNewOwnerQuery(e.target.value)}
          placeholder="Email, emër ose ID"
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm mb-2"
        />
        <button
          onClick={() =>
            void run(
              "transfer_ownership",
              `Transfero pronësinë te "${newOwnerQuery}"`,
              transferOwnership,
            )
          }
          className="w-full px-3 py-2 rounded-lg bg-indigo-500/15 text-indigo-700 text-sm font-medium flex items-center justify-center gap-2"
        >
          <Users className="w-4 h-4" /> Transfero
        </button>
      </Card>

      <Card title="🧹 Pastrime masive">
        <p className="text-[11px] text-muted-foreground mb-2">
          Arsye opsionale (ruhet në audit log):
        </p>
        <input
          value={reasonNote}
          onChange={(e) => setReasonNote(e.target.value)}
          placeholder="Arsyeja…"
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm mb-3"
        />
        <div className="space-y-2">
          <button
            onClick={() =>
              void run(
                "cancel_upcoming",
                "Anulo TË GJITHA rezervimet aktive të ardhshme",
                cancelAllUpcoming,
              )
            }
            className="w-full px-3 py-2 rounded-lg bg-orange-500/15 text-orange-700 text-sm font-medium flex items-center justify-center gap-2"
          >
            <Ban className="w-4 h-4" /> Anulo të gjitha rezervimet e ardhshme
          </button>
          <button
            onClick={() =>
              void run(
                "wipe_reviews",
                "FSHI të gjitha review-të dhe rivendos rating=0",
                wipeAllReviews,
              )
            }
            className="w-full px-3 py-2 rounded-lg bg-red-500/15 text-red-700 text-sm font-medium flex items-center justify-center gap-2"
          >
            <Trash2 className="w-4 h-4" /> Fshi të gjitha review-të
          </button>
        </div>
      </Card>
    </>
  );
}

/* ============== EDIT PANELS ============== */

const DAYS = [
  { key: "mon", label: "Hënë" },
  { key: "tue", label: "Mar" },
  { key: "wed", label: "Mër" },
  { key: "thu", label: "Enj" },
  { key: "fri", label: "Pre" },
  { key: "sat", label: "Sht" },
  { key: "sun", label: "Diel" },
];

function HoursPanel({ biz, onSaved }: { biz: Biz; onSaved: () => void }) {
  const [hours, setHours] = useState(biz.opening_hours || {});
  const [saving, setSaving] = useState(false);
  const update = (
    day: string,
    patch: Partial<{ open: string; close: string; closed: boolean }>,
  ) => {
    setHours((h) => ({
      ...h,
      [day]: { ...(h[day] || { open: "09:00", close: "18:00", closed: false }), ...patch },
    }));
  };
  const save = async () => {
    setSaving(true);
    const { error } = await supabase
      .from("businesses")
      .update({ opening_hours: hours })
      .eq("id", biz.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Oraret u ruajtën");
    onSaved();
  };
  return (
    <Card title="Oraret e punës (editim direkt)">
      <div className="space-y-2">
        {DAYS.map(({ key, label }) => {
          const h = hours[key] || { open: "09:00", close: "18:00", closed: false };
          return (
            <div key={key} className="flex items-center gap-2 p-2 rounded bg-muted/30">
              <span className="text-xs font-medium w-10">{label}</span>
              <label className="flex items-center gap-1 text-xs">
                <input
                  type="checkbox"
                  checked={!h.closed}
                  onChange={(e) => update(key, { closed: !e.target.checked })}
                />
                Hapur
              </label>
              <input
                type="time"
                disabled={h.closed}
                value={h.open}
                onChange={(e) => update(key, { open: e.target.value })}
                className="px-2 py-1 rounded border bg-background text-xs disabled:opacity-50"
              />
              <span className="text-xs">–</span>
              <input
                type="time"
                disabled={h.closed}
                value={h.close}
                onChange={(e) => update(key, { close: e.target.value })}
                className="px-2 py-1 rounded border bg-background text-xs disabled:opacity-50"
              />
            </div>
          );
        })}
        <button
          onClick={() => void save()}
          disabled={saving}
          className="w-full px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <Save className="w-4 h-4" /> Ruaj oraret
        </button>
      </div>
    </Card>
  );
}

function StaffPanel({
  businessId,
  staff,
  onChange,
  onLog,
}: {
  businessId: string;
  staff: StaffRow[];
  onChange: () => void;
  onLog: (action: string, details?: Record<string, unknown>) => Promise<unknown>;
}) {
  const [editing, setEditing] = useState<StaffRow | null>(null);
  const [creating, setCreating] = useState(false);
  const blank: Partial<StaffRow> = {
    full_name: "",
    role: "staff",
    phone: "",
    email: "",
    bio: "",
    is_active: true,
  };

  const save = async (row: Partial<StaffRow> & { id?: string }) => {
    if (!row.full_name?.trim()) return toast.error("Emri është i detyrueshëm");
    if (row.id) {
      const { error } = await supabase
        .from("staff")
        .update({
          full_name: row.full_name,
          role: row.role || "staff",
          phone: row.phone || null,
          email: row.email || null,
          bio: row.bio || null,
          is_active: row.is_active ?? true,
        })
        .eq("id", row.id);
      if (error) return toast.error(error.message);
      await onLog("staff_update", { staff_id: row.id });
    } else {
      const { error } = await supabase.from("staff").insert({
        business_id: businessId,
        full_name: row.full_name!,
        role: row.role || "staff",
        phone: row.phone || null,
        email: row.email || null,
        bio: row.bio || null,
        is_active: row.is_active ?? true,
      });
      if (error) return toast.error(error.message);
      await onLog("staff_create", { name: row.full_name });
    }
    setEditing(null);
    setCreating(false);
    toast.success("U ruajt");
    onChange();
  };

  const remove = async (id: string) => {
    if (!confirm("Fshi këtë punëtor?")) return;
    const { error } = await supabase.from("staff").delete().eq("id", id);
    if (error) return toast.error(error.message);
    await onLog("staff_delete", { staff_id: id });
    toast.success("U fshi");
    onChange();
  };

  return (
    <>
      <Card
        title={`Stafi (${staff.length})`}
        action={
          <button
            onClick={() => setCreating(true)}
            className="text-xs px-2 py-1 rounded bg-primary text-primary-foreground flex items-center gap-1"
          >
            <Plus className="w-3 h-3" /> Shto
          </button>
        }
      >
        {staff.length === 0 ? (
          <Empty />
        ) : (
          <div className="space-y-2">
            {staff.map((s) => (
              <div key={s.id} className="p-3 rounded-lg bg-muted/30">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <Link
                      to="/admin/staff/$id"
                      params={{ id: s.id }}
                      className="text-sm font-medium truncate text-primary hover:underline block"
                    >
                      {s.full_name}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {s.role} · ⭐ {Number(s.rating).toFixed(1)} {s.is_active ? "" : "· ⏸"}
                    </p>
                    {(s.phone || s.email) && (
                      <p className="text-[11px] text-muted-foreground truncate">
                        {s.phone || ""} {s.email ? `· ${s.email}` : ""}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setEditing(s)}
                      className="p-1.5 rounded bg-muted hover:bg-muted/70"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => void remove(s.id)}
                      className="p-1.5 rounded bg-red-500/10 text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
      {(editing || creating) && (
        <StaffEditor
          initial={editing ?? blank}
          onCancel={() => {
            setEditing(null);
            setCreating(false);
          }}
          onSave={save}
        />
      )}
    </>
  );
}

function StaffEditor({
  initial,
  onSave,
  onCancel,
}: {
  initial: Partial<StaffRow>;
  onSave: (r: Partial<StaffRow> & { id?: string }) => Promise<unknown>;
  onCancel: () => void;
}) {
  const [r, setR] = useState(initial);
  return (
    <Card title={initial.id ? "Edito punëtorin" : "Shto punëtor"}>
      <div className="space-y-2">
        <input
          value={r.full_name ?? ""}
          onChange={(e) => setR({ ...r, full_name: e.target.value })}
          placeholder="Emri"
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
        />
        <input
          value={r.role ?? ""}
          onChange={(e) => setR({ ...r, role: e.target.value })}
          placeholder="Roli (p.sh. parukier)"
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
        />
        <input
          value={r.phone ?? ""}
          onChange={(e) => setR({ ...r, phone: e.target.value })}
          placeholder="Telefon"
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
        />
        <input
          value={r.email ?? ""}
          onChange={(e) => setR({ ...r, email: e.target.value })}
          placeholder="Email"
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
        />
        <textarea
          value={r.bio ?? ""}
          onChange={(e) => setR({ ...r, bio: e.target.value })}
          placeholder="Bio"
          rows={2}
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
        />
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={r.is_active ?? true}
            onChange={(e) => setR({ ...r, is_active: e.target.checked })}
          />{" "}
          Aktiv
        </label>
        <div className="flex gap-2">
          <button
            onClick={() => void onSave(r)}
            className="flex-1 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" /> Ruaj
          </button>
          <button onClick={onCancel} className="px-3 py-2 rounded-lg bg-muted text-sm">
            Anulo
          </button>
        </div>
      </div>
    </Card>
  );
}

// ===================== OWNER CONTACT CARD =====================
function OwnerContactCard({
  ownerId,
  businessId,
  onExport,
}: {
  ownerId: string;
  businessId: string;
  onExport: () => void;
}) {
  const [data, setData] = useState<{
    email: string | null;
    phone: string | null;
    last_sign_in_at: string | null;
    created_at: string | null;
    email_confirmed_at: string | null;
    banned_until: string | null;
    profile: {
      full_name: string | null;
      phone: string | null;
      city: string | null;
      account_type: string | null;
      vip_tier: string | null;
    } | null;
    roles: string[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [convCount, setConvCount] = useState(0);

  useEffect(() => {
    if (!ownerId) {
      setLoading(false);
      return;
    }
    let alive = true;
    (async () => {
      try {
        const { data: sess } = await supabase.auth.getSession();
        const token = sess.session?.access_token;

        const mapProfile = (profile: Record<string, unknown>, roles: string[] = []) => ({
          email: (profile.email as string) || null,
          phone: (profile.phone as string) || null,
          last_sign_in_at: null as string | null,
          created_at: (profile.created_at as string) || null,
          email_confirmed_at: (profile.email_confirmed_at as string) || null,
          banned_until: null as string | null,
          profile: {
            full_name: (profile.full_name as string) || null,
            phone: (profile.phone as string) || null,
            city: (profile.city as string) || null,
            account_type: (profile.account_type as string) || null,
            vip_tier: (profile.vip_tier as string) || null,
          },
          roles,
        });

        const [{ data: profile }, { data: roleRows }] = await Promise.all([
          supabase.from("profiles").select("*").eq("id", ownerId).maybeSingle(),
          supabase.from("user_roles").select("role").eq("user_id", ownerId),
        ]);

        if (alive && profile) {
          setData(mapProfile(profile as Record<string, unknown>, (roleRows ?? []).map((r) => r.role)));
        }

        if (token) {
          try {
            const res = await fetch(`/api/admin/users?id=${ownerId}`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) {
              const json = await res.json();
              if (alive && json.user) setData(json.user);
            }
          } catch (err) {
            console.warn("Admin users API:", err);
          }
        }
        const { count } = await supabase
          .from("conversations")
          .select("id", { count: "exact", head: true })
          .eq("business_id", businessId);
        if (alive) setConvCount(count ?? 0);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [ownerId, businessId]);

  const resetOwnerPassword = async () => {
    const password = prompt("Vendos fjalëkalim të ri për pronarin (min 8 karaktere):", "");
    if (!password || password.length < 8) {
      return toast.error("Fjalëkalimi duhet të ketë të paktën 8 karaktere");
    }
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userId: ownerId, action: "reset_password", password }),
      });
      if (!res.ok) throw new Error(await res.text());
      toast.success("Fjalëkalimi i pronarit u rifreskua");
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  if (loading) {
    return (
      <Card title="Pronari & Kontakte">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" /> Po ngarkohet…
        </div>
      </Card>
    );
  }
  if (!ownerId) {
    return (
      <Card title="Pronari & Kontakte">
        <p className="text-sm text-muted-foreground">Ky biznes nuk ka pronar të lidhur (owner_id bosh).</p>
      </Card>
    );
  }
  if (!data) {
    return (
      <Card title="Pronari & Kontakte">
        <p className="text-sm text-destructive">Nuk u arrit të lexohen të dhënat e pronarit.</p>
        <p className="text-xs text-muted-foreground mt-2">Kontrollo që profili ekziston te Përdoruesit, ose shto SUPABASE_SERVICE_ROLE_KEY për email/auth.</p>
      </Card>
    );
  }

  const phone = data.phone || data.profile?.phone || null;
  const isBanned = !!data.banned_until && new Date(data.banned_until) > new Date();

  return (
    <Card title="Pronari & Kontakte">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <ContactField label="Emri i plotë" value={data.profile?.full_name || "—"} />
        <ContactField
          label="Email"
          value={data.email || "—"}
          href={data.email ? `mailto:${data.email}` : undefined}
        />
        <ContactField
          label="Telefoni"
          value={phone || "—"}
          href={phone ? `tel:${phone}` : undefined}
        />
        <ContactField label="Qyteti" value={data.profile?.city || "—"} />
        <ContactField
          label="Llogaria"
          value={`${data.profile?.account_type || "personal"}${data.profile?.vip_tier && data.profile.vip_tier !== "none" ? ` · VIP ${data.profile.vip_tier}` : ""}`}
        />
        <ContactField label="Rolet" value={data.roles.length ? data.roles.join(", ") : "user"} />
        <ContactField
          label="Email i konfirmuar"
          value={
            data.email_confirmed_at ? new Date(data.email_confirmed_at).toLocaleDateString() : "Jo"
          }
        />
        <ContactField
          label="Hyrja e fundit"
          value={
            data.last_sign_in_at ? new Date(data.last_sign_in_at).toLocaleString() : "Asnjëherë"
          }
        />
        <ContactField
          label="Krijuar"
          value={data.created_at ? new Date(data.created_at).toLocaleDateString() : "—"}
        />
        <ContactField label="Bisedat me klientët" value={String(convCount)} />
      </div>
      {isBanned && (
        <div className="mt-3 px-3 py-2 rounded-lg bg-destructive/10 text-destructive text-xs font-bold flex items-center gap-2">
          <Ban className="w-4 h-4" /> Llogari e bllokuar deri më{" "}
          {new Date(data.banned_until!).toLocaleString()}
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {data.email && (
          <a
            href={`mailto:${data.email}`}
            className="px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-bold flex items-center gap-1.5"
          >
            <Mail className="w-3.5 h-3.5" /> Email
          </a>
        )}
        {phone && (
          <a
            href={`tel:${phone}`}
            className="px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-700 text-xs font-bold flex items-center gap-1.5"
          >
            <Phone className="w-3.5 h-3.5" /> Telefono
          </a>
        )}
        <button
          onClick={onExport}
          className="px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-700 text-xs font-bold flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" /> Export Business
        </button>
        <button
          onClick={resetOwnerPassword}
          className="px-3 py-1.5 rounded-lg bg-orange-500/10 text-orange-700 text-xs font-bold flex items-center gap-1.5"
        >
          <Key className="w-3.5 h-3.5" /> Reset Owner Password
        </button>
        <Link
          to="/admin/customer/$id"
          params={{ id: ownerId }}
          className="px-3 py-1.5 rounded-lg bg-foreground text-background text-xs font-bold flex items-center gap-1.5"
        >
          <Users className="w-3.5 h-3.5" /> Profili i pronarit
        </Link>
      </div>
    </Card>
  );
}

function ContactField({ label, value, href }: { label: string; value: string; href?: string }) {
  return (
    <div className="flex flex-col gap-0.5 p-2 rounded-lg bg-muted/40">
      <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      {href ? (
        <a href={href} className="text-sm font-bold truncate text-primary">
          {value}
        </a>
      ) : (
        <span className="text-sm font-bold truncate">{value}</span>
      )}
    </div>
  );
}

function ServicesPanel({
  businessId,
  services,
  onChange,
  onLog,
}: {
  businessId: string;
  services: ServiceRow[];
  onChange: () => void;
  onLog: (action: string, details?: Record<string, unknown>) => Promise<unknown>;
}) {
  const [editing, setEditing] = useState<ServiceRow | null>(null);
  const [creating, setCreating] = useState(false);
  const blank: Partial<ServiceRow> = {
    name: "",
    description: "",
    price: 0,
    duration_minutes: 30,
    is_active: true,
  };

  const save = async (row: Partial<ServiceRow> & { id?: string }) => {
    if (!row.name?.trim()) return toast.error("Emri është i detyrueshëm");
    if (row.id) {
      const { error } = await supabase
        .from("services")
        .update({
          name: row.name,
          description: row.description || null,
          price: Number(row.price ?? 0),
          duration_minutes: Number(row.duration_minutes ?? 30),
          is_active: row.is_active ?? true,
        })
        .eq("id", row.id);
      if (error) return toast.error(error.message);
      await onLog("service_update", { service_id: row.id });
    } else {
      const { error } = await supabase.from("services").insert({
        business_id: businessId,
        name: row.name!,
        description: row.description || null,
        price: Number(row.price ?? 0),
        duration_minutes: Number(row.duration_minutes ?? 30),
        is_active: row.is_active ?? true,
      });
      if (error) return toast.error(error.message);
      await onLog("service_create", { name: row.name });
    }
    setEditing(null);
    setCreating(false);
    toast.success("U ruajt");
    onChange();
  };

  const remove = async (id: string) => {
    if (!confirm("Fshi këtë shërbim?")) return;
    const { error } = await supabase.from("services").delete().eq("id", id);
    if (error) return toast.error(error.message);
    await onLog("service_delete", { service_id: id });
    toast.success("U fshi");
    onChange();
  };

  return (
    <>
      <Card
        title={`Shërbimet (${services.length})`}
        action={
          <button
            onClick={() => setCreating(true)}
            className="text-xs px-2 py-1 rounded bg-primary text-primary-foreground flex items-center gap-1"
          >
            <Plus className="w-3 h-3" /> Shto
          </button>
        }
      >
        {services.length === 0 ? (
          <Empty />
        ) : (
          <div className="space-y-2">
            {services.map((s) => (
              <div key={s.id} className="p-3 rounded-lg bg-muted/30">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">
                      {s.name} {s.is_active ? "" : "· ⏸"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {s.duration_minutes} min · {formatMKD(Number(s.price), 0)}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setEditing(s)}
                      className="p-1.5 rounded bg-muted hover:bg-muted/70"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => void remove(s.id)}
                      className="p-1.5 rounded bg-red-500/10 text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
      {(editing || creating) && (
        <ServiceEditor
          initial={editing ?? blank}
          onCancel={() => {
            setEditing(null);
            setCreating(false);
          }}
          onSave={save}
        />
      )}
    </>
  );
}

function ServiceEditor({
  initial,
  onSave,
  onCancel,
}: {
  initial: Partial<ServiceRow>;
  onSave: (r: Partial<ServiceRow> & { id?: string }) => Promise<unknown>;
  onCancel: () => void;
}) {
  const [r, setR] = useState(initial);
  return (
    <Card title={initial.id ? "Edito shërbimin" : "Shto shërbim"}>
      <div className="space-y-2">
        <input
          value={r.name ?? ""}
          onChange={(e) => setR({ ...r, name: e.target.value })}
          placeholder="Emri"
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
        />
        <textarea
          value={r.description ?? ""}
          onChange={(e) => setR({ ...r, description: e.target.value })}
          placeholder="Përshkrim"
          rows={2}
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            value={r.price ?? 0}
            onChange={(e) => setR({ ...r, price: Number(e.target.value) })}
            placeholder="Çmimi"
            className="px-3 py-2 rounded-lg border bg-background text-sm"
          />
          <input
            type="number"
            value={r.duration_minutes ?? 30}
            onChange={(e) => setR({ ...r, duration_minutes: Number(e.target.value) })}
            placeholder="Minuta"
            className="px-3 py-2 rounded-lg border bg-background text-sm"
          />
        </div>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={r.is_active ?? true}
            onChange={(e) => setR({ ...r, is_active: e.target.checked })}
          />{" "}
          Aktiv
        </label>
        <div className="flex gap-2">
          <button
            onClick={() => void onSave(r)}
            className="flex-1 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" /> Ruaj
          </button>
          <button onClick={onCancel} className="px-3 py-2 rounded-lg bg-muted text-sm">
            Anulo
          </button>
        </div>
      </div>
    </Card>
  );
}

function BookingsPanel({
  businessId,
  bookings,
  services,
  staff,
  customers,
  onChange,
  onLog,
  onExport,
  onDelete,
  onStatusChange,
}: {
  businessId: string;
  bookings: Booking[];
  services: ServiceRow[];
  staff: StaffRow[];
  customers: CustomerAgg[];
  onChange: () => void;
  onLog: (action: string, details?: Record<string, unknown>) => Promise<unknown>;
  onExport: () => void;
  onDelete: (id: string) => Promise<unknown>;
  onStatusChange: (id: string, status: string) => Promise<unknown>;
}) {
  const [editing, setEditing] = useState<Booking | null>(null);
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState<string>("all");
  const listRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(() => {
    if (filter === "all") return bookings;
    return bookings.filter((b) => b.status === filter);
  }, [bookings, filter]);

  useEffect(() => {
    if (listRef.current) {
      // Scroll the bookings list into view when filters change
      listRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [filter]);

  const save = async (b: Partial<Booking> & { id?: string; user_id?: string }) => {
    if (!b.booking_date || !b.booking_time) return toast.error("Datë dhe orë janë të detyrueshme");
    if (!b.user_id) return toast.error("Zgjidh klientin");
    const payload = {
      business_id: businessId,
      user_id: b.user_id,
      booking_date: b.booking_date,
      booking_time: b.booking_time,
      service_id: b.service_id || null,
      staff_id: b.staff_id || null,
      total_price: b.total_price ? Number(b.total_price) : null,
      notes: b.notes || null,
      status: (b.status as Booking["status"]) || "pending",
    } as never;
    if (b.id) {
      const { error } = await supabase.from("bookings").update(payload).eq("id", b.id);
      if (error) return toast.error(error.message);
      await onLog("booking_update", { booking_id: b.id });
    } else {
      const { error } = await supabase.from("bookings").insert([payload] as never);
      if (error) return toast.error(error.message);
      await onLog("booking_create_manual", payload);
    }
    setEditing(null);
    setCreating(false);
    toast.success("U ruajt");
    onChange();
  };

  const blank: Partial<Booking> & { user_id?: string } = {
    booking_date: new Date().toISOString().slice(0, 10),
    booking_time: "10:00",
    status: "pending",
    user_id: customers[0]?.user_id,
  };

  return (
    <>
      <Card
        title={`Rezervimet (${filtered.length}/${bookings.length})`}
        action={
          <div className="flex gap-1">
            <button
              onClick={() => setCreating(true)}
              className="text-xs px-2 py-1 rounded bg-primary text-primary-foreground flex items-center gap-1"
            >
              <Plus className="w-3 h-3" /> Krijo
            </button>
            <button
              onClick={onExport}
              className="text-xs px-2 py-1 rounded bg-muted flex items-center gap-1"
            >
              <Download className="w-3 h-3" /> CSV
            </button>
          </div>
        }
      >
        <div className="flex gap-1 mb-2 overflow-x-auto">
          {["all", "pending", "approved", "completed", "cancelled", "no_show"].map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`text-xs px-2 py-1 rounded whitespace-nowrap ${filter === s ? "bg-primary text-primary-foreground" : "bg-muted"}`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="mb-3">
          <BookingCalendar
            bookings={filtered as unknown as CalendarBooking[]}
            staff={staff.map((s) => ({ id: s.id, full_name: s.full_name }))}
            customers={customers.map((c) => ({
              id: c.user_id,
              full_name: c.full_name,
              phone: c.phone,
            }))}
            services={services
              .map((s) => ({ id: s.id, full_name: s.name }))
              .map((s) => ({ id: s.id, name: s.full_name }))}
            onChanged={onChange}
          />
        </div>
        {filtered.length === 0 ? (
          <Empty />
        ) : (
          <div ref={listRef} className="space-y-1.5 max-h-[60vh] overflow-y-auto">
            {filtered.slice(0, 200).map((b) => {
              const cust = customers.find((c) => c.user_id === b.user_id);
              const svc = services.find((s) => s.id === b.service_id);
              const stf = staff.find((s) => s.id === b.staff_id);
              return (
                <div key={b.id} className="p-2 rounded-lg bg-muted/30 text-xs">
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">
                        {b.booking_date} · {b.booking_time.slice(0, 5)}{" "}
                        <span className="text-[10px] text-muted-foreground">({b.status})</span>
                      </p>
                      <p className="text-muted-foreground truncate">
                        {cust?.full_name || "Klient"} {svc ? `· ${svc.name}` : ""}{" "}
                        {stf ? `· ${stf.full_name}` : ""}
                      </p>
                      {b.notes && (
                        <p className="text-muted-foreground italic truncate">"{b.notes}"</p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-emerald-600 font-bold whitespace-nowrap">
                        {formatMKD(Number(b.total_price ?? 0), 0)}
                      </span>
                      <div className="flex flex-wrap gap-1 justify-end">
                        <button onClick={() => setEditing(b)} className="p-1 rounded bg-muted">
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() =>
                            void onStatusChange(
                              b.id,
                              b.status === "pending"
                                ? "approved"
                                : b.status === "approved"
                                  ? "completed"
                                  : "cancelled",
                            )
                          }
                          className="p-1 rounded bg-blue-500/10 text-blue-600 hover:bg-blue-500/20"
                          title="Ndrysho statusin"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => void onDelete(b.id)}
                          className="p-1 rounded bg-red-500/10 text-red-600"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
      {(editing || creating) && (
        <BookingEditor
          initial={editing ?? blank}
          services={services}
          staff={staff}
          customers={customers}
          onCancel={() => {
            setEditing(null);
            setCreating(false);
          }}
          onSave={save}
        />
      )}
    </>
  );
}

function BookingEditor({
  initial,
  services,
  staff,
  customers,
  onSave,
  onCancel,
}: {
  initial: Partial<Booking> & { user_id?: string };
  services: ServiceRow[];
  staff: StaffRow[];
  customers: CustomerAgg[];
  onSave: (b: Partial<Booking> & { id?: string; user_id?: string }) => Promise<unknown>;
  onCancel: () => void;
}) {
  const [b, setB] = useState(initial);
  const [search, setSearch] = useState("");
  const visibleCustomers = useMemo(
    () =>
      customers.filter((c) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return [c.full_name, c.phone, c.user_id].filter(Boolean).join(" ").toLowerCase().includes(q);
      }),
    [customers, search],
  );
  return (
    <Card title={initial.id ? "Edito rezervimin" : "Krijo rezervim manual"}>
      <div className="space-y-2">
        <div className="space-y-1">
          <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Kërko klientin</label>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Emër, telefon, ID"
            className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
          />
          <select
            value={b.user_id ?? ""}
            onChange={(e) => setB({ ...b, user_id: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
          >
            <option value="">— Zgjidh klientin —</option>
            {visibleCustomers.map((c) => (
              <option key={c.user_id} value={c.user_id}>
                {c.full_name || c.user_id.slice(0, 8)} · {c.phone || "Pa telefon"}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="date"
            value={b.booking_date ?? ""}
            onChange={(e) => setB({ ...b, booking_date: e.target.value })}
            className="px-3 py-2 rounded-lg border bg-background text-sm"
          />
          <input
            type="time"
            value={(b.booking_time ?? "").slice(0, 5)}
            onChange={(e) => setB({ ...b, booking_time: e.target.value })}
            className="px-3 py-2 rounded-lg border bg-background text-sm"
          />
        </div>
        <select
          value={b.service_id ?? ""}
          onChange={(e) => {
            const sv = services.find((s) => s.id === e.target.value);
            setB({
              ...b,
              service_id: e.target.value || null,
              total_price: sv ? Number(sv.price) : b.total_price,
            });
          }}
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
        >
          <option value="">— Pa shërbim —</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({formatMKD(Number(s.price), 0)})
            </option>
          ))}
        </select>
        <select
          value={b.staff_id ?? ""}
          onChange={(e) => setB({ ...b, staff_id: e.target.value || null })}
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
        >
          <option value="">— Pa staf —</option>
          {staff.map((s) => (
            <option key={s.id} value={s.id}>
              {s.full_name}
            </option>
          ))}
        </select>
        <input
          type="number"
          value={b.total_price ?? 0}
          onChange={(e) => setB({ ...b, total_price: Number(e.target.value) })}
          placeholder="Çmimi total"
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
        />
        <select
          value={b.status ?? "pending"}
          onChange={(e) => setB({ ...b, status: e.target.value as Booking["status"] })}
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
        >
          <option value="pending">Në pritje</option>
          <option value="approved">Aprovuar</option>
          <option value="completed">Përfunduar</option>
          <option value="cancelled">Anuluar</option>
          <option value="no_show">No-show</option>
        </select>
        <textarea
          value={b.notes ?? ""}
          onChange={(e) => setB({ ...b, notes: e.target.value })}
          placeholder="Shënime"
          rows={2}
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
        />
        <div className="flex gap-2">
          <button
            onClick={() => void onSave(b)}
            className="flex-1 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" /> Ruaj
          </button>
          <button onClick={onCancel} className="px-3 py-2 rounded-lg bg-muted text-sm">
            Anulo
          </button>
        </div>
      </div>
    </Card>
  );
}

function LiveViewsPanel({
  businessId,
  ownerId,
  businessName,
}: {
  businessId: string;
  ownerId: string;
  businessName: string;
}) {
  const navigate = useNavigate();
  const [embed, setEmbed] = useState<"client" | "owner">("client");
  const clientPath = `/business/${businessId}?preview=business`;
  const ownerPath = `/manage/${businessId}`;

  return (
    <>
      <Card title="Pamja si përdoruesi — sikur je kyçur si ata">
        <p className="text-xs text-muted-foreground mb-3">
          Shiko dhe menaxho si klient (faqja publike), si pronar (paneli) ose profilin e pronarit.
          Për ndryshime të plota përdor skedat në të majtë.
        </p>
        <div className="flex flex-wrap gap-2 mb-4">
          <button
            type="button"
            onClick={() => setEmbed("client")}
            className={`px-3 py-2 rounded-lg text-sm font-bold ${embed === "client" ? "bg-primary text-primary-foreground" : "bg-muted"}`}
          >
            Si klient (faqja e biznesit)
          </button>
          <button
            type="button"
            onClick={() => setEmbed("owner")}
            className={`px-3 py-2 rounded-lg text-sm font-bold ${embed === "owner" ? "bg-primary text-primary-foreground" : "bg-muted"}`}
          >
            Si pronar (paneli)
          </button>
        </div>
        <div className="flex flex-wrap gap-2 mb-3">
          <button
            type="button"
            onClick={() =>
              navigate({
                to: "/business/$id",
                params: { id: businessId },
                search: { preview: "business" },
              })
            }
            className="text-xs px-3 py-2 rounded-lg bg-blue-600 text-white font-bold flex items-center gap-1"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Hap faqen e klientit
          </button>
          <button
            type="button"
            onClick={() => navigate({ to: "/admin/business/$id", params: { id: businessId } })}
            className="text-xs px-3 py-2 rounded-lg border font-bold flex items-center gap-1"
          >
            <LayoutDashboard className="w-3.5 h-3.5" /> Qendra e plotë (këtu)
          </button>
          <button
            type="button"
            onClick={() => navigate({ to: "/profile", search: { previewUserId: ownerId } })}
            className="text-xs px-3 py-2 rounded-lg border font-bold flex items-center gap-1"
          >
            <UserCircle className="w-3.5 h-3.5" /> Profili i pronarit
          </button>
          <Link
            to="/admin/customer/$id"
            params={{ id: ownerId }}
            className="text-xs px-3 py-2 rounded-lg border font-bold flex items-center gap-1"
          >
            Admin: pronari →
          </Link>
        </div>
        <div className="rounded-xl border overflow-hidden bg-muted/20" style={{ minHeight: 480 }}>
          <iframe
            title={embed === "client" ? `Klient: ${businessName}` : `Pronar: ${businessName}`}
            src={embed === "client" ? clientPath : ownerPath}
            className="w-full border-0"
            style={{ height: "min(70vh, 640px)" }}
          />
        </div>
      </Card>
    </>
  );
}

function PromotionsPanel({
  businessId,
  promos,
  onChange,
}: {
  businessId: string;
  promos: Promo[];
  onChange: () => void;
}) {
  const { user } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "",
    description: "",
    discount_percent: 10,
    starts_at: "",
    ends_at: "",
    is_active: true,
  });

  const create = async () => {
    if (!user?.id || !form.title || !form.starts_at || !form.ends_at)
      return toast.error("Plotësoni titullin dhe datat");
    setBusy("new");
    const { error } = await supabase.from("promotions").insert([
      {
        title: form.title,
        description: form.description || null,
        discount_percent: form.discount_percent,
        business_id: businessId,
        created_by: user.id,
        starts_at: form.starts_at,
        ends_at: form.ends_at,
        is_active: form.is_active,
      },
    ] as never);
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success("Promocioni u krijua");
    setShowForm(false);
    setForm({
      title: "",
      description: "",
      discount_percent: 10,
      starts_at: "",
      ends_at: "",
      is_active: true,
    });
    onChange();
  };

  const toggle = async (p: Promo) => {
    setBusy(p.id);
    const { error } = await supabase
      .from("promotions")
      .update({ is_active: !p.is_active })
      .eq("id", p.id);
    setBusy(null);
    if (error) return toast.error(error.message);
    onChange();
  };

  const remove = async (pid: string) => {
    if (!confirm("Fshi këtë promocion?")) return;
    setBusy(pid);
    const { error } = await supabase.from("promotions").delete().eq("id", pid);
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success("U fshi");
    onChange();
  };

  return (
    <Card
      title={`Promocione (${promos.length})`}
      action={
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="text-xs px-3 py-1.5 rounded-lg bg-primary text-primary-foreground font-bold"
        >
          {showForm ? "Mbyll" : "+ Shto ofertë"}
        </button>
      }
    >
      {showForm && (
        <div className="mb-4 p-3 rounded-lg border bg-muted/20 space-y-2">
          <input
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="Titulli"
            className="w-full h-10 px-3 rounded-lg border text-sm"
          />
          <textarea
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="Përshkrimi"
            rows={2}
            className="w-full px-3 py-2 rounded-lg border text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              value={form.discount_percent}
              onChange={(e) => setForm((f) => ({ ...f, discount_percent: Number(e.target.value) }))}
              placeholder="%"
              className="h-10 px-3 rounded-lg border text-sm"
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
              />{" "}
              Aktive
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={form.starts_at}
              onChange={(e) => setForm((f) => ({ ...f, starts_at: e.target.value }))}
              className="h-10 px-3 rounded-lg border text-sm"
            />
            <input
              type="date"
              value={form.ends_at}
              onChange={(e) => setForm((f) => ({ ...f, ends_at: e.target.value }))}
              className="h-10 px-3 rounded-lg border text-sm"
            />
          </div>
          <button
            type="button"
            disabled={busy === "new"}
            onClick={() => void create()}
            className="w-full h-10 rounded-lg bg-primary text-primary-foreground text-sm font-bold"
          >
            Krijo promocionin
          </button>
        </div>
      )}
      {promos.length === 0 ? (
        <Empty />
      ) : (
        <div className="space-y-2">
          {promos.map((p) => (
            <div
              key={p.id}
              className="p-3 rounded-lg bg-muted/30 flex justify-between gap-2 items-start"
            >
              <div>
                <p className="text-sm font-bold">{p.title}</p>
                <p className="text-xs text-muted-foreground">{p.description || "—"}</p>
                <p className="text-xs mt-1">
                  -{p.discount_percent}% · {new Date(p.starts_at).toLocaleDateString()} →{" "}
                  {new Date(p.ends_at).toLocaleDateString()}
                </p>
              </div>
              <div className="flex flex-col gap-1 shrink-0">
                <button
                  type="button"
                  disabled={busy === p.id}
                  onClick={() => void toggle(p)}
                  className="text-xs px-2 py-1 rounded bg-muted font-medium"
                >
                  {p.is_active ? "Çaktivizo" : "Aktivizo"}
                </button>
                <button
                  type="button"
                  disabled={busy === p.id}
                  onClick={() => void remove(p.id)}
                  className="text-xs px-2 py-1 rounded bg-red-500/10 text-red-600"
                >
                  Fshi
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function CustomersPanel({
  businessId,
  customers,
  canEditProfile,
  onChange,
  onLog,
  onFlag,
  onExport,
}: {
  businessId: string;
  customers: CustomerAgg[];
  canEditProfile: boolean;
  onChange: () => void;
  onLog: (action: string, details?: Record<string, unknown>) => Promise<unknown>;
  onFlag: (
    uid: string,
    field: "is_vip" | "is_problematic" | "is_silent_blocked",
    value: boolean,
  ) => Promise<unknown>;
  onExport: () => void;
}) {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const listRef = useRef<HTMLDivElement | null>(null);
  const [editing, setEditing] = useState<CustomerAgg | null>(null);
  const [messaging, setMessaging] = useState<CustomerAgg | null>(null);
  const filtered = customers.filter((c) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return c.full_name?.toLowerCase().includes(q) || c.phone?.toLowerCase().includes(q);
  });

  useEffect(() => {
    if (listRef.current) listRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [search]);

  const saveProfile = async (uid: string, full_name: string, phone: string, note: string) => {
    if (canEditProfile) {
      const { error } = await supabase.from("profiles").update({ full_name, phone }).eq("id", uid);
      if (error) return toast.error(error.message);
    }
    const { error: ne } = await supabase.from("customer_notes").upsert(
      [
        {
          business_id: businessId,
          customer_id: uid,
          note,
        },
      ] as never,
      { onConflict: "business_id,customer_id" },
    );
    if (ne) return toast.error(ne.message);
    await onLog("customer_profile_update", { customer_id: uid });
    toast.success("U ruajt");
    setEditing(null);
    onChange();
  };

  const sendMsg = async (uid: string, title: string, body: string) => {
    if (!body.trim()) return;
    const { error } = await supabase.from("notifications").insert({
      user_id: uid,
      type: "admin_message",
      title,
      message: body,
      link: `/business/${businessId}`,
    });
    if (error) return toast.error(error.message);
    await onLog("customer_message", { customer_id: uid });
    toast.success("Mesazhi u dërgua");
    setMessaging(null);
  };

  return (
    <>
      <Card
        title={`Klientët (${filtered.length}/${customers.length})`}
        action={
          <button
            onClick={onExport}
            className="text-xs px-2 py-1 rounded bg-muted flex items-center gap-1"
          >
            <Download className="w-3 h-3" /> CSV
          </button>
        }
      >
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Kërko sipas emrit/telefonit..."
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm mb-2"
        />
        {filtered.length === 0 ? (
          <Empty />
        ) : (
          <div ref={listRef} className="space-y-2 max-h-[60vh] overflow-y-auto">
            {filtered.map((c) => (
              <div key={c.user_id} className="p-3 rounded-lg bg-muted/30">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate flex items-center gap-1">
                      <Link
                        to="/admin/customer/$id"
                        params={{ id: c.user_id }}
                        className="text-primary hover:underline"
                      >
                        {c.full_name || "Pa emër"}
                      </Link>
                      {c.note?.is_vip && <Crown className="w-3 h-3 text-amber-500" />}
                      {c.note?.is_problematic && <AlertTriangle className="w-3 h-3 text-red-500" />}
                      {c.note?.is_silent_blocked && <Ban className="w-3 h-3 text-rose-600" />}
                    </p>
                    <p className="text-xs text-muted-foreground">{c.phone || "—"}</p>
                    <p className="text-xs mt-1">
                      {c.bookings_total} rez. · ✓{c.completed} · ✗{c.cancelled} · NS:{c.no_show} ·{" "}
                      {formatMKD(c.revenue, 0)}
                    </p>
                    {c.last_visit && (
                      <p className="text-xs text-muted-foreground">
                        Vizita e fundit: {c.last_visit}
                      </p>
                    )}
                    {c.note?.note && (
                      <p className="text-[11px] mt-1 italic text-muted-foreground">
                        "{c.note.note}"
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        navigate({ to: "/profile", search: { previewUserId: c.user_id } })
                      }
                      className="text-xs px-2 py-1 rounded bg-violet-500/10 text-violet-700 font-bold"
                    >
                      Si klient
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        navigate({ to: "/admin/customer/$id", params: { id: c.user_id } })
                      }
                      className="text-xs px-2 py-1 rounded bg-primary/10 text-primary font-bold"
                    >
                      Admin
                    </button>
                    <button
                      onClick={() => setEditing(c)}
                      className="text-xs px-2 py-1 rounded bg-muted flex items-center gap-1"
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => setMessaging(c)}
                      className="text-xs px-2 py-1 rounded bg-blue-500/10 text-blue-700"
                    >
                      <Send className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => void onFlag(c.user_id, "is_vip", !c.note?.is_vip)}
                      className="text-xs px-2 py-1 rounded bg-amber-500/10 text-amber-700"
                    >
                      VIP
                    </button>
                    <button
                      onClick={() =>
                        void onFlag(c.user_id, "is_problematic", !c.note?.is_problematic)
                      }
                      className="text-xs px-2 py-1 rounded bg-red-500/10 text-red-700"
                    >
                      !
                    </button>
                    <button
                      onClick={() =>
                        void onFlag(c.user_id, "is_silent_blocked", !c.note?.is_silent_blocked)
                      }
                      className="text-xs px-2 py-1 rounded bg-rose-500/10 text-rose-700"
                    >
                      Bllo
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
      {editing && (
        <CustomerEditor
          c={editing}
          canEditProfile={canEditProfile}
          onCancel={() => setEditing(null)}
          onSave={saveProfile}
        />
      )}
      {messaging && (
        <CustomerMessage c={messaging} onCancel={() => setMessaging(null)} onSend={sendMsg} />
      )}
    </>
  );
}

function CustomerEditor({
  c,
  canEditProfile,
  onSave,
  onCancel,
}: {
  c: CustomerAgg;
  canEditProfile: boolean;
  onSave: (uid: string, name: string, phone: string, note: string) => Promise<unknown>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(c.full_name ?? "");
  const [phone, setPhone] = useState(c.phone ?? "");
  const [note, setNote] = useState(c.note?.note ?? "");
  return (
    <Card title="Edito klientin">
      <div className="space-y-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Emri"
          disabled={!canEditProfile}
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm disabled:opacity-50"
        />
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Telefon"
          disabled={!canEditProfile}
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm disabled:opacity-50"
        />
        {!canEditProfile && (
          <p className="text-[10px] text-muted-foreground">
            Nuk keni leje për të edituar profilin.
          </p>
        )}
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Shënim privat (vetëm për biznesin)"
          rows={3}
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
        />
        <div className="flex gap-2">
          <button
            onClick={() => void onSave(c.user_id, name, phone, note)}
            className="flex-1 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" /> Ruaj
          </button>
          <button onClick={onCancel} className="px-3 py-2 rounded-lg bg-muted text-sm">
            Anulo
          </button>
        </div>
      </div>
    </Card>
  );
}

function ReviewAddForm({
  customers,
  onCancel,
  onSave,
}: {
  customers: CustomerAgg[];
  onCancel: () => void;
  onSave: (payload: { user_id: string; rating: number; comment: string; author_name?: string; author_email?: string; author_phone?: string }) => Promise<unknown>;
}) {
  const [userId, setUserId] = useState(customers[0]?.user_id ?? "");
  const [manualName, setManualName] = useState("");
  const [manualEmail, setManualEmail] = useState("");
  const [manualPhone, setManualPhone] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  return (
    <Card title="Review i ri">
      <div className="space-y-2">
        {customers.length > 0 ? (
          <div className="space-y-1.5">
            <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Klienti ekzistues</label>
            <select
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
            >
              <option value="">— Zgjidh klientin —</option>
              {customers.map((c) => (
                <option key={c.user_id} value={c.user_id}>
                  {c.full_name || c.user_id.slice(0, 8)} · {c.phone || "Pa telefon"}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <div className="space-y-1.5">
          <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Emri manual (opsional)</label>
          <input
            value={manualName}
            onChange={(e) => setManualName(e.target.value)}
            placeholder="Emri i klientit për review manual"
            className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            value={manualEmail}
            onChange={(e) => setManualEmail(e.target.value)}
            placeholder="Email (opsional)"
            className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
          />
          <input
            value={manualPhone}
            onChange={(e) => setManualPhone(e.target.value)}
            placeholder="Telefon (opsional)"
            className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-muted-foreground">Rating (1–5)</label>
          <input
            type="number"
            min={1}
            max={5}
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="w-20 px-2 py-1 rounded border bg-background text-sm"
          />
        </div>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={3}
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
          placeholder="Komenti"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setSaving(true);
              void onSave({ user_id: userId, rating, comment, author_name: manualName, author_email: manualEmail, author_phone: manualPhone }).finally(() => setSaving(false));
            }}
            disabled={saving}
            className="flex-1 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50"
          >
            Ruaj
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-2 rounded-lg bg-muted text-sm"
          >
            Anulo
          </button>
        </div>
      </div>
    </Card>
  );
}

function ReviewEditor({
  review,
  onCancel,
  onSave,
}: {
  review: ReviewRow;
  onCancel: () => void;
  onSave: (
    id: string,
    payload: { rating?: number; comment?: string; owner_response?: string | null },
  ) => Promise<unknown>;
}) {
  const [rating, setRating] = useState(review.rating);
  const [comment, setComment] = useState(review.comment ?? "");
  const [response, setResponse] = useState(review.owner_response ?? "");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    await onSave(review.id, {
      rating,
      comment: comment || undefined,
      owner_response: response || null,
    });
    setSaving(false);
  };

  return (
    <Card title="Edito Review">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <label className="text-xs text-muted-foreground">Rating</label>
          <input
            type="number"
            min={0}
            max={5}
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="w-20 px-2 py-1 rounded border bg-background text-sm"
          />
        </div>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={3}
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
          placeholder="Koment"
        />
        <textarea
          value={response}
          onChange={(e) => setResponse(e.target.value)}
          rows={2}
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
          placeholder="Përgjigjia e pronarit (opsionale)"
        />
        <div className="flex gap-2">
          <button
            onClick={() => void save()}
            disabled={saving}
            className="flex-1 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium"
          >
            Ruaj
          </button>
          <button onClick={onCancel} className="px-3 py-2 rounded-lg bg-muted text-sm">
            Anulo
          </button>
        </div>
      </div>
    </Card>
  );
}

function CustomerMessage({
  c,
  onSend,
  onCancel,
}: {
  c: CustomerAgg;
  onSend: (uid: string, title: string, body: string) => Promise<unknown>;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState("Nga ekipi");
  const [body, setBody] = useState("");
  return (
    <Card title={`Mesazh për ${c.full_name || "klientin"}`}>
      <div className="space-y-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
        />
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={4}
          placeholder="Mesazhi…"
          className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
        />
        <div className="flex gap-2">
          <button
            onClick={() => void onSend(c.user_id, title, body)}
            disabled={!body.trim()}
            className="flex-1 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Send className="w-4 h-4" /> Dërgo
          </button>
          <button onClick={onCancel} className="px-3 py-2 rounded-lg bg-muted text-sm">
            Anulo
          </button>
        </div>
      </div>
    </Card>
  );
}
