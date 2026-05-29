import { createFileRoute, Link, useNavigate, Outlet, useRouterState } from "@tanstack/react-router";
import {
  AdminAnalyticsSection,
  AdminSettingsSection,
  AdminSupportSection,
} from "@/components/upio/AdminPlatformSections";
import { useEffect, useState, useCallback, useMemo } from "react";
import {
  ArrowLeft,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  XCircle,
  Crown,
  Building2,
  Users as UsersIcon,
  Calendar,
  Search,
  Trash2,
  Sparkles,
  Star,
  Plus,
  Edit3,
  MessageSquare,
  TrendingUp,
  Activity,
  LifeBuoy,
  Award,
  FileText,
  ImageIcon,
  Tag,
  Megaphone,
  Send,
  Download,
  X,
  Phone,
  Mail,
  Coins,
  
  PauseCircle,
  PlayCircle,
  Settings,
  Filter,
  DollarSign,
  Trophy,
  Inbox,
  Heart,
  Database,
  AlertTriangle,
  Zap,
  Clock,
  ListChecks,
  BellRing,
  ShieldAlert,
  RefreshCw,
  Globe,
  Eye,
  EyeOff,
  Hash,
  Wrench,
  Save,
  Type,
  Percent,
  Link2,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  LogOut,
  LayoutDashboard,
  Menu,
  User,
  Bell,
  ChevronDown,
  Home,
  Briefcase,
  UserCheck,
  MessageCircle,
  PieChart,
  Cog,
  Layers,
  Target,
  MapPin,
  CreditCard,
  AlertCircle,
  CheckSquare,
  BookOpen,
  Smartphone,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { MediaManager } from "@/components/upio/MediaManager";
import { BusinessSearchSelect } from "@/components/upio/BusinessSearchSelect";
import type { Database as SupabaseDatabase } from "@/integrations/supabase/types";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { PlatformAdminLayout, type PlatformNavGroup } from "@/components/upio/PlatformAdminLayout";
import { AdminStatCard, AdminCard, adminCardPad } from "@/components/upio/admin-ui";
import { formatMKD } from "@/lib/currency";
import { fetchProfilesForAdmin } from "@/lib/profile-query";
import { patchAdminUser } from "@/lib/admin-user-actions";
import { canUseDatabaseBusinessId } from "@/lib/fetch-business";
import { watchTable } from "@/lib/supabase-realtime";
import { mergeAdminBusinessData } from "@/lib/admin-business-data";
import { getLocalBusinesses, saveLocalBusinesses } from "@/lib/local-business-store";
import { getLocalBookings } from "@/lib/local-booking-store";
import { getReviewAuthorDisplay } from "@/lib/review-privacy";
import {
  DEFAULT_ADMIN_BUSINESS_STATUS_FILTER,
  matchesAdminBusinessStatusFilter,
} from "@/lib/admin-business-filter";
import { getLocalVerificationOverride, mergeLocalVerificationOverride, saveLocalVerificationOverride } from "@/lib/verification";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Super Admin Dashboard — UPIO" }] }),
  component: AdminDashboard,
});

type BizStatus = "pending" | "approved" | "suspended" | "rejected";
type Biz = {
  id: string;
  name: string;
  category: string;
  city: string;
  status: BizStatus;
  is_vip: boolean;
  owner_id: string;
  created_at: string;
  rating: number;
  reviews_count: number;
  license_expires_at?: string | null;
  verified_tier?: string | null;
};
type BookingRow = {
  id: string;
  booking_date: string;
  booking_time: string;
  status: SupabaseDatabase["public"]["Enums"]["booking_status"];
  business_id: string;
  business_name?: string | null;
  user_id: string;
  customer_name?: string | null;
  customer_email?: string | null;
  total_price: number | null;
};
type Role = "admin" | "moderator" | "business_owner" | "business_staff" | "vip_user" | "user";
type AdminUser = {
  id: string;
  email: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  roles: Role[];
  email_confirmed_at?: string | null;
  phone_confirmed_at?: string | null;
  banned_until?: string | null;
  profile: {
    full_name: string | null;
    phone: string | null;
    vip_tier: string | null;
    trust_score?: number | null;
    city?: string | null;
    account_type?: string | null;
  } | null;
};
type Review = {
  id: string;
  business_id: string;
  user_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  status?: string | null;
  admin_response?: string | null;
  responded_at?: string | null;
  user?: { full_name?: string | null; email?: string | null };
};
type Promotion = {
  id: string;
  business_id: string | null;
  title: string;
  description: string | null;
  discount_percent: number;
  image_url: string | null;
  starts_at: string;
  ends_at: string;
  is_active: boolean;
  created_at: string;
};
type Coupon = {
  id: string;
  business_id: string;
  code: string;
  title: string | null;
  description: string | null;
  coupon_type: "percentage" | "fixed";
  value: number;
  max_uses: number;
  used_count: number;
  assigned_user_id: string | null;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};
type Ticket = {
  id: string;
  user_id: string;
  subject: string;
  message: string;
  status: string;
  priority: string;
  category: string;
  admin_response: string | null;
  created_at: string;
};
type VipCandidate = {
  user_id: string;
  full_name: string | null;
  completed_bookings: number;
  cancelled_bookings: number;
  trust_score: number;
};
type AuditEntry = {
  id: string;
  business_id: string;
  actor_id: string;
  action: string;
  new_status: string | null;
  reason: string | null;
  created_at: string;
};
type Banner = {
  id: string;
  title: string;
  subtitle: string | null;
  image_url: string | null;
  link: string | null;
  is_active: boolean;
  position: number;
  starts_at: string;
  ends_at: string;
};
type CategoryRow = {
  id: string;
  slug: string;
  name_sq: string;
  name_en: string;
  name_mk: string;
  icon: string | null;
  is_active: boolean;
  sort_order: number;
  image_url?: string | null;
};
type FullBiz = Biz & {
  description: string | null;
  address: string | null;
  phone: string | null;
  loyalty_enabled: boolean;
  loyalty_rate: number;
  instant_approval: boolean;
  cancellation_window_hours: number;
  is_on_holiday: boolean;
  trust_score: number;
  badges: string[];
};
type CustomerRow = {
  user_id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  bookings_total: number;
  bookings_completed: number;
  bookings_cancelled: number;
  revenue: number;
  last_booking: string | null;
  vip_tier: string;
};

type VerificationTier = "unverified" | "blue" | "gold";

type Section =
  | "dashboard"
  | "businesses"
  | "users"
  | "customers"
  | "bookings"
  | "reviews"
  | "moderation"
  | "promotions"
  | "coupons"
  | "support"
  | "analytics"
  | "settings"
  | "system"
  | "management"
  | "verification";

type PlatformSetting = { key: string; value: Record<string, unknown>; description: string | null };
type NotifTemplate = {
  id: string;
  slug: string;
  name: string;
  subject: string | null;
  body: string;
  channel: string;
  variables: unknown;
  is_active: boolean;
};

function AdminDashboard() {
  const { user, roles, loading: authLoading, session, signOut } = useAuth();
  const navigate = useNavigate();

  const isAdmin = roles.includes("admin");
  const isModerator = roles.includes("moderator");
  const allowed = isAdmin || isModerator;

  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isNestedAdminDetail = /\/admin\/(business|customer|staff)\/[^/]+/.test(pathname);

  const [activeSection, setActiveSection] = useState<Section>("dashboard");

  // Data states
  const [businesses, setBusinesses] = useState<Biz[]>([]);
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [promos, setPromos] = useState<Promotion[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [vipCands, setVipCands] = useState<VipCandidate[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingLicense, setSavingLicense] = useState<string | null>(null);
  const [licenseModal, setLicenseModal] = useState<{
    open: boolean;
    businessId?: string | null;
    expires?: string | null;
  }>({ open: false });
  const [settings, setSettings] = useState<PlatformSetting[]>([]);
  const [templates, setTemplates] = useState<NotifTemplate[]>([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<null | {
    businesses: Biz[];
    users: AdminUser[];
    services: Array<{ id: string; name: string; business_id: string; business_name: string }>;
    products: Array<{
      id: string;
      name: string;
      business_id: string;
      business_name: string;
      category?: string | null;
      description?: string | null;
    }>;
    suggestions: string[];
  }>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const loadCore = useCallback(async () => {
    if (!session?.access_token) return;
    const recoveryBusinesses = getLocalBusinesses();
    setLoading(true);
    try {
      const res = await fetch("/api/admin/dashboard", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "x-local-businesses": JSON.stringify(recoveryBusinesses),
          "x-force-recovery": recoveryBusinesses.length > 0 ? "1" : "0",
        },
      });
      if (!res.ok) {
        const text = await res.text();
        let message = text || "Failed to load admin dashboard data";
        try {
          const json = JSON.parse(text);
          if (json?.error) message = json.error;
          else if (json?.message) message = json.message;
        } catch {
          // ignore parse error
        }
        throw new Error(message);
      }
      const payload = await res.json();
      const localBusinesses = getLocalBusinesses();
      const mergedBusinesses = mergeAdminBusinessData(payload.businesses ?? [], localBusinesses).businesses;
      const localBookings = getLocalBookings();
      const mergedBookings = [...(payload.bookings ?? []), ...localBookings]
        .filter((booking, index, list) => list.findIndex((item) => item.id === booking.id) === index)
        .sort((a, b) => {
          const aTime = new Date(a.booking_date || a.created_at || 0).getTime();
          const bTime = new Date(b.booking_date || b.created_at || 0).getTime();
          return bTime - aTime;
        });
      const businessNameMap = new Map(mergedBusinesses.map((biz: Biz) => [String(biz.id), biz]));

      setBusinesses(mergedBusinesses);
      setBookings(
        mergedBookings.map((booking: any) => ({
          ...booking,
          business_name: booking.business_name ?? businessNameMap.get(String(booking.business_id))?.name ?? null,
        })),
      );
      setReviews(payload.reviews ?? []);
      setPromos(payload.promos ?? []);
      setCoupons(payload.coupons ?? []);
      setTickets(payload.tickets ?? []);
      setVipCands(payload.vipCands ?? []);
      setAuditLog(payload.auditLog ?? []);
      setBanners(payload.banners ?? []);
      setCategories(payload.categories ?? []);
      setSettings(payload.settings ?? []);
      setTemplates(payload.templates ?? []);

      const usedFallback = Boolean((payload as any).usedSampleFallback);
      const failedSources = ((payload as any).failedDataSources as string[]) || [];
      const recoveredBusinessCount = Number((payload as any).recoveredBusinessCount ?? 0);
      const finalBusinessCount = Array.isArray(payload.businesses) ? payload.businesses.length : 0;

      console.info("[admin.dashboard] render snapshot", {
        recoveredBusinessCount,
        finalBusinessCount,
        failedSources,
        usedFallback,
      });

      if (recoveredBusinessCount > 0) {
        window.setTimeout(() => void loadCore(), 150);
      }

      if (Array.isArray(payload.errors) && payload.errors.length > 0 && !usedFallback) {
        const criticalFailures = failedSources.filter((s) =>
          ["businesses", "bookings"].includes(s),
        );
        if (criticalFailures.length > 0) {
          toast.error(`Gabim në ngarkimin e të dhënave kritike: ${criticalFailures.join(", ")}`);
        }
      }

    } catch (error) {
      console.error(error);
      toast.error("Nuk u ngarkua paneli i Super Admin: " + (error as Error).message);
    } finally {
      setLoading(false);
    }
  }, [session?.access_token]);

  const loadUsers = useCallback(async () => {
    const { data: profs, error } = await fetchProfilesForAdmin(
      (select) =>
        supabase
          .from("profiles")
          .select(select)
          .order("created_at", { ascending: false })
          .limit(2000) as any,
    );
    if (error) {
      toast.error("Nuk u ngarkuan përdoruesit: " + error.message);
      return;
    }
    const { data: roleRows } = await supabase.from("user_roles").select("user_id, role");
    const roleMap = new Map<string, Role[]>();
    (roleRows ?? []).forEach((r) => {
      const list = roleMap.get(r.user_id) ?? [];
      list.push(r.role as Role);
      roleMap.set(r.user_id, list);
    });
    const fallbackFullName = (value: any) => {
      const raw = value?.profile?.full_name ?? value?.full_name ?? value?.email ?? value?.id;
      if (typeof raw === "string" && raw.trim()) return raw.trim();
      if (typeof value?.email === "string" && value.email.includes("@")) {
        return value.email.split("@")[0].replace(/[._-]+/g, " ");
      }
      return value?.id ? String(value.id).slice(0, 8) : "Pa emër";
    };

    const fromProfiles: AdminUser[] = (profs ?? []).map(
      (p: any) =>
        ({
          id: p.id,
          email: p.email ?? null,
          created_at: p.created_at ?? "",
          last_sign_in_at: null,
          email_confirmed_at: p.email_confirmed_at ?? null,
          banned_until: p.banned_until ?? null,
          roles: roleMap.get(p.id) ?? (["user"] as Role[]),
          profile: {
            full_name: p.full_name ?? fallbackFullName(p),
            phone: p.phone ?? null,
            vip_tier: p.vip_tier ?? null,
            trust_score: p.trust_score ?? null,
            city: p.city ?? null,
            account_type: p.account_type ?? null,
          },
        }) as AdminUser,
    );
    setUsers(fromProfiles);

    if (!session?.access_token) return;
    try {
      const res = await fetch("/api/admin/users", {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!res.ok) return;
      const json = (await res.json()) as { users: AdminUser[]; source?: string };
      const byId = new Map(fromProfiles.map((u) => [u.id, u]));
      for (const u of json.users) {
        const cur = byId.get(u.id);
        const fallbackName =
          (u as any)?.profile?.full_name ??
          (cur as any)?.profile?.full_name ??
          (u.email ? u.email.split("@")[0].replace(/[._-]+/g, " ") : null) ??
          String(u.id).slice(0, 8);
        const mergedProfile = {
          full_name: (u.profile as any)?.full_name ?? (cur?.profile as any)?.full_name ?? fallbackName,
          phone: (u.profile as any)?.phone ?? (cur?.profile as any)?.phone ?? null,
          vip_tier: (u.profile as any)?.vip_tier ?? (cur?.profile as any)?.vip_tier ?? null,
          trust_score:
            (u.profile as any)?.trust_score ?? (cur?.profile as any)?.trust_score ?? null,
          city: (u.profile as any)?.city ?? (cur?.profile as any)?.city ?? null,
          account_type:
            (u.profile as any)?.account_type ?? (cur?.profile as any)?.account_type ?? null,
        } as AdminUser["profile"];
        byId.set(u.id, {
          ...cur,
          ...u,
          email: u.email ?? cur?.email ?? null,
          profile: mergedProfile,
          roles: u.roles?.length ? u.roles : (cur?.roles ?? (["user"] as Role[])),
        });
      }
      setUsers(Array.from(byId.values()).sort((a, b) => (b.created_at > a.created_at ? 1 : -1)));
      if (json.source === "profiles") {
        console.info("User list loaded from profile data source.");
      }
    } catch (e) {
      console.error(e);
    }
  }, [session]);

  const runSearch = useCallback(async () => {
    const q = searchQuery.trim();
    if (!q || !session?.access_token) {
      setSearchResults(null);
      setSearchError(null);
      setSearchLoading(false);
      return;
    }
    setSearchLoading(true);
    setSearchError(null);
    try {
      const res = await fetch(`/api/admin/search?q=${encodeURIComponent(q)}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!res.ok) {
        throw new Error(await res.text());
      }
      setSearchResults(await res.json());
    } catch (error) {
      setSearchError((error as Error).message);
      setSearchResults(null);
    } finally {
      setSearchLoading(false);
    }
  }, [searchQuery, session?.access_token]);

  useEffect(() => {
    const handle = setTimeout(() => {
      void runSearch();
    }, 400);
    return () => clearTimeout(handle);
  }, [searchQuery, runSearch]);

  const refreshData = useCallback(async () => {
    await loadCore();
    if (allowed) await loadUsers();
  }, [loadCore, loadUsers, allowed]);

  const handleSetLicense = async (businessId: string, expiresAt: string | null) => {
    if (!businessId) return;
    setSavingLicense(businessId);
    try {
      if (!session?.access_token) {
        throw new Error("Sesioni i skaduar. Rifresko faqen dhe provo përsëri.");
      }
      const res = await fetch("/api/admin/licenses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ businessId, expiresAt }),
      });
      if (!res.ok) {
        const message = await res.text();
        throw new Error(message || "Dështoi përditësimi i licencës");
      }
      setBusinesses((prev) =>
        prev.map((b) =>
          b.id === businessId ? ({ ...b, license_expires_at: expiresAt } as any) : b,
        ),
      );
      toast.success(expiresAt ? "Licenca u ruajt" : "Licenca u hoq");
      setLicenseModal({ open: false });
    } catch (e) {
      toast.error("Gabim gjatë përditësimit të licencës: " + (e as Error).message);
    } finally {
      setSavingLicense(null);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate({ to: "/auth" });
      return;
    }
    if (!allowed) return;
    void refreshData();
  }, [authLoading, user, allowed, refreshData, navigate]);

  useEffect(() => {
    if (authLoading || !allowed || !user) return;

    const stopBookings = watchTable({
      channelName: "admin-bookings-live",
      filter: { event: "*", schema: "public", table: "bookings" },
      onPayload: () => { void refreshData(); },
      onPoll: () => { void refreshData(); },
      pollMs: 0,
    });

    const stopBusinesses = watchTable({
      channelName: "admin-businesses-live",
      filter: { event: "*", schema: "public", table: "businesses" },
      onPayload: () => { void refreshData(); },
      onPoll: () => { void refreshData(); },
      pollMs: 0,
    });

    return () => {
      stopBookings();
      stopBusinesses();
    };
  }, [authLoading, allowed, user, refreshData]);

  const sections = [
    { id: "dashboard" as Section, label: "Dashboard", icon: LayoutDashboard },
    { id: "management" as Section, label: "Qendra e plotë", icon: Cog },
    { id: "businesses" as Section, label: "Bizneset", icon: Building2 },
    { id: "verification" as Section, label: "Verifikimi", icon: ShieldCheck },
    { id: "users" as Section, label: "Përdoruesit", icon: UsersIcon },
    { id: "customers" as Section, label: "Klientët", icon: UserCheck },
    { id: "bookings" as Section, label: "Rezervimet", icon: Calendar },
    { id: "reviews" as Section, label: "Reviews", icon: Star },
    { id: "promotions" as Section, label: "Promocione", icon: Megaphone },
    { id: "coupons" as Section, label: "Kuponët", icon: Tag },
    { id: "support" as Section, label: "Support", icon: LifeBuoy },
    { id: "analytics" as Section, label: "Analytika", icon: BarChart3 },
    { id: "settings" as Section, label: "Cilësime", icon: Settings },
    { id: "system" as Section, label: "Sistemi", icon: Database },
  ];

  // Quick stats for dashboard
  const stats = {
    totalBusinesses: businesses.length,
    pendingBusinesses: businesses.filter((b) => b.status === "pending").length,
    totalUsers: users.length,
    activeUsers: users.filter(
      (u) =>
        u.last_sign_in_at &&
        new Date(u.last_sign_in_at) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
    ).length,
    totalBookings: bookings.length,
    pendingBookings: bookings.filter((b) => b.status === "pending").length,
    totalRevenue: bookings
      .filter((b) => b.status === "completed")
      .reduce((sum, b) => sum + (b.total_price || 0), 0),
    openTickets: tickets.filter((t) => t.status === "open").length,
  };

  const navGroups: PlatformNavGroup[] = useMemo(
    () => [
      {
        title: "Qendra",
        items: [
          { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
          { id: "management", label: "Qendra e plotë", icon: Cog },
        ],
      },
      {
        title: "Platforma",
        items: [
          { id: "businesses", label: "Bizneset", icon: Building2, badge: stats.pendingBusinesses },
          { id: "verification", label: "Verifikimi", icon: ShieldCheck },
          { id: "moderation", label: "Moderim", icon: ShieldAlert },
          { id: "users", label: "Përdoruesit", icon: UsersIcon },
          { id: "customers", label: "Klientët", icon: UserCheck },
          { id: "bookings", label: "Rezervimet", icon: Calendar, badge: stats.pendingBookings },
          { id: "reviews", label: "Reviews", icon: Star },
          { id: "promotions", label: "Promocione", icon: Megaphone },
        ],
      },
      {
        title: "Operacione",
        items: [
          { id: "support", label: "Support", icon: LifeBuoy, badge: stats.openTickets },
          { id: "analytics", label: "Analytika", icon: BarChart3 },
        ],
      },
      {
        title: "Sistemi",
        items: [
          { id: "settings", label: "Cilësime", icon: Settings },
          { id: "system", label: "Sistemi", icon: Database },
        ],
      },
    ],
    [stats.pendingBusinesses, stats.pendingBookings, stats.openTickets],
  );

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-4" />
          <p className="text-slate-400">Duke ngarkuar...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  if (!allowed) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-gray-200 p-8 text-center">
          <ShieldAlert className="w-12 h-12 text-amber-500 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-gray-900 mb-2">Nuk keni akses Super Admin</h1>
          <p className="text-sm text-gray-600 mb-6">
            Llogaria <b>{user.email}</b> nuk ka rol{" "}
            <code className="text-xs bg-gray-100 px-1 rounded">admin</code> ose{" "}
            <code className="text-xs bg-gray-100 px-1 rounded">moderator</code>.
          </p>
          <div className="text-left text-sm bg-blue-50 border border-blue-100 rounded-xl p-4 mb-6 space-y-2">
            <p className="font-semibold text-blue-900">Përdorues demo (pas seed):</p>
            <p>
              <b>admin@upio.test</b> · AdminDemo123!
            </p>
            <p>
              <b>owner@upio.test</b> · OwnerDemo123!
            </p>
            <p>
              <b>customer@upio.test</b> · CustomerDemo123!
            </p>
            <p className="text-xs text-blue-700 pt-2">
              Në terminal: <code className="bg-white px-1 rounded">bun run seed</code>
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <Link
              to="/auth"
              className="h-11 rounded-xl bg-blue-600 text-white font-semibold flex items-center justify-center"
            >
              Hyr si admin demo
            </Link>
            <Link
              to="/"
              className="h-11 rounded-xl bg-gray-100 text-gray-800 font-semibold flex items-center justify-center"
            >
              Kthehu në kreu
            </Link>
          </div>
        </div>
      </div>
    );
  }

  /* Faqet e detajuara (/admin/business/:id, customer, staff) renderohen përmes Outlet */
  if (isNestedAdminDetail) {
    return <Outlet />;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-4" />
          <p className="text-slate-400">Duke ngarkuar panelin e admin...</p>
        </div>
      </div>
    );
  }

  const activeLabel = sections.find((s) => s.id === activeSection)?.label ?? "Admin";

  const searchSlot = (
    <div className="relative flex-1 min-w-[200px] max-w-md">
      <div className="flex items-center border border-slate-700 rounded-xl bg-slate-800/80 px-3 py-2">
        <Search className="w-4 h-4 text-slate-400 shrink-0" />
        <input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Kërko biznese, përdorues…"
          className="ml-2 flex-1 min-w-0 bg-transparent outline-none text-sm text-white placeholder:text-slate-500"
        />
      </div>
      {searchQuery.trim().length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 max-h-[60vh] overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <p className="text-sm font-bold text-slate-900">
              Rezultatet për &quot;{searchQuery}&quot;
            </p>
            {searchLoading && <span className="text-xs text-slate-500">Duke kërkuar…</span>}
          </div>
          <div className="p-4 overflow-y-auto max-h-[50vh]">
            {searchError ? (
              <div className="text-sm text-red-600">{searchError}</div>
            ) : searchResults ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    Biznese
                  </p>
                  {searchResults.businesses.slice(0, 4).map((biz) => (
                    <Link
                      key={biz.id}
                      to="/admin/business/$id"
                      params={{ id: biz.id }}
                      onClick={() => setSearchQuery("")}
                      className="block p-3 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50 text-sm"
                    >
                      <div className="font-bold text-slate-900">{biz.name}</div>
                      <div className="text-xs text-slate-500">
                        {biz.category} · {biz.city}
                      </div>
                    </Link>
                  ))}
                </div>
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    Përdorues
                  </p>
                  {searchResults.users.slice(0, 4).map((u) => (
                    <Link
                      key={u.id}
                      to="/admin/customer/$id"
                      params={{ id: u.id }}
                      onClick={() => setSearchQuery("")}
                      className="block p-3 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50 text-sm"
                    >
                      <div className="font-bold text-slate-900">
                        {u.profile?.full_name || u.email || u.id}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500 text-center py-6">Shkruani për të kërkuar…</p>
            )}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <PlatformAdminLayout
      activeSection={activeSection}
      onSectionChange={(id) => setActiveSection(id as Section)}
      navGroups={navGroups}
      sectionLabel={activeLabel}
      sectionSubtitle="Menaxho platformën UPIO me akses të plotë super-admin"
      userEmail={user?.email}
      userRoleLabel={isAdmin ? "Super Administrator" : isModerator ? "Moderator" : "Staff"}
      rolesHint={roles.join(", ")}
      onSignOut={() => void signOut()}
      onRefresh={() => void refreshData()}
      searchSlot={searchSlot}
    >
      {activeSection === "dashboard" && (
        <DashboardSection
          stats={stats}
          businesses={businesses}
          bookings={bookings}
          tickets={tickets}
          onSectionSelect={setActiveSection}
        />
      )}
      {activeSection === "management" && (
        <ManagementSection
          businesses={businesses}
          users={users}
          bookings={bookings}
          reviews={reviews}
          onRefresh={refreshData}
          navigate={navigate}
        />
      )}
      {activeSection === "businesses" && (
        <BusinessesSection
          businesses={businesses}
          bookings={bookings}
          onRefresh={refreshData}
          navigate={navigate}
          setLicenseModal={setLicenseModal}
          savingLicense={savingLicense}
          handleSetLicense={handleSetLicense}
        />
      )}
      {activeSection === "users" && (
        <UsersSection
          users={users}
          businesses={businesses}
          isAdmin={isAdmin}
          onRefresh={refreshData}
          navigate={navigate}
        />
      )}
      {activeSection === "verification" && (
        <VerificationSection businesses={businesses} users={users} onRefresh={refreshData} />
      )}
      {/* License modal */}
      {licenseModal.open && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setLicenseModal({ open: false })}
        >
          <div
            className="w-full max-w-md bg-background border border-border rounded-[2rem] p-6 shadow-glow"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-lg font-black">Menaxho licencën</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Vendos një datë skadimi ose hiq licencën plotësisht.
                </p>
              </div>
              <button
                onClick={() => setLicenseModal({ open: false })}
                className="rounded-full p-2 hover:bg-secondary press-scale"
              >
                X
              </button>
            </div>
            <label className="block text-sm font-semibold text-slate-800 mb-2">
              Data e skadimit
            </label>
            <input
              type="date"
              className="w-full rounded-3xl border border-border bg-card px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              value={
                licenseModal.expires
                  ? new Date(licenseModal.expires).toISOString().slice(0, 10)
                  : ""
              }
              onChange={(e) =>
                setLicenseModal((s) => ({
                  ...s,
                  expires: e.target.value ? new Date(e.target.value).toISOString() : null,
                }))
              }
            />
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() =>
                  setLicenseModal((s) => ({
                    ...s,
                    expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                  }))
                }
                className="rounded-3xl border border-border bg-card px-4 py-3 text-sm font-semibold hover:bg-slate-100"
              >
                30 ditë
              </button>
              <button
                type="button"
                onClick={() =>
                  setLicenseModal((s) => ({
                    ...s,
                    expires: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
                  }))
                }
                className="rounded-3xl border border-border bg-card px-4 py-3 text-sm font-semibold hover:bg-slate-100"
              >
                90 ditë
              </button>
              <button
                type="button"
                onClick={() =>
                  setLicenseModal((s) => ({
                    ...s,
                    expires: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
                  }))
                }
                className="rounded-3xl border border-border bg-card px-4 py-3 text-sm font-semibold hover:bg-slate-100"
              >
                1 vit
              </button>
            </div>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() =>
                  handleSetLicense(licenseModal.businessId!, licenseModal.expires ?? null)
                }
                disabled={typeof savingLicense !== "undefined" && !!savingLicense}
                className="flex-1 rounded-3xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground hover:bg-primary/90"
              >
                {typeof savingLicense !== "undefined" && savingLicense
                  ? "Po ruhet..."
                  : licenseModal.expires
                    ? "Ruaj licencën"
                    : "Hiq licencën"}
              </button>
              <button
                type="button"
                onClick={() => setLicenseModal({ open: false })}
                className="flex-1 rounded-3xl border border-border bg-card px-4 py-3 text-sm font-semibold"
              >
                Anulo
              </button>
            </div>
          </div>
        </div>
      )}
      {activeSection === "customers" && (
        <CustomersSection users={users} bookings={bookings} navigate={navigate} isAdmin={isAdmin} />
      )}
      {activeSection === "bookings" && (
        <BookingsSection bookings={bookings} businesses={businesses} onRefresh={refreshData} />
      )}
      {activeSection === "reviews" && (
        <ReviewsSection reviews={reviews} businesses={businesses} onRefresh={refreshData} />
      )}
      {activeSection === "moderation" && <ModerationSection onRefresh={refreshData} />}
      {activeSection === "promotions" && (
        <PromotionsSection promos={promos} coupons={coupons} onRefresh={refreshData} />
      )}
      {activeSection === "coupons" && (
        <PromotionsSection promos={promos} coupons={coupons} onRefresh={refreshData} />
      )}
      {activeSection === "support" && <AdminSupportSection tickets={tickets} onRefresh={refreshData} />}
      {activeSection === "analytics" && (
        <AdminAnalyticsSection businesses={businesses} bookings={bookings} reviews={reviews} />
      )}
      {activeSection === "settings" && (
        <AdminSettingsSection settings={settings} templates={templates} onRefresh={refreshData} />
      )}
      {activeSection === "system" && (
        <SystemSection
          auditLog={auditLog}
          banners={banners}
          categories={categories}
          onRefresh={refreshData}
        />
      )}
    </PlatformAdminLayout>
  );
}

// Dashboard Section Component
function DashboardSection({
  stats,
  businesses,
  bookings,
  tickets,
  onSectionSelect,
}: {
  stats: any;
  businesses: Biz[];
  bookings: BookingRow[];
  tickets: Ticket[];
  onSectionSelect: (section: Section) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <AdminStatCard
          label="Bizneset"
          value={stats.totalBusinesses}
          icon={Building2}
          hint={`${stats.pendingBusinesses} në pritje`}
          tone="blue"
        />
        <AdminStatCard
          label="Përdorues aktivë"
          value={stats.activeUsers}
          icon={UsersIcon}
          hint={`nga ${stats.totalUsers} totale`}
          tone="green"
        />
        <AdminStatCard
          label="Rezervime"
          value={stats.totalBookings}
          icon={Calendar}
          hint={`${stats.pendingBookings} në pritje`}
          tone="purple"
        />
        <AdminStatCard
          label="Të ardhura"
          value={formatMKD(stats.totalRevenue, 0)}
          icon={DollarSign}
          hint="Përfunduar"
          tone="emerald"
        />
      </div>

      <AdminCard title="Veprime të shpejta">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => onSectionSelect("businesses")}
            className="flex flex-col items-center p-4 rounded-2xl border border-slate-200 bg-gradient-to-br from-blue-50 to-white hover:border-blue-400 transition"
          >
            <Plus className="w-6 h-6 text-blue-600 mb-2" />
            <span className="text-sm font-bold text-slate-900">Bizneset</span>
          </button>
          <button
            type="button"
            onClick={() => onSectionSelect("promotions")}
            className="flex flex-col items-center p-4 rounded-2xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 transition"
          >
            <Megaphone className="w-6 h-6 text-emerald-600 mb-2" />
            <span className="text-sm font-bold text-slate-900">Promocione</span>
          </button>
          <button
            type="button"
            onClick={() => onSectionSelect("support")}
            className="flex flex-col items-center p-4 rounded-2xl border border-slate-200 hover:border-violet-400 transition"
          >
            <Send className="w-6 h-6 text-violet-600 mb-2" />
            <span className="text-sm font-bold text-slate-900">Support</span>
          </button>
          <button
            type="button"
            onClick={() => onSectionSelect("analytics")}
            className="flex flex-col items-center p-4 rounded-2xl border border-slate-200 hover:border-amber-400 transition"
          >
            <TrendingUp className="w-6 h-6 text-amber-600 mb-2" />
            <span className="text-sm font-bold text-slate-900">Analytika</span>
          </button>
        </div>
      </AdminCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <AdminCard title="Bizneset e fundit">
          <div className="space-y-2">
            {businesses.slice(0, 5).map((biz) => (
              <div
                key={biz.id}
                className="flex items-center justify-between p-3 bg-slate-50 rounded-xl"
              >
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-3 h-3 rounded-full ${
                      biz.status === "approved"
                        ? "bg-green-500"
                        : biz.status === "pending"
                          ? "bg-yellow-500"
                          : biz.status === "suspended"
                            ? "bg-red-500"
                            : "bg-gray-500"
                    }`}
                  />
                  <div>
                    <p className="font-medium text-gray-900">{biz.name}</p>
                    <p className="text-sm text-gray-500">
                      {biz.category} • {biz.city}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2 py-1 text-xs rounded-full ${
                    biz.status === "approved"
                      ? "bg-green-100 text-green-800"
                      : biz.status === "pending"
                        ? "bg-yellow-100 text-yellow-800"
                        : biz.status === "suspended"
                          ? "bg-red-100 text-red-800"
                          : "bg-gray-100 text-gray-800"
                  }`}
                >
                  {biz.status}
                </span>
              </div>
            ))}
          </div>
        </AdminCard>

        <AdminCard title="Tickets support">
          <div className="space-y-2">
            {tickets.slice(0, 5).map((ticket) => (
              <div
                key={ticket.id}
                className="flex items-center justify-between p-3 bg-slate-50 rounded-xl"
              >
                <div>
                  <p className="font-medium text-gray-900">{ticket.subject}</p>
                  <p className="text-sm text-gray-500">
                    {ticket.category} • {new Date(ticket.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={`px-2 py-1 text-xs rounded-full ${
                    ticket.status === "open"
                      ? "bg-red-100 text-red-800"
                      : ticket.status === "in_progress"
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-green-100 text-green-800"
                  }`}
                >
                  {ticket.status}
                </span>
              </div>
            ))}
          </div>
        </AdminCard>
      </div>
    </div>
  );
}

// Businesses Section Component
function BusinessesSection({
  businesses,
  bookings,
  onRefresh,
  navigate,
  setLicenseModal,
  savingLicense,
  handleSetLicense,
}: {
  businesses: Biz[];
  bookings: BookingRow[];
  onRefresh: () => void;
  navigate: any;
  setLicenseModal: any;
  savingLicense: string | null;
  handleSetLicense: (businessId: string, expiresAt: string | null) => Promise<void>;
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | BizStatus>(
    DEFAULT_ADMIN_BUSINESS_STATUS_FILTER,
  );
  const [selectedBusinesses, setSelectedBusinesses] = useState<Set<string>>(new Set());
  const [savingStatus, setSavingStatus] = useState<string | null>(null);

  const businessStats = useMemo(() => {
    const stats = new Map<string, { bookings: number; revenue: number; upcoming: number }>();
    const today = new Date().toISOString().slice(0, 10);
    businesses.forEach((biz) => stats.set(biz.id, { bookings: 0, revenue: 0, upcoming: 0 }));
    bookings.forEach((booking) => {
      const row = stats.get(booking.business_id);
      if (!row) return;
      row.bookings += 1;
      if (booking.status === "completed") row.revenue += booking.total_price || 0;
      if (booking.booking_date >= today) row.upcoming += 1;
    });
    return stats;
  }, [businesses, bookings]);

  const filteredBusinesses = businesses.filter((biz) => {
    const matchesSearch =
      biz.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      biz.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      biz.city.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = matchesAdminBusinessStatusFilter(statusFilter, biz.status);
    return matchesSearch && matchesStatus;
  });

  const handleStatusUpdate = async (bizId: string, status: BizStatus) => {
    if (!confirm(`Vendos statusin ${status} për biznesin?`)) return;
    setSavingStatus(bizId);
    try {
      if (canUseDatabaseBusinessId(bizId)) {
        const { error } = await supabase.from("businesses").update({ status }).eq("id", bizId);
        if (error) throw error;
      } else {
        const next = getLocalBusinesses().map((item) =>
          item.id === bizId ? { ...item, status } : item,
        );
        saveLocalBusinesses(next);
      }
      toast.success("Statusi u përditësua");
      onRefresh();
    } catch (error) {
      toast.error("Dështoi përditësimi i statusit");
    } finally {
      setSavingStatus(null);
    }
  };

  const handleBulkAction = async (action: "approve" | "suspend" | "reject") => {
    if (selectedBusinesses.size === 0) {
      toast.error("Asnjë biznes i zgjedhur");
      return;
    }

    const confirmMessage =
      action === "approve" ? "Aprovo" : action === "suspend" ? "Suspendo" : "Refuzo";
    if (!confirm(`${confirmMessage} ${selectedBusinesses.size} bizneset?`)) return;

    try {
      const status =
        action === "approve" ? "approved" : action === "suspend" ? "suspended" : "rejected";
      const selectedIds = Array.from(selectedBusinesses);
      const dbIds = selectedIds.filter((id) => canUseDatabaseBusinessId(id));
      const localIds = selectedIds.filter((id) => !canUseDatabaseBusinessId(id));

      if (dbIds.length > 0) {
        const { error } = await supabase.from("businesses").update({ status }).in("id", dbIds);
        if (error) throw error;
      }
      if (localIds.length > 0) {
        const next = getLocalBusinesses().map((item) =>
          localIds.includes(item.id) ? { ...item, status } : item,
        );
        saveLocalBusinesses(next);
      }
      toast.success(`${selectedBusinesses.size} bizneset u ${confirmMessage.toLowerCase()}n`);
      setSelectedBusinesses(new Set());
      onRefresh();
    } catch (error) {
      toast.error("Dështoi veprimi");
    }
  };

  const toggleSelection = (id: string) => {
    setSelectedBusinesses((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      return newSet;
    });
  };

  const selectAll = () => {
    if (selectedBusinesses.size === filteredBusinesses.length) {
      setSelectedBusinesses(new Set());
    } else {
      setSelectedBusinesses(new Set(filteredBusinesses.map((b) => b.id)));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900">Bizneset në platformë</h3>
          <p className="text-sm text-slate-500 mt-0.5">
            Kliko <b>Menaxho</b> për qendrën e plotë të kontrollit — rezervime, klientë, mesazhe,
            shërbime.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {selectedBusinesses.size > 0 && (
            <div className="flex space-x-2">
              <button
                onClick={() => handleBulkAction("approve")}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm"
              >
                Aprovo ({selectedBusinesses.size})
              </button>
              <button
                onClick={() => handleBulkAction("suspend")}
                className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 text-sm"
              >
                Suspendo
              </button>
              <button
                onClick={() => handleBulkAction("reject")}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm"
              >
                Refuzo
              </button>
            </div>
          )}
          <button
            onClick={() => navigate({ to: "/dashboard" })}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Shto Biznes të Ri
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-gray-200">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 w-full">
              <input
                type="text"
                placeholder="Kërko biznes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full sm:w-auto px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as BizStatus | "all")}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Të gjitha statuset</option>
                <option value="pending">Në pritje</option>
                <option value="approved">Aprovuar</option>
                <option value="suspended">Suspenduar</option>
                <option value="rejected">Refuzuar</option>
              </select>
            </div>
            <div className="flex items-center space-x-4">
              <button onClick={selectAll} className="text-sm text-blue-600 hover:text-blue-800">
                {selectedBusinesses.size === filteredBusinesses.length
                  ? "Deselekto të gjitha"
                  : "Selekto të gjitha"}
              </button>
              <div className="text-sm text-gray-500">
                {filteredBusinesses.length} bizneset totale
              </div>
            </div>
          </div>
        </div>
        <div className="p-4 sm:p-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredBusinesses.length === 0 ? (
            <p className="col-span-full text-center text-sm text-gray-500 py-12">
              Asnjë biznes për këto filtra.
            </p>
          ) : (
            filteredBusinesses.map((biz) => {
              const stats = businessStats.get(biz.id);
              const pending = bookings.filter(
                (b) => b.business_id === biz.id && b.status === "pending",
              ).length;
              return (
                <article
                  key={biz.id}
                  className={`relative rounded-2xl border bg-white p-5 shadow-sm transition hover:shadow-md hover:border-blue-300/60 ${
                    selectedBusinesses.has(biz.id)
                      ? "border-blue-500 ring-2 ring-blue-100"
                      : "border-slate-200/80"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedBusinesses.has(biz.id)}
                    onChange={() => toggleSelection(biz.id)}
                    className="absolute top-4 right-4 rounded border-gray-300"
                  />
                  <div className="flex items-start gap-3 mb-4 pr-8">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shrink-0">
                      <Building2 className="w-6 h-6 text-white" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="font-bold text-gray-900 truncate">{biz.name}</h4>
                      <p className="text-xs text-gray-500 capitalize">
                        {biz.category} · {biz.city}
                      </p>
                      <span
                        className={`inline-flex mt-2 px-2 py-0.5 text-[10px] font-bold uppercase rounded-full ${
                          biz.status === "approved"
                            ? "bg-emerald-100 text-emerald-800"
                            : biz.status === "pending"
                              ? "bg-amber-100 text-amber-800"
                              : biz.status === "suspended"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {biz.status}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 mb-4 text-center">
                    <div className="rounded-lg bg-gray-50 py-2">
                      <p className="text-sm font-bold text-gray-900">
                        ⭐ {Number(biz.rating).toFixed(1)}
                      </p>
                      <p className="text-[10px] text-gray-500">vlerësim</p>
                    </div>
                    <div className="rounded-lg bg-gray-50 py-2">
                      <p className="text-sm font-bold text-gray-900">{stats?.bookings ?? 0}</p>
                      <p className="text-[10px] text-gray-500">rezervime</p>
                    </div>
                    <div className="rounded-lg bg-gray-50 py-2">
                      <p className="text-sm font-bold text-emerald-700">
                        {formatMKD(stats?.revenue ?? 0, 0)}
                      </p>
                      <p className="text-[10px] text-gray-500">të ardhura</p>
                    </div>
                  </div>
                  <Link
                    to="/admin/business/$id"
                    params={{ id: biz.id }}
                    className="w-full mb-2 h-11 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-md shadow-blue-600/25 flex items-center justify-center"
                  >
                    Menaxho biznesin →
                  </Link>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className={`inline-flex items-center px-2 py-1 text-xs font-bold rounded-full ${(biz as any).license_expires_at && new Date((biz as any).license_expires_at) > new Date() ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-700"}`}
                    >
                      {(biz as any).license_expires_at &&
                      new Date((biz as any).license_expires_at) > new Date()
                        ? `Licencë aktive deri më ${new Date((biz as any).license_expires_at).toLocaleDateString()}`
                        : "Nuk ka licencë aktive"}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setLicenseModal({
                          open: true,
                          businessId: biz.id,
                          expires: (biz as any).license_expires_at ?? null,
                        })
                      }
                      disabled={typeof savingLicense !== "undefined" && savingLicense === biz.id}
                      className="h-9 px-3 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold"
                    >
                      {typeof savingLicense !== "undefined" && savingLicense === biz.id
                        ? "Po ruhet..."
                        : (biz as any).license_expires_at &&
                            new Date((biz as any).license_expires_at) > new Date()
                          ? "Modifiko licencën"
                          : "Shto licencë"}
                    </button>
                  </div>
                  <div className="flex gap-1.5">
                    {biz.status !== "approved" && (
                      <button
                        type="button"
                        onClick={() => handleStatusUpdate(biz.id, "approved")}
                        disabled={savingStatus === biz.id}
                        className="flex-1 h-9 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold"
                      >
                        Aprovo
                      </button>
                    )}
                    {biz.status !== "suspended" && (
                      <button
                        type="button"
                        onClick={() => handleStatusUpdate(biz.id, "suspended")}
                        disabled={savingStatus === biz.id}
                        className="flex-1 h-9 rounded-lg bg-amber-50 text-amber-800 text-xs font-bold"
                      >
                        Suspendo
                      </button>
                    )}
                    {pending > 0 && (
                      <span className="h-9 px-2 rounded-lg bg-rose-100 text-rose-700 text-xs font-bold flex items-center">
                        {pending} në pritje
                      </span>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

function VerificationSection({
  businesses,
  users,
  onRefresh,
}: {
  businesses: Biz[];
  users: AdminUser[];
  onRefresh: () => void;
}) {
  const [businessFilter, setBusinessFilter] = useState<VerificationTier | "all">("all");
  const [verificationTick, setVerificationTick] = useState(0);
  const [businessSearch, setBusinessSearch] = useState("");
  const [userFilter, setUserFilter] = useState<VerificationTier | "all">("all");
  const [userSearch, setUserSearch] = useState("");
  const [savingVerification, setSavingVerification] = useState<string | null>(null);

  const businessTiers = (biz: Biz): VerificationTier => {
    const override = getLocalVerificationOverride("business", biz.id);
    const b = biz as Biz & { verified_tier?: string | null; badges?: string[]; verified?: boolean };
    if (override && typeof override === "object") {
      const tier = (override as { verified_tier?: string | null }).verified_tier;
      if (tier === "gold") return "gold";
      if (tier === "blue") return "blue";
      if (tier === "unverified") return "unverified";
    }
    if (b.verified_tier === "gold" || b.is_vip || b.badges?.includes("verified_gold")) return "gold";
    if (b.verified_tier === "blue" || b.badges?.includes("verified_blue") || b.verified) return "blue";
    return "unverified";
  };

  const userTiers = (user: AdminUser): VerificationTier => {
    const override = getLocalVerificationOverride("user", user.id);
    if (override && typeof override === "object") {
      const tier = (override as { vip_tier?: string | null; email_confirmed_at?: string | null }).vip_tier;
      if (tier === "gold") return "gold";
      if (tier === "silver" || tier === "blue") return "blue";
      if (tier === "none") return "unverified";
    }
    if (user.profile?.vip_tier === "gold") return "gold";
    if (
      user.profile?.vip_tier === "silver" ||
      user.profile?.vip_tier === "blue" ||
      user.email_confirmed_at
    )
      return "blue";
    return "unverified";
  };

  const updateVerification = async (
    target: "business" | "user",
    id: string,
    tier: VerificationTier,
  ) => {
    saveLocalVerificationOverride(target, id, tier);
    setVerificationTick((value) => value + 1);
    return { ok: true };
  };

  const businessesWithOverrides = useMemo(
    () => businesses.map((biz) => mergeLocalVerificationOverride("business", biz.id, biz)),
    [businesses, verificationTick],
  );
  const usersWithOverrides = useMemo(
    () => users.map((user) => mergeLocalVerificationOverride("user", user.id, user)),
    [users, verificationTick],
  );

  const filteredBusinesses = businessesWithOverrides.filter((biz) => {
    const tier = businessTiers(biz as Biz);
    if (businessFilter !== "all" && tier !== businessFilter) return false;
    const term = businessSearch.trim().toLowerCase();
    if (!term) return true;
    return [biz.name, biz.category, biz.city, biz.status]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(term));
  });

  const filteredUsers = usersWithOverrides.filter((user) => {
    const tier = userTiers(user as AdminUser);
    if (userFilter !== "all" && tier !== userFilter) return false;
    const term = userSearch.trim().toLowerCase();
    if (!term) return true;
    return [user.email, user.profile?.full_name, user.profile?.phone, user.profile?.city]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(term));
  });

  const handleBusinessTierUpdate = async (businessId: string, tier: VerificationTier) => {
    if (!confirm(`Përdor ${tier} për biznesin?`)) return;
    setSavingVerification(businessId);
    try {
      await updateVerification("business", businessId, tier);
      toast.success("Statusi i verifikimit të biznesit u përditësua");
      onRefresh();
    } catch (error) {
      toast.error("Dështoi ndryshimi i statusit të biznesit: " + (error as Error).message);
    } finally {
      setSavingVerification(null);
    }
  };

  const handleUserTierUpdate = async (userId: string, tier: VerificationTier) => {
    if (!confirm(`Përdor ${tier} për profilin?`)) return;
    setSavingVerification(userId);
    try {
      await updateVerification("user", userId, tier);
      toast.success("Statusi i verifikimit të profilit u përditësua");
      onRefresh();
    } catch (error) {
      toast.error("Dështoi ndryshimi i statusit të profilit: " + (error as Error).message);
    } finally {
      setSavingVerification(null);
    }
  };

  const tierLabel = (tier: VerificationTier) =>
    tier === "gold" ? "Gold Verified" : tier === "blue" ? "Blue Verified" : "Unverified";

  const tierStyle = (tier: VerificationTier) => {
    if (tier === "gold") return "bg-amber-100 text-amber-900";
    if (tier === "blue") return "bg-sky-100 text-sky-900";
    return "bg-slate-100 text-slate-700";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="text-xl font-semibold text-slate-900">Kontroll i Verifikimit</h3>
          <p className="text-sm text-slate-500">
            Menaxho tier-at e verifikimit për bizneset dhe profilët.
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
            <div>
              <h4 className="text-lg font-bold text-slate-900">Bizneset</h4>
              <p className="text-sm text-slate-500">Filtroni dhe kërkoni sipas tier-it të verifikimit</p>
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <input
                type="search"
                value={businessSearch}
                onChange={(e) => setBusinessSearch(e.target.value)}
                placeholder="Kërko biznes…"
                className="h-11 rounded-3xl border border-slate-300 bg-white px-4 text-sm outline-none focus:ring-2 focus:ring-sky-500"
              />
              <select
                value={businessFilter}
                onChange={(e) => setBusinessFilter(e.target.value as VerificationTier | "all")}
                className="max-w-[200px] rounded-3xl border border-slate-300 bg-white px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="all">Të gjitha bizneset</option>
                <option value="unverified">Unverified</option>
                <option value="blue">Blue Verified</option>
                <option value="gold">Gold Verified</option>
              </select>
            </div>
          </div>
          <div className="space-y-3">
            {filteredBusinesses.length === 0 ? (
              <p className="text-sm text-slate-500">Asnjë biznes për këtë filter.</p>
            ) : (
              filteredBusinesses.slice(0, 10).map((biz) => {
                const tier = businessTiers(biz);
                return (
                  <div
                    key={biz.id}
                    className="rounded-3xl border border-slate-200 p-4 hover:border-sky-300 transition"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-semibold text-slate-900">{biz.name}</p>
                        <p className="text-xs text-slate-500">
                          {biz.category} · {biz.city}
                        </p>
                      </div>
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${tierStyle(tier)}`}
                      >
                        {tierLabel(tier)}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(["unverified", "blue", "gold"] as VerificationTier[]).map((targetTier) => (
                        <button
                          key={targetTier}
                          type="button"
                          disabled={savingVerification === biz.id || tier === targetTier}
                          onClick={() => handleBusinessTierUpdate(biz.id, targetTier)}
                          className={`rounded-2xl border px-3 py-2 text-xs font-semibold transition ${
                            tier === targetTier
                              ? "bg-slate-900 text-white border-slate-900"
                              : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          {tierLabel(targetTier)}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
            <div>
              <h4 className="text-lg font-bold text-slate-900">Përdoruesit</h4>
              <p className="text-sm text-slate-500">Kontrolloni dhe kërkoni gjithashtu profilet.</p>
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Kërko përdorues…"
                className="h-11 rounded-3xl border border-slate-300 bg-white px-4 text-sm outline-none focus:ring-2 focus:ring-sky-500"
              />
              <select
                value={userFilter}
                onChange={(e) => setUserFilter(e.target.value as VerificationTier | "all")}
                className="max-w-[200px] rounded-3xl border border-slate-300 bg-white px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="all">Të gjithë përdoruesit</option>
                <option value="unverified">Unverified</option>
                <option value="blue">Blue Verified</option>
                <option value="gold">Gold Verified</option>
              </select>
            </div>
          </div>
          <div className="space-y-3">
            {filteredUsers.length === 0 ? (
              <p className="text-sm text-slate-500">Asnjë përdorues për këtë filter.</p>
            ) : (
              filteredUsers.slice(0, 10).map((user) => {
                const tier = userTiers(user);
                return (
                  <div
                    key={user.id}
                    className="rounded-3xl border border-slate-200 p-4 hover:border-sky-300 transition"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-semibold text-slate-900">
                          {user.profile?.full_name || user.email || user.id}
                        </p>
                        <p className="text-xs text-slate-500">{user.email || "Pa email"}</p>
                      </div>
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${tierStyle(tier)}`}
                      >
                        {tierLabel(tier)}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(["unverified", "blue", "gold"] as VerificationTier[]).map((targetTier) => (
                        <button
                          key={targetTier}
                          type="button"
                          disabled={savingVerification === user.id || tier === targetTier}
                          onClick={() => handleUserTierUpdate(user.id, targetTier)}
                          className={`rounded-2xl border px-3 py-2 text-xs font-semibold transition ${
                            tier === targetTier
                              ? "bg-slate-900 text-white border-slate-900"
                              : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          {tierLabel(targetTier)}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function UsersSection({
  users,
  businesses,
  isAdmin,
  onRefresh,
  navigate,
}: {
  users: AdminUser[];
  businesses: Biz[];
  isAdmin: boolean;
  onRefresh: () => void;
  navigate: any;
}) {
  const { session } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | Role | "suspended" | "unverified">("all");
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [processingUser, setProcessingUser] = useState<string | null>(null);
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);
  const [newUser, setNewUser] = useState({
    email: "",
    full_name: "",
    password: "",
    role: "user" as Role,
    business_id: "",
  });

  const handleCreateUser = async () => {
    if (!newUser.email || !newUser.password) {
      toast.error("Email dhe password janë të detyrueshëm");
      return;
    }
    if (newUser.password.length < 8) {
      toast.error("Password duhet të ketë të paktën 8 karaktere");
      return;
    }
    if (!session?.access_token) {
      toast.error("Sesioni i skaduar");
      return;
    }

    setCreatingUser(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "create_user",
          email: newUser.email,
          password: newUser.password,
          role: newUser.role,
          full_name: newUser.full_name,
          business_id: newUser.business_id || undefined,
        }),
      });
      if (!res.ok) {
        throw new Error(await res.text());
      }
      toast.success("Përdoruesi u krijua me sukses");
      setShowCreateUser(false);
      setNewUser({ email: "", full_name: "", password: "", role: "user", business_id: "" });
      onRefresh();
    } catch (error) {
      toast.error((error as Error).message || "Dështoi krijimi i përdoruesit");
    } finally {
      setCreatingUser(false);
    }
  };

  const filteredUsers = users.filter((user) => {
    const profile = user.profile;
    const fullName = profile?.full_name || "";
    const email = user.email || "";
    const phone = profile?.phone || "";

    const matchesSearch =
      fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      phone.toLowerCase().includes(searchTerm.toLowerCase());

    let matchesRole = true;
    if (roleFilter === "suspended") {
      matchesRole = !!user.banned_until;
    } else if (roleFilter === "unverified") {
      matchesRole = !user.email_confirmed_at;
    } else if (roleFilter !== "all") {
      matchesRole = user.roles.includes(roleFilter);
    }

    return matchesSearch && matchesRole;
  });

  const handleBulkAction = async (action: "ban" | "unban" | "verify") => {
    if (selectedUsers.size === 0) {
      toast.error("Asnjë përdorues i zgjedhur");
      return;
    }

    const confirmMessage = action === "ban" ? "Bano" : action === "unban" ? "Çbano" : "Verifiko";
    if (!confirm(`${confirmMessage} ${selectedUsers.size} përdoruesit?`)) return;

    try {
      setProcessingUser("bulk");
      if (action === "ban" || action === "unban") {
        for (const uid of selectedUsers) {
          const result = await patchAdminUser({
            userId: uid,
            action: action === "ban" ? "suspend" : "unsuspend",
          });
          if (!result.ok) throw new Error(result.message);
        }
      } else if (action === "verify") {
        const now = new Date().toISOString();
        const { error } = await supabase
          .from("profiles")
          .update({ email_confirmed_at: now })
          .in("id", Array.from(selectedUsers));
        if (error) throw error;
      }
      toast.success(`${selectedUsers.size} përdoruesit u ${confirmMessage.toLowerCase()}n`);
      setSelectedUsers(new Set());
      onRefresh();
    } catch (error) {
      toast.error("Dështoi veprimi");
    } finally {
      setProcessingUser(null);
    }
  };

  const handleToggleBan = async (userId: string, ban: boolean) => {
    if (!isAdmin) return toast.error("Vetëm super admin mund të pezullojë përdorues.");
    if (!confirm(`${ban ? "Pezullo" : "Riaktivizo"} përdoruesin?`)) return;
    setProcessingUser(userId);
    try {
      const result = await patchAdminUser({
        userId,
        action: ban ? "suspend" : "unsuspend",
      });
      if (!result.ok) throw new Error(result.message);
      toast.success(ban ? "Përdoruesi u pezullua" : "Përdoruesi u riaktivizua");
      onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Dështoi veprimi");
    } finally {
      setProcessingUser(null);
    }
  };

  const handleVerifyUser = async (userId: string) => {
    if (!confirm("Verifiko email-in e këtij përdoruesi?")) return;
    setProcessingUser(userId);
    try {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from("profiles")
        .update({ email_confirmed_at: now })
        .eq("id", userId);
      if (error) throw error;
      toast.success("Email i përdoruesit u verifikua");
      onRefresh();
    } catch (err) {
      toast.error("Dështoi verifikimi");
    } finally {
      setProcessingUser(null);
    }
  };

  const handleSetRole = async (userId: string) => {
    const rawRole = prompt(
      "Vendos rolen e re për përdoruesin (admin, moderator, business_owner, business_staff, vip_user, user):",
    );
    if (!rawRole) return;
    const newRole = rawRole as Role;
    if (
      !["admin", "moderator", "business_owner", "business_staff", "vip_user", "user"].includes(
        newRole,
      )
    ) {
      toast.error("Rol jo i vlefshëm");
      return;
    }
    setProcessingUser(userId);
    try {
      await supabase.from("user_roles").delete().eq("user_id", userId);
      const { error } = await supabase
        .from("user_roles")
        .insert([{ user_id: userId, role: newRole }]);
      if (error) throw error;
      toast.success("Roli u ndryshua");
      onRefresh();
    } catch (err) {
      toast.error("Dështoi ndryshimi i rolit");
    } finally {
      setProcessingUser(null);
    }
  };

  const handleToggleModerator = async (userId: string) => {
    setProcessingUser(userId);
    try {
      const existing = users.find((u) => u.id === userId);
      const isMod = existing?.roles.includes("moderator");
      if (isMod) {
        const { error } = await supabase
          .from("user_roles")
          .delete()
          .eq("user_id", userId)
          .eq("role", "moderator");
        if (error) throw error;
        toast.success("Moderator u hoq");
      } else {
        const { error } = await supabase
          .from("user_roles")
          .insert([{ user_id: userId, role: "moderator" }]);
        if (error) throw error;
        toast.success("Moderator u shtua");
      }
      onRefresh();
    } catch (err) {
      toast.error("Dështoi përditësimi i rolit të moderatorit");
    } finally {
      setProcessingUser(null);
    }
  };

  const toggleSelection = (id: string) => {
    setSelectedUsers((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      return newSet;
    });
  };

  const selectAll = () => {
    if (selectedUsers.size === filteredUsers.length) {
      setSelectedUsers(new Set());
    } else {
      setSelectedUsers(new Set(filteredUsers.map((u) => u.id)));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-xl font-semibold text-gray-900">Menaxhimi i Përdoruesve</h3>
        <div className="flex flex-wrap gap-3 justify-end">
          {selectedUsers.size > 0 && isAdmin && (
            <div className="flex space-x-2">
              <button
                onClick={() => handleBulkAction("ban")}
                disabled={processingUser === "bulk"}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm"
              >
                Bano ({selectedUsers.size})
              </button>
              <button
                onClick={() => handleBulkAction("unban")}
                disabled={processingUser === "bulk"}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm"
              >
                Çbano
              </button>
              <button
                onClick={() => handleBulkAction("verify")}
                disabled={processingUser === "bulk"}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
              >
                Verifiko
              </button>
            </div>
          )}
          <button
            onClick={() => setShowCreateUser((prev) => !prev)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Shto Përdorues
          </button>
        </div>
      </div>

      {showCreateUser && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
          <div className="grid gap-4 lg:grid-cols-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Emri</label>
              <input
                value={newUser.full_name}
                onChange={(e) => setNewUser((prev) => ({ ...prev, full_name: e.target.value }))}
                placeholder="Emri i plotë"
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Email</label>
              <input
                type="email"
                value={newUser.email}
                onChange={(e) => setNewUser((prev) => ({ ...prev, email: e.target.value }))}
                placeholder="email@domain.com"
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Password</label>
              <input
                type="password"
                value={newUser.password}
                onChange={(e) => setNewUser((prev) => ({ ...prev, password: e.target.value }))}
                placeholder="Min 8 karaktere"
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Role</label>
              <select
                value={newUser.role}
                onChange={(e) =>
                  setNewUser((prev) => ({
                    ...prev,
                    role: e.target.value as Role,
                    business_id: e.target.value === "business_staff" ? prev.business_id : "",
                  }))
                }
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="user">User</option>
                <option value="vip_user">VIP User</option>
                <option value="business_owner">Pronar Biznesi</option>
                <option value="business_staff">Staf Biznesi</option>
                <option value="moderator">Moderator</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
            {newUser.role === "business_staff" && (
              <div className="lg:col-span-4">
                <label className="block text-sm font-medium text-gray-700">Biznesi</label>
                <select
                  value={newUser.business_id}
                  onChange={(e) => setNewUser((prev) => ({ ...prev, business_id: e.target.value }))}
                  className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Selekto biznesin</option>
                  {businesses.map((biz) => (
                    <option key={biz.id} value={biz.id}>
                      {biz.name} - {biz.category} ({biz.city})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button
              onClick={() => setShowCreateUser(false)}
              className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              Anulo
            </button>
            <button
              onClick={handleCreateUser}
              disabled={creatingUser}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {creatingUser ? "Po krijohet..." : "Krijo Përdorues"}
            </button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                type="text"
                placeholder="Kërko përdorues..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full sm:w-[280px] px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <select
                value={roleFilter}
                onChange={(e) =>
                  setRoleFilter(e.target.value as "all" | Role | "suspended" | "unverified")
                }
                className="w-full sm:w-[220px] px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Të gjitha rolet</option>
                <option value="admin">Administrator</option>
                <option value="moderator">Moderator</option>
                <option value="business_owner">Pronar Biznesi</option>
                <option value="business_staff">Staf Biznesi</option>
                <option value="vip_user">VIP User</option>
                <option value="user">User</option>
                <option value="suspended">Të suspenduar</option>
                <option value="unverified">Të paverifikuar</option>
              </select>
            </div>
            <div className="flex items-center space-x-4">
              <button onClick={selectAll} className="text-sm text-blue-600 hover:text-blue-800">
                {selectedUsers.size === filteredUsers.length
                  ? "Deselekto të gjitha"
                  : "Selekto të gjitha"}
              </button>
              <div className="text-sm text-gray-500">{filteredUsers.length} përdoruesit totale</div>
            </div>
          </div>
        </div>
        <div className="overflow-x-auto max-h-[62vh] overflow-y-auto">
          <table className="w-full min-w-[720px]">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={
                      selectedUsers.size === filteredUsers.length && filteredUsers.length > 0
                    }
                    onChange={selectAll}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Përdoruesi
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Rolet
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Statusi
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Veprime
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Veprime
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={selectedUsers.has(user.id)}
                      onChange={() => toggleSelection(user.id)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10">
                        <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                          <User className="w-5 h-5 text-gray-600" />
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">
                          {user.profile?.full_name || user.email || String(user.id).slice(0, 8) || "Pa emër"}
                        </div>
                        <div className="text-sm text-gray-500">{user.email}</div>
                        <div className="text-sm text-gray-500">{user.profile?.phone}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-wrap gap-1">
                      {user.roles.map((role) => (
                        <span
                          key={role}
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            role === "admin"
                              ? "bg-red-100 text-red-800"
                              : role === "moderator"
                                ? "bg-orange-100 text-orange-800"
                                : role === "business_owner"
                                  ? "bg-blue-100 text-blue-800"
                                  : role === "vip_user"
                                    ? "bg-purple-100 text-purple-800"
                                    : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {role.replace("_", " ")}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="space-y-1">
                      {user.banned_until && (
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                          I suspenduar
                        </span>
                      )}
                      {!user.email_confirmed_at && (
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">
                          I paverifikuar
                        </span>
                      )}
                      {user.email_confirmed_at && !user.banned_until && (
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                          Aktiv
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-3">
                    <button
                      onClick={() => navigate({ to: `/admin/customer/${user.id}` })}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      Detaje
                    </button>
                    <button
                      onClick={() => handleToggleBan(user.id, !user.banned_until)}
                      disabled={processingUser === user.id}
                      className="text-orange-600 hover:text-orange-900"
                    >
                      {user.banned_until ? "Riaktivizo" : "Pezullo"}
                    </button>
                    <button
                      onClick={() => handleVerifyUser(user.id)}
                      disabled={processingUser === user.id}
                      className="text-teal-600 hover:text-teal-900"
                    >
                      Verifiko
                    </button>
                    <button
                      onClick={() => handleSetRole(user.id)}
                      disabled={processingUser === user.id}
                      className="text-purple-600 hover:text-purple-900"
                    >
                      Ndrysho Role
                    </button>
                    <button
                      onClick={() => handleToggleModerator(user.id)}
                      disabled={processingUser === user.id}
                      className="text-amber-600 hover:text-amber-900"
                    >
                      {user.roles.includes("moderator") ? "Hiq Moderator" : "Bëj Moderator"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function CustomersSection({
  users,
  bookings,
  navigate,
  isAdmin,
}: {
  users: AdminUser[];
  bookings: BookingRow[];
  navigate: ReturnType<typeof useNavigate>;
  isAdmin: boolean;
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"bookings" | "revenue" | "name">("bookings");

  const rows = useMemo(() => {
    const map = new Map<
      string,
      {
        user_id: string;
        name: string;
        email: string | null;
        phone: string | null;
        vip: string;
        bookings: number;
        completed: number;
        cancelled: number;
        revenue: number;
        last_booking: string | null;
      }
    >();

    for (const u of users) {
      map.set(u.id, {
        user_id: u.id,
        name: u.profile?.full_name || u.email || String(u.id).slice(0, 8) || "Pa emër",
        email: u.email,
        phone: u.profile?.phone ?? null,
        vip: u.profile?.vip_tier ?? "none",
        bookings: 0,
        completed: 0,
        cancelled: 0,
        revenue: 0,
        last_booking: null,
      });
    }

    for (const b of bookings) {
      const cur = map.get(b.user_id) ?? {
        user_id: b.user_id,
        name: "Klient",
        email: null,
        phone: null,
        vip: "none",
        bookings: 0,
        completed: 0,
        cancelled: 0,
        revenue: 0,
        last_booking: null,
      };
      cur.bookings += 1;
      if (b.status === "completed") {
        cur.completed += 1;
        cur.revenue += Number(b.total_price) || 0;
      }
      if (b.status === "cancelled") cur.cancelled += 1;
      if (!cur.last_booking || b.booking_date > cur.last_booking) cur.last_booking = b.booking_date;
      map.set(b.user_id, cur);
    }

    let list = Array.from(map.values());
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter((r) =>
        [r.name, r.email, r.phone, r.user_id].filter(Boolean).join(" ").toLowerCase().includes(q),
      );
    }
    if (sortBy === "bookings") list.sort((a, b) => b.bookings - a.bookings);
    else if (sortBy === "revenue") list.sort((a, b) => b.revenue - a.revenue);
    else list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [users, bookings, searchTerm, sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-xl font-semibold text-gray-900">Menaxhimi i Klientëve</h3>
          <p className="text-sm text-gray-500">
            {rows.length} klientë · kliko për profil të plotë, rezervime, review, mesazhe
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Kërko emër, email, telefon..."
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm min-w-[200px] flex-1"
          />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
          >
            <option value="bookings">Më shumë rezervime</option>
            <option value="revenue">Më shumë të ardhura</option>
            <option value="name">Emri A-Z</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-2xl font-bold text-gray-900">{rows.length}</p>
          <p className="text-xs text-gray-500">Klientë total</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-2xl font-bold text-blue-600">
            {rows.filter((r) => r.bookings > 0).length}
          </p>
          <p className="text-xs text-gray-500">Me rezervime</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-2xl font-bold text-emerald-600">
            {formatMKD(
              rows.reduce((s, r) => s + r.revenue, 0),
              0,
            )}
          </p>
          <p className="text-xs text-gray-500">Të ardhura (përfunduar)</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-2xl font-bold text-amber-600">
            {rows.filter((r) => r.vip !== "none").length}
          </p>
          <p className="text-xs text-gray-500">VIP</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-[720px] w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Klienti
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Kontakt
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Rezervime
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Të ardhura
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Vizita e fundit
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Veprime
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-gray-500">
                    Asnjë klient. Rifresko ose kontrollo që përdoruesit u ngarkuan nga API.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.user_id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-gray-900">{r.name}</p>
                      {r.vip !== "none" && (
                        <span className="text-[10px] font-bold uppercase text-amber-600">
                          VIP {r.vip}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      <p className="truncate max-w-[180px]">{r.email || "—"}</p>
                      <p>{r.phone || "—"}</p>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span className="font-semibold">{r.bookings}</span>
                      <span className="text-gray-400 text-xs ml-1">
                        ({r.completed} ok · {r.cancelled} anul.)
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm font-medium">{formatMKD(r.revenue, 0)}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{r.last_booking || "—"}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() =>
                          navigate({ to: "/admin/customer/$id", params: { id: r.user_id } })
                        }
                        className="text-sm font-semibold text-blue-600 hover:text-blue-800"
                      >
                        Hap profilin →
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!isAdmin && (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          Si moderator mund të shikosh klientët; veprime të rrezikshme (fshirje përdoruesi) kërkojnë
          super admin.
        </p>
      )}
    </div>
  );
}

function BookingsSection({
  bookings,
  businesses,
  onRefresh,
}: {
  bookings: BookingRow[];
  businesses: Biz[];
  onRefresh: () => void;
}) {
  const navigate = useNavigate();
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<"list" | "calendar">("calendar");
  const [editing, setEditing] = useState<
    Record<
      string,
      { status: SupabaseDatabase["public"]["Enums"]["booking_status"]; total_price: string }
    >
  >({});
  const [savingBooking, setSavingBooking] = useState<string | null>(null);

  const selectedBusiness = businesses.find((b) => b.id === selectedBusinessId);
  const businessBookings = selectedBusinessId
    ? bookings.filter((b) => b.business_id === selectedBusinessId)
    : [];

  const startEdit = (booking: BookingRow) => {
    setEditing((prev) => ({
      ...prev,
      [booking.id]: {
        status: booking.status,
        total_price: booking.total_price !== null ? String(booking.total_price) : "",
      },
    }));
  };

  const saveBooking = async (bookingId: string) => {
    const edit = editing[bookingId];
    if (!edit) return;
    if (!confirm("Ruaj ndryshimet për këtë rezervim?")) return;
    setSavingBooking(bookingId);
    try {
      const { error } = await supabase
        .from("bookings")
        .update({
          status: edit.status,
          total_price: edit.total_price ? Number(edit.total_price) : null,
        })
        .eq("id", bookingId);
      if (error) throw error;
      toast.success("Rezervimi u përditësua");
      onRefresh();
      setEditing((prev) => {
        const next = { ...prev };
        delete next[bookingId];
        return next;
      });
    } catch (err) {
      toast.error("Dështoi përditësimi i rezervimit");
    } finally {
      setSavingBooking(null);
    }
  };

  const getBookingsForDate = (date: Date) => {
    const dateStr = date.toISOString().slice(0, 10);
    return businessBookings.filter((booking) => booking.booking_date === dateStr);
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days = [];

    for (let d = new Date(firstDay); d <= lastDay; d.setDate(d.getDate() + 1)) {
      days.push(new Date(d));
    }
    return days;
  };

  const navigateMonth = (direction: "prev" | "next") => {
    setCurrentDate((prev) => {
      const newDate = new Date(prev);
      if (direction === "prev") {
        newDate.setMonth(newDate.getMonth() - 1);
      } else {
        newDate.setMonth(newDate.getMonth() + 1);
      }
      return newDate;
    });
  };

  if (!selectedBusinessId) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-xl font-semibold text-gray-900">Menaxhimi i Rezervimeve</h3>
            <p className="text-sm text-gray-500">Selekto një biznes për të parë rezervimet</p>
          </div>
        </div>

        <div className="max-w-md">
          <label className="block text-sm font-medium text-gray-700 mb-2">Kërko biznesin</label>
          <BusinessSearchSelect
            businesses={businesses.map((b) => ({
              id: b.id,
              name: b.name,
              city: b.city,
              category: b.category,
              status: b.status,
              rating: b.rating,
            }))}
            value={selectedBusinessId}
            onChange={setSelectedBusinessId}
            placeholder="Shkruaj emrin e biznesit..."
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {businesses.map((business) => {
            const businessBookingsCount = bookings.filter(
              (b) => b.business_id === business.id,
            ).length;
            const pendingBookings = bookings.filter(
              (b) => b.business_id === business.id && b.status === "pending",
            ).length;
            const todayBookings = bookings.filter(
              (b) =>
                b.business_id === business.id &&
                b.booking_date === new Date().toISOString().slice(0, 10),
            ).length;

            return (
              <button
                key={business.id}
                onClick={() => setSelectedBusinessId(business.id)}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 hover:border-blue-300 hover:shadow-md transition-all text-left"
              >
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-gray-900 truncate">{business.name}</h4>
                  <span
                    className={`px-2 py-1 text-xs rounded-full whitespace-nowrap ml-2 ${
                      business.status === "approved"
                        ? "bg-green-100 text-green-800"
                        : business.status === "pending"
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {business.status === "approved"
                      ? "Aprovuar"
                      : business.status === "pending"
                        ? "Në pritje"
                        : business.status}
                  </span>
                </div>
                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex justify-between">
                    <span>Rezervime:</span>
                    <span className="font-medium">{businessBookingsCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Në pritje:</span>
                    <span className="font-medium text-orange-600">{pendingBookings}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Sot:</span>
                    <span className="font-medium text-blue-600">{todayBookings}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSelectedBusinessId(null)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            title="Kthehu te zgjedhja e biznesit"
          >
            <ChevronLeft className="w-5 h-5 text-gray-600" />
          </button>
          <div>
            <h3 className="text-xl font-semibold text-gray-900">
              Rezervimet - {selectedBusiness?.name}
            </h3>
            <p className="text-sm text-gray-500">Menaxho rezervimet për këtë biznes</p>
          </div>
        </div>
        <div className="flex gap-3">
          <div className="flex rounded-lg border border-gray-300">
            <button
              onClick={() => setViewMode("calendar")}
              className={`px-4 py-2 text-sm font-medium rounded-l-lg ${
                viewMode === "calendar"
                  ? "bg-blue-600 text-white"
                  : "text-gray-700 hover:bg-gray-50"
              }`}
            >
              Kalendar
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`px-4 py-2 text-sm font-medium rounded-r-lg ${
                viewMode === "list" ? "bg-blue-600 text-white" : "text-gray-700 hover:bg-gray-50"
              }`}
            >
              Listë
            </button>
          </div>
          <button
            onClick={() => setSelectedBusinessId(null)}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
          >
            Kthehu
          </button>
        </div>
      </div>

      {viewMode === "calendar" ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h4 className="text-lg font-semibold text-gray-900">
                {currentDate.toLocaleDateString("sq-AL", { month: "long", year: "numeric" })}
              </h4>
              <div className="flex gap-2">
                <button
                  onClick={() => navigateMonth("prev")}
                  className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setCurrentDate(new Date())}
                  className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Sot
                </button>
                <button
                  onClick={() => navigateMonth("next")}
                  className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-px bg-gray-200">
            {["E Hënë", "E Martë", "E Mërkurë", "E Enjte", "E Premte", "E Shtunë", "E Diel"].map(
              (day) => (
                <div
                  key={day}
                  className="bg-gray-50 p-3 text-center text-sm font-medium text-gray-500"
                >
                  {day}
                </div>
              ),
            )}

            {getDaysInMonth(currentDate).map((date, index) => {
              const dayBookings = getBookingsForDate(date);
              const isToday = date.toDateString() === new Date().toDateString();
              const isCurrentMonth = date.getMonth() === currentDate.getMonth();

              return (
                <div
                  key={index}
                  className={`bg-white min-h-[120px] p-2 ${
                    !isCurrentMonth ? "bg-gray-50 text-gray-400" : ""
                  } ${isToday ? "bg-blue-50" : ""}`}
                >
                  <div
                    className={`text-sm font-medium mb-2 ${isToday ? "text-blue-600" : "text-gray-900"}`}
                  >
                    {date.getDate()}
                  </div>
                  <div className="space-y-1">
                    {dayBookings.slice(0, 3).map((booking) => (
                      <div
                        key={booking.id}
                        className={`text-xs p-1 rounded cursor-pointer ${
                          booking.status === "approved"
                            ? "bg-green-100 text-green-800"
                            : booking.status === "pending"
                              ? "bg-yellow-100 text-yellow-800"
                              : booking.status === "completed"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-gray-100 text-gray-800"
                        }`}
                        onClick={() => startEdit(booking)}
                      >
                        {booking.booking_time} - {booking.customer_name ?? booking.user_id.slice(0, 8)}...
                      </div>
                    ))}
                    {dayBookings.length > 3 && (
                      <div className="text-xs text-gray-500">
                        +{dayBookings.length - 3} më shumë
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Data/Ora
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Klienti
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Statusi
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Çmimi
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Veprime
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {businessBookings.map((booking) => {
                  const edit = editing[booking.id];
                  return (
                    <tr key={booking.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {booking.booking_date} • {booking.booking_time}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <div className="font-medium text-gray-900">
                          {booking.customer_name ?? booking.user_id}
                        </div>
                        {booking.business_name && (
                          <div className="text-xs text-gray-500">{booking.business_name}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {edit ? (
                          <select
                            value={edit.status}
                            onChange={(e) =>
                              setEditing((prev) => ({
                                ...prev,
                                [booking.id]: {
                                  ...prev[booking.id],
                                  status: e.target
                                    .value as SupabaseDatabase["public"]["Enums"]["booking_status"],
                                },
                              }))
                            }
                            className="px-3 py-2 border border-gray-300 rounded-lg"
                          >
                            <option value="pending">pending</option>
                            <option value="approved">approved</option>
                            <option value="completed">completed</option>
                            <option value="cancelled">cancelled</option>
                            <option value="no_show">no_show</option>
                          </select>
                        ) : (
                          <span
                            className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              booking.status === "approved"
                                ? "bg-green-100 text-green-800"
                                : booking.status === "completed"
                                  ? "bg-blue-100 text-blue-800"
                                  : booking.status === "pending"
                                    ? "bg-yellow-100 text-yellow-800"
                                    : booking.status === "cancelled"
                                      ? "bg-red-100 text-red-800"
                                      : "bg-gray-100 text-gray-800"
                            }`}
                          >
                            {booking.status}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {edit ? (
                          <input
                            type="text"
                            value={edit.total_price}
                            onChange={(e) =>
                              setEditing((prev) => ({
                                ...prev,
                                [booking.id]: { ...prev[booking.id], total_price: e.target.value },
                              }))
                            }
                            className="w-24 px-2 py-1 border border-gray-300 rounded-lg"
                          />
                        ) : booking.total_price !== null ? (
                          formatMKD(booking.total_price, 0)
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium flex flex-wrap gap-2">
                        {edit ? (
                          <>
                            <button
                              onClick={() => saveBooking(booking.id)}
                              disabled={savingBooking === booking.id}
                              className="px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                            >
                              Ruaj
                            </button>
                            <button
                              onClick={() =>
                                setEditing((prev) => {
                                  const next = { ...prev };
                                  delete next[booking.id];
                                  return next;
                                })
                              }
                              className="px-3 py-1 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                            >
                              Anulo
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => startEdit(booking)}
                              className="px-3 py-1 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100"
                            >
                              Edito
                            </button>
                            <button
                              onClick={() => navigate({ to: `/admin/customer/${booking.user_id}` })}
                              className="px-3 py-1 bg-green-50 text-green-700 rounded-lg hover:bg-green-100"
                            >
                              Klienti
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {Object.keys(editing).length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex">
            <AlertTriangle className="w-5 h-5 text-yellow-400" />
            <div className="ml-3">
              <p className="text-sm text-yellow-700">
                Keni ndryshime të paruajtura. Klikoni "Ruaj" për të aplikuar ndryshimet ose "Anulo"
                për të hedhur poshtë.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ReviewsSection({
  reviews,
  businesses,
  onRefresh,
}: {
  reviews: Review[];
  businesses: Biz[];
  onRefresh: () => void;
}) {
  const { session } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [ratingFilter, setRatingFilter] = useState<"all" | "5" | "4" | "3" | "2" | "1">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "approved" | "pending" | "rejected">(
    "all",
  );
  const [moderatingReview, setModeratingReview] = useState<string | null>(null);
  const [respondingTo, setRespondingTo] = useState<string | null>(null);
  const [responseText, setResponseText] = useState("");

  const filteredReviews = reviews.filter((review) => {
    const businessName = businesses.find((biz) => biz.id === review.business_id)?.name ?? "";
    const searchMatch = [businessName, review.user_id, review.comment]
      .join(" ")
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const ratingMatch = ratingFilter === "all" || String(review.rating) === ratingFilter;
    const statusMatch = statusFilter === "all" || (review as any).status === statusFilter;
    return searchMatch && ratingMatch && statusMatch;
  });

  const reviewStats = {
    total: filteredReviews.length,
    averageRating:
      filteredReviews.length > 0
        ? (
            filteredReviews.reduce((sum, review) => sum + review.rating, 0) / filteredReviews.length
          ).toFixed(1)
        : "0.0",
    businessesCount: new Set(filteredReviews.map((review) => review.business_id)).size,
    ratingDistribution: {
      5: filteredReviews.filter((r) => r.rating === 5).length,
      4: filteredReviews.filter((r) => r.rating === 4).length,
      3: filteredReviews.filter((r) => r.rating === 3).length,
      2: filteredReviews.filter((r) => r.rating === 2).length,
      1: filteredReviews.filter((r) => r.rating === 1).length,
    },
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!confirm("A jeni i sigurt që dëshironi të fshini këtë review?")) return;
    setModeratingReview(reviewId);
    try {
      const { error } = await supabase.from("reviews").delete().eq("id", reviewId);
      if (error) throw error;
      toast.success("Review u fshi me sukses");
      onRefresh();
    } catch (error) {
      toast.error("Dështoi fshirja e review");
    } finally {
      setModeratingReview(null);
    }
  };

  const handleModerateReview = async (reviewId: string, status: "approved" | "rejected") => {
    setModeratingReview(reviewId);
    try {
      if (!session?.access_token) throw new Error("No session");
      const res = await fetch("/api/moderation", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          action: status === "approved" ? "approve" : "reject",
          review_id: reviewId,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      toast.success(`Review u ${status === "approved" ? "aprovua" : "refuzua"}`);
      onRefresh();
    } catch (error) {
      toast.error("Dështoi moderimi i review");
    } finally {
      setModeratingReview(null);
    }
  };

  const handleRespondToReview = async (reviewId: string) => {
    if (!responseText.trim()) {
      toast.error("Shkruani një përgjigje");
      return;
    }
    setModeratingReview(reviewId);
    try {
      // In a real app, you'd have a review_responses table
      // For now, we'll just update the review with a response field
      const { error } = await supabase
        .from("reviews")
        .update({ admin_response: responseText, responded_at: new Date().toISOString() })
        .eq("id", reviewId);
      if (error) throw error;
      toast.success("Përgjigja u dërgua");
      setRespondingTo(null);
      setResponseText("");
      onRefresh();
    } catch (error) {
      toast.error("Dështoi dërgimi i përgjigjes");
    } finally {
      setModeratingReview(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="text-xl font-semibold text-gray-900">Menaxhimi i Reviews</h3>
          <p className="text-sm text-gray-500">
            Monitoro dhe menaxho komentet e klientëve për bizneset.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Kërko review..."
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <select
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value as any)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">Të gjitha rating-et</option>
            <option value="5">⭐⭐⭐⭐⭐ 5 Yje</option>
            <option value="4">⭐⭐⭐⭐ 4 Yje</option>
            <option value="3">⭐⭐⭐ 3 Yje</option>
            <option value="2">⭐⭐ 2 Yje</option>
            <option value="1">⭐ 1 Yll</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">Të gjitha statuset</option>
            <option value="approved">Aprovuar</option>
            <option value="pending">Në pritje</option>
            <option value="rejected">Refuzuar</option>
          </select>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-2xl bg-white p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-gray-500">Total Reviews</div>
              <div className="mt-2 text-3xl font-bold text-gray-900">{reviewStats.total}</div>
            </div>
            <MessageSquare className="w-8 h-8 text-blue-600" />
          </div>
        </div>
        <div className="rounded-2xl bg-white p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-gray-500">Mesatarja</div>
              <div className="mt-2 text-3xl font-bold text-gray-900">
                {reviewStats.averageRating}
              </div>
            </div>
            <Star className="w-8 h-8 text-yellow-500" />
          </div>
        </div>
        <div className="rounded-2xl bg-white p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-gray-500">Bizneset</div>
              <div className="mt-2 text-3xl font-bold text-gray-900">
                {reviewStats.businessesCount}
              </div>
            </div>
            <Building2 className="w-8 h-8 text-green-600" />
          </div>
        </div>
        <div className="rounded-2xl bg-white p-6 border border-gray-200 shadow-sm">
          <div className="text-sm text-gray-500 mb-3">Shpërndarja e Rating</div>
          <div className="space-y-1">
            {[5, 4, 3, 2, 1].map((rating) => (
              <div key={rating} className="flex items-center text-xs">
                <span className="w-3">{rating}</span>
                <div className="flex-1 mx-2 bg-gray-200 rounded-full h-1.5">
                  <div
                    className="bg-yellow-400 h-1.5 rounded-full"
                    style={{
                      width: `${reviewStats.total > 0 ? (reviewStats.ratingDistribution[rating as keyof typeof reviewStats.ratingDistribution] / reviewStats.total) * 100 : 0}%`,
                    }}
                  ></div>
                </div>
                <span className="w-6 text-right">
                  {
                    reviewStats.ratingDistribution[
                      rating as keyof typeof reviewStats.ratingDistribution
                    ]
                  }
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Reviews List */}
      <div className="space-y-4">
        {filteredReviews.map((review) => {
          const business = businesses.find((biz) => biz.id === review.business_id);
          const reviewStatus = (review as any).status || "pending";
          const hasResponse = (review as any).admin_response;

          return (
            <div
              key={review.id}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                      <UserCheck className="w-6 h-6 text-gray-600" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <h4 className="font-semibold text-gray-900">
                        {business?.name || "Biznes i panjohur"}
                      </h4>
                      <span
                        className={`px-2 py-1 text-xs rounded-full ${
                          reviewStatus === "approved"
                            ? "bg-green-100 text-green-800"
                            : reviewStatus === "rejected"
                              ? "bg-red-100 text-red-800"
                              : "bg-yellow-100 text-yellow-800"
                        }`}
                      >
                        {reviewStatus === "approved"
                          ? "Aprovuar"
                          : reviewStatus === "rejected"
                            ? "Refuzuar"
                            : "Në pritje"}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2 mb-2">
                      <div className="flex items-center">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${i < review.rating ? "text-yellow-400 fill-current" : "text-gray-300"}`}
                          />
                        ))}
                      </div>
                      <span className="text-sm text-gray-500">
                        • {new Date(review.created_at).toLocaleDateString("sq-AL")}
                      </span>
                    </div>
                    <p className="text-gray-700 mb-3">{review.comment || "Pa koment"}</p>
                    <div className="text-sm text-gray-500">
                      Nga:{" "}
                      <span className="font-semibold text-gray-900">
                        {getReviewAuthorDisplay(
                          "admin",
                          review.user
                            ? {
                                id: review.user_id,
                                full_name: review.user.full_name,
                                email: review.user.email,
                              }
                            : null,
                        )}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex space-x-2">
                  {reviewStatus === "pending" && (
                    <>
                      <button
                        onClick={() => handleModerateReview(review.id, "approved")}
                        disabled={moderatingReview === review.id}
                        className="px-3 py-1 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 text-sm"
                      >
                        Aprovo
                      </button>
                      <button
                        onClick={() => handleModerateReview(review.id, "rejected")}
                        disabled={moderatingReview === review.id}
                        className="px-3 py-1 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 text-sm"
                      >
                        Refuzo
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => setRespondingTo(respondingTo === review.id ? null : review.id)}
                    className="px-3 py-1 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 text-sm"
                  >
                    {hasResponse ? "Shiko Përgjigje" : "Përgjigju"}
                  </button>
                  <button
                    onClick={() => handleDeleteReview(review.id)}
                    disabled={moderatingReview === review.id}
                    className="px-3 py-1 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 text-sm"
                  >
                    Fshi
                  </button>
                </div>
              </div>

              {respondingTo === review.id && (
                <div className="border-t border-gray-200 pt-4 mt-4">
                  {hasResponse ? (
                    <div className="bg-blue-50 rounded-lg p-4">
                      <div className="flex items-center space-x-2 mb-2">
                        <ShieldCheck className="w-4 h-4 text-blue-600" />
                        <span className="text-sm font-medium text-blue-900">Përgjigja e Admin</span>
                        <span className="text-xs text-blue-600">
                          •{" "}
                          {(review as any).responded_at
                            ? new Date((review as any).responded_at).toLocaleDateString("sq-AL")
                            : ""}
                        </span>
                      </div>
                      <p className="text-blue-800">{(review as any).admin_response}</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <textarea
                        value={responseText}
                        onChange={(e) => setResponseText(e.target.value)}
                        placeholder="Shkruani përgjigjen tuaj për këtë review..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        rows={3}
                      />
                      <div className="flex justify-end space-x-2">
                        <button
                          onClick={() => setRespondingTo(null)}
                          className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                        >
                          Anulo
                        </button>
                        <button
                          onClick={() => handleRespondToReview(review.id)}
                          disabled={moderatingReview === review.id || !responseText.trim()}
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                        >
                          Dërgo Përgjigje
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filteredReviews.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-12 text-center">
          <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Nuk u gjetën reviews</h3>
          <p className="text-gray-500">Provoni të ndryshoni filtrat për të gjetur reviews.</p>
        </div>
      )}
    </div>
  );
}

function ModerationSection({ onRefresh }: { onRefresh: () => void }) {
  const [items, setItems] = useState<
    Array<{
      id: string;
      comment: string | null;
      user_id: string;
      created_at: string;
      business_id?: string | null;
      is_hidden?: boolean;
    }>
  >([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from("reviews")
        .select("id,comment,user_id,created_at,business_id,is_hidden")
        .order("created_at", { ascending: false })
        .limit(100);
      setItems((data ?? []) as any);
    } catch (e) {
      // ignore
    }
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const hide = async (id: string, hideIt: boolean) => {
    const { error } = await supabase.from("reviews").update({ is_hidden: hideIt }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(hideIt ? "Review u fsheh" : "Review u shfaq");
    void load();
    onRefresh();
  };

  const remove = async (id: string) => {
    if (!confirm("A jeni të sigurt që dëshironi të fshini këtë review?")) return;
    const { error } = await supabase.from("reviews").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Review u fshi");
    void load();
    onRefresh();
  };

  return (
    <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-semibold text-slate-900">Moderimi</h3>
        <div className="flex gap-2">
          <button onClick={() => void load()} className="px-3 py-1 rounded-lg bg-card text-sm">
            Rifresko
          </button>
        </div>
      </div>
      <p className="mt-2 text-sm text-slate-500">
        Shih dhe menaxho recensionet e fundit. Fshi ose fsheh për shkelje të rregullave.
      </p>

      <div className="mt-4 space-y-3">
        {loading ? (
          <div className="space-y-2">
            <div className="h-12 bg-muted/60 rounded-lg animate-pulse" />
            <div className="h-12 bg-muted/60 rounded-lg animate-pulse" />
          </div>
        ) : items.length === 0 ? (
          <div className="text-sm text-muted-foreground">Nuk ka recensione për të moderuar.</div>
        ) : (
          items.map((r) => (
            <div
              key={r.id}
              className="border border-slate-100 rounded-lg p-3 flex items-start justify-between gap-4"
            >
              <div>
                <p className="text-sm text-foreground mb-1">{r.comment ?? "(pa tekst)"}</p>
                <p className="text-xs text-muted-foreground">
                  Nga: {r.user_id} · {new Date(r.created_at).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => void hide(r.id, !(r.is_hidden ?? false))}
                  className="px-3 py-1 rounded-lg bg-yellow-50 text-yellow-800 text-sm"
                >
                  {r.is_hidden ? "Shfaq" : "Fsheh"}
                </button>
                <button
                  onClick={() => void remove(r.id)}
                  className="px-3 py-1 rounded-lg bg-rose-50 text-rose-800 text-sm"
                >
                  Fshi
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function PromotionsSection({
  promos,
  coupons,
  onRefresh,
}: {
  promos: Promotion[];
  coupons: Coupon[];
  onRefresh: () => void;
}) {
  const { user, session } = useAuth();
  const [showCreatePromo, setShowCreatePromo] = useState(false);
  const [showCreateCoupon, setShowCreateCoupon] = useState(false);
  const [showMediaManager, setShowMediaManager] = useState(false);
  const [savingPromo, setSavingPromo] = useState<string | null>(null);
  const [savingCoupon, setSavingCoupon] = useState<string | null>(null);
  const [scanBusinessId, setScanBusinessId] = useState("");
  const [scanCode, setScanCode] = useState("");
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [newPromo, setNewPromo] = useState({
    title: "",
    description: "",
    discount_percent: 0,
    business_id: "",
    starts_at: "",
    ends_at: "",
    is_active: true,
    image_url: "",
  });
  const [editPromo, setEditPromo] = useState<Promotion | null>(null);
  const [mediaForEditPromo, setMediaForEditPromo] = useState(false);
  const [newCoupon, setNewCoupon] = useState({
    business_id: "",
    title: "",
    description: "",
    coupon_type: "percentage" as "percentage" | "fixed",
    value: 10,
    max_uses: 1,
    code: "",
    assigned_user_id: "",
    starts_at: "",
    ends_at: "",
    is_active: true,
  });

  const handleCreateCoupon = async () => {
    if (!user?.id || !session?.access_token) {
      toast.error("Duhet të jeni të kyçur për të krijuar kuponë");
      return;
    }
    if (!newCoupon.business_id) {
      toast.error("Plotësoni biznesin për kuponin");
      return;
    }
    if (!newCoupon.value || !newCoupon.coupon_type) {
      toast.error("Plotësoni llojin dhe vlerën e kuponit");
      return;
    }
    setSavingCoupon("new");
    try {
      const response = await fetch("/api/coupons", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          action: "create",
          business_id: newCoupon.business_id || null,
          title: newCoupon.title || null,
          description: newCoupon.description || null,
          coupon_type: newCoupon.coupon_type,
          value: newCoupon.value,
          max_uses: newCoupon.max_uses,
          code: newCoupon.code || undefined,
          assigned_user_id: newCoupon.assigned_user_id || null,
          starts_at: newCoupon.starts_at || null,
          ends_at: newCoupon.ends_at || null,
          barcode_data: newCoupon.code || null,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error || payload?.message || response.statusText);
      toast.success("Kuponi u krijua");
      setShowCreateCoupon(false);
      setNewCoupon({
        business_id: "",
        title: "",
        description: "",
        coupon_type: "percentage",
        value: 10,
        max_uses: 1,
        code: "",
        assigned_user_id: "",
        starts_at: "",
        ends_at: "",
        is_active: true,
      });
      onRefresh();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSavingCoupon(null);
    }
  };

  const handleUpdatePromo = async () => {
    if (!editPromo) return;
    setSavingPromo(editPromo.id);
    try {
      const { error } = await supabase
        .from("promotions")
        .update({
          title: editPromo.title,
          description: editPromo.description,
          discount_percent: editPromo.discount_percent,
          business_id: editPromo.business_id || null,
          starts_at: editPromo.starts_at,
          ends_at: editPromo.ends_at,
          is_active: editPromo.is_active,
          image_url: editPromo.image_url ?? null,
        })
        .eq("id", editPromo.id);
      if (error) throw error;
      toast.success("Promovimi u përditësua");
      setEditPromo(null);
      onRefresh();
    } catch (e) {
      toast.error("Dështoi përditësimi i promovimit");
    } finally {
      setSavingPromo(null);
      setMediaForEditPromo(false);
    }
  };

  const handleRedeemCoupon = async () => {
    if (!user?.id || !session?.access_token) {
      toast.error("Duhet të jeni të kyçur për të verifikuar kuponin");
      return;
    }
    if (!scanCode) {
      toast.error("Vendos kodin e kuponit për skanim");
      return;
    }
    setScanResult(null);
    try {
      const response = await fetch("/api/coupons", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          action: "redeem",
          coupon_code: scanCode,
          business_id: scanBusinessId || null,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setScanResult(
          `Kuponi nuk është i vlefshëm: ${payload?.message || payload?.error || response.statusText}`,
        );
        return;
      }
      const c = payload?.coupon;
      setScanResult(
        c
          ? `Kuponi u aplikua: ${c.title ?? c.code} — Vlera: ${c.value} — Skadon: ${c.ends_at ?? "pa skadim"}`
          : "Kuponi u aplikua me sukses",
      );
      setScanCode("");
      onRefresh();
    } catch (error) {
      setScanResult((error as Error).message);
    }
  };

  const handleRedeemSpecific = async (couponCode: string, businessId?: string | null) => {
    if (!user?.id || !session?.access_token) {
      toast.error("Duhet të jeni të kyçur për të verifikuar kuponin");
      return;
    }
    try {
      const response = await fetch("/api/coupons", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          action: "redeem",
          coupon_code: couponCode,
          business_id: businessId || null,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        toast.error(
          `Kuponi nuk është i vlefshëm: ${payload?.message || payload?.error || response.statusText}`,
        );
        return;
      }
      const c = payload?.coupon;
      toast.success(c ? `Kuponi u aplikua: ${c.title ?? c.code}` : "Kuponi u aplikua");
      onRefresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Dështoi");
    }
  };

  const handleTogglePromo = async (promo: Promotion) => {
    setSavingPromo(promo.id);
    try {
      const { error } = await supabase
        .from("promotions")
        .update({ is_active: !promo.is_active })
        .eq("id", promo.id);
      if (error) throw error;
      toast.success("Statusi i promovimit u përditësua");
      onRefresh();
    } catch (error) {
      toast.error("Dështoi përditësimi i promovimit");
    } finally {
      setSavingPromo(null);
    }
  };

  const handleCreatePromo = async () => {
    if (!user?.id) {
      toast.error("Duhet të jeni të kyçur për të krijuar promovime");
      return;
    }
    if (!newPromo.title || !newPromo.starts_at || !newPromo.ends_at) {
      toast.error("Plotësoni titullin dhe datat e promovimit");
      return;
    }
    setSavingPromo("new");
    try {
      const { error } = await supabase.from("promotions").insert([
        {
          title: newPromo.title,
          description: newPromo.description,
          discount_percent: newPromo.discount_percent,
          business_id: newPromo.business_id || null,
          created_by: user.id,
          starts_at: newPromo.starts_at,
          ends_at: newPromo.ends_at,
          is_active: newPromo.is_active,
          image_url: newPromo.image_url || null,
        },
      ]);
      if (error) throw error;
      toast.success("Promovimi u krijua");
      setShowCreatePromo(false);
      setNewPromo({
        title: "",
        description: "",
        discount_percent: 0,
        business_id: "",
        starts_at: "",
        ends_at: "",
        is_active: true,
        image_url: "",
      });
      onRefresh();
    } catch (error) {
      toast.error("Dështoi krijimi i promovimit");
    } finally {
      setSavingPromo(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="text-xl font-semibold text-gray-900">Menaxhimi i Promocioneve</h3>
          <p className="text-sm text-gray-500">
            Krijo, aktivizo ose fik promocionet për vendorët dhe ofertat globale.
          </p>
        </div>
        <button
          onClick={() => setShowCreatePromo((prev) => !prev)}
          className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
        >
          {showCreatePromo ? "Mbyll formën" : "Shto Promovim"}
        </button>
      </div>
      {showCreatePromo && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700">Titulli</label>
              <input
                value={newPromo.title}
                onChange={(e) => setNewPromo((prev) => ({ ...prev, title: e.target.value }))}
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700">Imazhi i promovimit</label>
              <div className="mt-2 flex items-center gap-3">
                {newPromo.image_url ? (
                  <img
                    src={newPromo.image_url}
                    alt="promo"
                    className="w-40 h-24 object-cover rounded-md border"
                  />
                ) : (
                  <div className="w-40 h-24 bg-gray-50 rounded-md border flex items-center justify-center text-gray-400">
                    Asnjë
                  </div>
                )}
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => setShowMediaManager(true)}
                    className="px-3 py-2 bg-slate-600 text-white rounded-lg"
                  >
                    Zgjidh nga Media Manager
                  </button>
                  <input
                    value={newPromo.image_url}
                    onChange={(e) =>
                      setNewPromo((prev) => ({ ...prev, image_url: e.target.value }))
                    }
                    placeholder="URL i imazhit"
                    className="mt-2 w-72 px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Përshkrimi</label>
              <input
                value={newPromo.description}
                onChange={(e) => setNewPromo((prev) => ({ ...prev, description: e.target.value }))}
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Zbritja (%)</label>
              <input
                type="number"
                value={newPromo.discount_percent}
                onChange={(e) =>
                  setNewPromo((prev) => ({ ...prev, discount_percent: Number(e.target.value) }))
                }
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Biznes (opsionale)</label>
              <input
                value={newPromo.business_id}
                onChange={(e) => setNewPromo((prev) => ({ ...prev, business_id: e.target.value }))}
                placeholder="ID e biznesit"
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Fillon më</label>
              <input
                type="datetime-local"
                value={newPromo.starts_at}
                onChange={(e) => setNewPromo((prev) => ({ ...prev, starts_at: e.target.value }))}
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Përfundon më</label>
              <input
                type="datetime-local"
                value={newPromo.ends_at}
                onChange={(e) => setNewPromo((prev) => ({ ...prev, ends_at: e.target.value }))}
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-3">
            <button
              onClick={handleCreatePromo}
              disabled={savingPromo === "new"}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {savingPromo === "new" ? "Duke ruajtur..." : "Krijo Promovim"}
            </button>
          </div>
        </div>
      )}

      {/* Promotions preview grid */}
      {promos.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {promos.slice(0, 8).map((p) => (
            <div key={p.id} className="bg-white rounded-xl p-3 border border-gray-100 shadow-sm">
              {p.image_url ? (
                <img
                  src={p.image_url}
                  alt={p.title}
                  className="w-full h-28 object-cover rounded-md mb-2"
                />
              ) : (
                <div className="w-full h-28 bg-muted rounded-md mb-2" />
              )}
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-gray-900">{p.title}</div>
                  <div className="text-xs text-gray-500">{p.discount_percent}%</div>
                </div>
                <div>
                  <button
                    onClick={() => setEditPromo(p)}
                    className="px-2 py-1 text-xs bg-secondary text-secondary-foreground rounded"
                  >
                    Edit
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="text-xl font-semibold text-gray-900">Kuponët</h3>
          <p className="text-sm text-gray-500">
            Shto dhe menaxho kuponë të krijuar nga bizneset ose super admini.
          </p>
        </div>
        <button
          onClick={() => setShowCreateCoupon((prev) => !prev)}
          className="px-4 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
        >
          {showCreateCoupon ? "Mbyll formën" : "Shto Kupon"}
        </button>
      </div>
      {showCreateCoupon && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700">Biznes ID</label>
              <input
                value={newCoupon.business_id}
                onChange={(e) => setNewCoupon((prev) => ({ ...prev, business_id: e.target.value }))}
                placeholder="ID e biznesit"
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Titulli i kuponit</label>
              <input
                value={newCoupon.title}
                onChange={(e) => setNewCoupon((prev) => ({ ...prev, title: e.target.value }))}
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Përshkrimi</label>
              <input
                value={newCoupon.description}
                onChange={(e) => setNewCoupon((prev) => ({ ...prev, description: e.target.value }))}
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Kodi i kuponit</label>
              <input
                value={newCoupon.code}
                onChange={(e) => setNewCoupon((prev) => ({ ...prev, code: e.target.value }))}
                placeholder="SHKON2026"
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Lloji</label>
              <select
                value={newCoupon.coupon_type}
                onChange={(e) =>
                  setNewCoupon((prev) => ({
                    ...prev,
                    coupon_type: e.target.value as "percentage" | "fixed",
                  }))
                }
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              >
                <option value="percentage">Përqindje</option>
                <option value="fixed">Shuma fikse</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Vlera</label>
              <input
                type="number"
                value={newCoupon.value}
                onChange={(e) =>
                  setNewCoupon((prev) => ({ ...prev, value: Number(e.target.value) }))
                }
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Përdorime maksimale</label>
              <input
                type="number"
                value={newCoupon.max_uses}
                onChange={(e) =>
                  setNewCoupon((prev) => ({ ...prev, max_uses: Number(e.target.value) }))
                }
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Fillon më</label>
              <input
                type="datetime-local"
                value={newCoupon.starts_at}
                onChange={(e) => setNewCoupon((prev) => ({ ...prev, starts_at: e.target.value }))}
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Përfundon më</label>
              <input
                type="datetime-local"
                value={newCoupon.ends_at}
                onChange={(e) => setNewCoupon((prev) => ({ ...prev, ends_at: e.target.value }))}
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
          </div>
          <div className="mt-4 flex flex-col gap-3 md:flex-row md:justify-between md:items-center">
            <button
              onClick={handleCreateCoupon}
              disabled={savingCoupon === "new"}
              className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50"
            >
              {savingCoupon === "new" ? "Duke ruajtur..." : "Krijo Kupon"}
            </button>
            <p className="text-sm text-gray-500">
              Përdorni kodin e mësipërm për të testuar zbritjet nga llogaria e përdoruesit ose
              biznesit.
            </p>
          </div>
        </div>
      )}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Titulli
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Biznesi
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Zbritja
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Periudha
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Statusi
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Veprime
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {promos.map((promo) => (
                <tr key={promo.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {promo.title}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {promo.business_id || "Global"}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {promo.discount_percent}%
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(promo.starts_at).toLocaleDateString()} -{" "}
                    {new Date(promo.ends_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                    <span
                      className={`inline-flex px-2 py-1 rounded-full ${promo.is_active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-700"}`}
                    >
                      {promo.is_active ? "Aktiv" : "Jo aktiv"}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium flex flex-wrap gap-2">
                    <button
                      onClick={() => handleTogglePromo(promo)}
                      disabled={savingPromo === promo.id}
                      className="px-3 py-1 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100"
                    >
                      {promo.is_active ? "Fik" : "Aktivizo"}
                    </button>
                    <button
                      onClick={() => setEditPromo(promo)}
                      className="px-3 py-1 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/90"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Titulli
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Biznesi
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Kodi
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Lloji
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Vlera
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Statusi
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {coupons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-sm text-gray-500 text-center">
                    Nuk ka kuponë të disponueshëm.
                  </td>
                </tr>
              ) : (
                coupons.map((coupon) => (
                  <tr key={coupon.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {coupon.title}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {coupon.business_id || "Global"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {coupon.code || "—"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {coupon.coupon_type}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {coupon.value}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                      <span
                        className={`inline-flex px-2 py-1 rounded-full ${coupon.is_active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-700"}`}
                      >
                        {coupon.is_active ? "Aktiv" : "Jo aktiv"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium flex items-center gap-2">
                      <button
                        onClick={() => handleRedeemSpecific(coupon.code ?? "", coupon.business_id)}
                        className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-lg hover:bg-emerald-100 text-sm"
                      >
                        Redeem
                      </button>
                      {coupon.code && (
                        <button
                          onClick={() => {
                            setScanBusinessId(coupon.business_id || "");
                            setScanCode(coupon.code || "");
                          }}
                          className="px-3 py-1 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/90 text-sm"
                        >
                          Fill kod
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SystemSection({
  auditLog,
  banners,
  categories,
  onRefresh,
}: {
  auditLog: AuditEntry[];
  banners: Banner[];
  categories: CategoryRow[];
  onRefresh: () => void;
}) {
  const [showMediaManager, setShowMediaManager] = useState(false);
  const [mediaTarget, setMediaTarget] = useState<{
    type: "banner" | "category";
    id?: string;
  } | null>(null);
  const { user } = useAuth();
  const [editCategory, setEditCategory] = useState<CategoryRow | null>(null);
  const [savingBanner, setSavingBanner] = useState<string | null>(null);
  const [showCreateBanner, setShowCreateBanner] = useState(false);
  const [newBanner, setNewBanner] = useState({
    title: "",
    subtitle: "",
    image_url: "",
    link: "",
    position: 1,
    starts_at: new Date().toISOString().slice(0, 16),
    ends_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    is_active: true,
  });
  const [savingCategory, setSavingCategory] = useState<string | null>(null);
  const [creatingSampleData, setCreatingSampleData] = useState<string | null>(null);
  const [auditFilter, setAuditFilter] = useState("");
  const filteredAuditLog = useMemo(() => {
    const filter = auditFilter.trim().toLowerCase();
    if (!filter) return auditLog;
    return auditLog.filter(
      (entry) =>
        entry.action.toLowerCase().includes(filter) ||
        (entry.reason ?? "").toLowerCase().includes(filter) ||
        entry.actor_id.toLowerCase().includes(filter) ||
        (entry.business_id ?? "").toLowerCase().includes(filter),
    );
  }, [auditFilter, auditLog]);

  const handleToggleBanner = async (banner: Banner) => {
    setSavingBanner(banner.id);
    try {
      const { error } = await supabase
        .from("banners")
        .update({ is_active: !banner.is_active })
        .eq("id", banner.id);
      if (error) throw error;
      toast.success("Banneri u përditësua");
      onRefresh();
    } catch (error) {
      toast.error("Dështoi përditësimi i bannerit");
    } finally {
      setSavingBanner(null);
    }
  };

  const handleUpdateCategory = async () => {
    if (!editCategory) return;
    setSavingCategory(editCategory.id);
    try {
      const { error } = await supabase
        .from("app_categories")
        .update({
          name_sq: editCategory.name_sq,
          name_en: editCategory.name_en,
          icon: editCategory.icon,
          is_active: editCategory.is_active,
          image_url: (editCategory as any).image_url ?? null,
        })
        .eq("id", editCategory.id);
      if (error) throw error;
      toast.success("Kategoria u përditësua");
      setEditCategory(null);
      onRefresh();
    } catch (e) {
      toast.error("Dështoi përditësimi i kategorisë");
    } finally {
      setSavingCategory(null);
    }
  };

  const handleCreateBanner = async () => {
    if (!user?.id) {
      toast.error("Duhet të jeni të kyçur për të shtuar banner");
      return;
    }
    if (!newBanner.title || !newBanner.link) {
      toast.error("Titulli dhe linku janë të nevojshëm");
      return;
    }
    setSavingBanner("new");
    try {
      const { error } = await supabase.from("banners").insert([
        {
          title: newBanner.title,
          subtitle: newBanner.subtitle || null,
          image_url: newBanner.image_url || null,
          link: newBanner.link,
          position: newBanner.position,
          starts_at: newBanner.starts_at,
          ends_at: newBanner.ends_at,
          is_active: newBanner.is_active,
          created_by: user.id,
        },
      ]);
      if (error) throw error;
      toast.success("Banneri u shtua");
      setShowCreateBanner(false);
      setNewBanner({
        title: "",
        subtitle: "",
        image_url: "",
        link: "",
        position: banners.length + 1,
        starts_at: new Date().toISOString().slice(0, 16),
        ends_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
        is_active: true,
      });
      onRefresh();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSavingBanner(null);
    }
  };

  const handleSetCategoryImage = async (categoryId: string, url: string) => {
    setSavingCategory(categoryId);
    try {
      const { error } = await supabase
        .from("app_categories")
        .update({ image_url: url })
        .eq("id", categoryId);
      if (error) throw error;
      toast.success("Imazhi i kategorisë u përditësua");
      onRefresh();
    } catch (e) {
      toast.error("Dështoi përditësimi i imazhit të kategorisë");
    } finally {
      setSavingCategory(null);
    }
  };

  const handleToggleCategory = async (category: CategoryRow) => {
    setSavingCategory(category.id);
    try {
      const { error } = await supabase
        .from("app_categories")
        .update({ is_active: !category.is_active })
        .eq("id", category.id);
      if (error) throw error;
      toast.success("Kategoria u përditësua");
      onRefresh();
    } catch (error) {
      toast.error("Dështoi përditësimi i kategorisë");
    } finally {
      setSavingCategory(null);
    }
  };

  const createSampleUsers = async () => {
    setCreatingSampleData("users");
    try {
      const sampleUsers: { email: string; password: string; full_name: string; role: Role }[] = [
        {
          email: "user1@example.com",
          password: "password123",
          full_name: "Klient i Rregullt",
          role: "user",
        },
        {
          email: "user2@example.com",
          password: "password123",
          full_name: "VIP Klient",
          role: "vip_user",
        },
        {
          email: "staff1@example.com",
          password: "password123",
          full_name: "Staf Restoranti",
          role: "business_staff",
        },
        {
          email: "owner1@example.com",
          password: "password123",
          full_name: "Pronar Hoteli",
          role: "business_owner",
        },
        {
          email: "mod1@example.com",
          password: "password123",
          full_name: "Moderator",
          role: "moderator",
        },
      ];

      for (const user of sampleUsers) {
        const { data, error } = await supabase.auth.admin.createUser({
          email: user.email,
          password: user.password,
          user_metadata: { full_name: user.full_name },
        });
        if (error && !error.message.includes("already registered")) throw error;
        const userId = data?.user?.id;
        if (!userId) continue;

        await supabase.from("profiles").upsert({
          id: userId,
          full_name: user.full_name,
        });
        await supabase.from("user_roles").upsert({
          user_id: userId,
          role: user.role,
        });
      }

      toast.success("Përdoruesit shembull u krijuan");
      onRefresh();
    } catch (error) {
      toast.error("Dështoi krijimi i përdoruesve shembull");
    } finally {
      setCreatingSampleData(null);
    }
  };

  // Media Manager modal toggle

  const createSamplePromotions = async () => {
    setCreatingSampleData("promotions");
    try {
      const samplePromotions = [
        {
          title: "Zbritje 20% për darkë",
          description: "Zbritje speciale për rezervime darke gjatë javës",
          discount_percent: 20,
          starts_at: new Date().toISOString(),
          ends_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          is_active: true,
        },
        {
          title: "Ofertë fundjave",
          description: "10% zbritje për të gjitha shërbimet gjatë fundjavës",
          discount_percent: 10,
          starts_at: new Date().toISOString(),
          ends_at: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
          is_active: true,
        },
        {
          title: "Happy Hour",
          description: "Zbritje 15% për shërbime nga ora 17:00-19:00",
          discount_percent: 15,
          starts_at: new Date().toISOString(),
          ends_at: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
          is_active: true,
        },
      ];

      const promotionsWithCreator = samplePromotions.map((p) => ({
        ...p,
        created_by: user?.id ?? "system",
      }));
      const { error } = await supabase.from("promotions").insert(promotionsWithCreator);
      if (error) throw error;

      toast.success("Promocionet shembull u krijuan");
      onRefresh();
    } catch (error) {
      toast.error("Dështoi krijimi i promocioneve shembull");
    } finally {
      setCreatingSampleData(null);
    }
  };

  const createSampleSettings = async () => {
    setCreatingSampleData("settings");
    try {
      const sampleSettings = [
        { key: "platform_name", value: "Biznes Platform", description: "Emri i platformës" },
        { key: "support_email", value: "support@platform.com", description: "Email për suport" },
        { key: "max_bookings_per_day", value: "50", description: "Rezervime maksimale në ditë" },
        {
          key: "booking_advance_days",
          value: "30",
          description: "Ditë paraprakisht për rezervime",
        },
        { key: "commission_rate", value: "5", description: "Përqindja e komisionit (%)" },
        { key: "maintenance_mode", value: "false", description: "Modaliteti i mirëmbajtjes" },
      ];

      for (const setting of sampleSettings) {
        const { error } = await supabase
          .from("platform_settings")
          .upsert(setting, { onConflict: "key" });
        if (error) throw error;
      }

      toast.success("Cilësimet shembull u krijuan");
      onRefresh();
    } catch (error) {
      toast.error("Dështoi krijimi i cilësimeve shembull");
    } finally {
      setCreatingSampleData(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="text-xl font-semibold text-gray-900">Sistemi dhe Mirëmbajtja</h3>
          <p className="text-sm text-gray-500">
            Audit log, bannerë, kategori dhe të dhëna shembull.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={createSampleUsers}
            disabled={creatingSampleData === "users"}
            className="px-4 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700 disabled:opacity-50"
          >
            {creatingSampleData === "users" ? "Krijimi..." : "Shto Përdorues Shembull"}
          </button>
          <button
            onClick={() => setShowCreateBanner((prev) => !prev)}
            className="px-4 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
          >
            {showCreateBanner ? "Mbyll banner" : "Shto Banner"}
          </button>
          <button
            onClick={() => setShowMediaManager(true)}
            className="px-4 py-2 rounded-lg bg-slate-600 text-white hover:bg-slate-700"
          >
            Media Manager
          </button>
          <button
            onClick={createSamplePromotions}
            disabled={creatingSampleData === "promotions"}
            className="px-4 py-2 rounded-lg bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-50"
          >
            {creatingSampleData === "promotions" ? "Krijimi..." : "Shto Promocione Shembull"}
          </button>
          <button
            onClick={createSampleSettings}
            disabled={creatingSampleData === "settings"}
            className="px-4 py-2 rounded-lg bg-orange-600 text-white hover:bg-orange-700 disabled:opacity-50"
          >
            {creatingSampleData === "settings" ? "Krijimi..." : "Shto Cilësime Shembull"}
          </button>
          <button
            onClick={onRefresh}
            className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
          >
            Rifresko
          </button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="rounded-2xl bg-white p-4 border border-gray-200 shadow-sm">
          <div className="text-sm text-gray-500">Audit entries</div>
          <div className="mt-2 text-2xl font-semibold text-gray-900">{filteredAuditLog.length}</div>
          {auditFilter && (
            <div className="text-xs text-gray-500 mt-1">Filtruar nga "{auditFilter}"</div>
          )}
        </div>
        <div className="rounded-2xl bg-white p-4 border border-gray-200 shadow-sm">
          <div className="text-sm text-gray-500">Bannerë</div>
          <div className="mt-2 text-2xl font-semibold text-gray-900">{banners.length}</div>
        </div>
        <div className="rounded-2xl bg-white p-4 border border-gray-200 shadow-sm">
          <div className="text-sm text-gray-500">Kategoria aktive</div>
          <div className="mt-2 text-2xl font-semibold text-gray-900">
            {categories.filter((category) => category.is_active).length}
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <h4 className="text-lg font-semibold text-gray-900">Bannerë</h4>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Titulli
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Pozicioni
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Statusi
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Veprime
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {banners.map((banner) => (
                  <tr key={banner.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {banner.title}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {banner.position}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                      <span
                        className={`inline-flex px-2 py-1 rounded-full ${banner.is_active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-700"}`}
                      >
                        {banner.is_active ? "Aktiv" : "Jo aktiv"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => handleToggleBanner(banner)}
                        disabled={savingBanner === banner.id}
                        className="px-3 py-1 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100"
                      >
                        {banner.is_active ? "Fik" : "Aktivizo"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <h4 className="text-lg font-semibold text-gray-900">Kategoritë</h4>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Emri SQ
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Emri EN
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Statusi
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Veprime
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {categories.map((category) => (
                  <tr key={category.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {category.name_sq}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {category.name_en}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                      <span
                        className={`inline-flex px-2 py-1 rounded-full ${category.is_active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-700"}`}
                      >
                        {category.is_active ? "Aktive" : "Jo aktive"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleToggleCategory(category)}
                          disabled={savingCategory === category.id}
                          className="px-3 py-1 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100"
                        >
                          {category.is_active ? "Fik" : "Aktivizo"}
                        </button>
                        <button
                          onClick={() => setEditCategory(category)}
                          className="px-3 py-1 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/90"
                        >
                          Ndrysho
                        </button>
                        <button
                          onClick={() => {
                            setMediaTarget({ type: "category", id: category.id });
                            setShowMediaManager(true);
                          }}
                          className="px-3 py-1 bg-slate-50 text-slate-700 rounded-lg hover:bg-slate-100"
                        >
                          Vendos Imazh
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h4 className="text-lg font-semibold text-gray-900">Audit Log</h4>
            <p className="text-sm text-gray-500">
              Shikoni veprimet e fundit të administratorëve dhe filtroni për çdo detaj.
            </p>
          </div>
          <input
            value={auditFilter}
            onChange={(e) => setAuditFilter(e.target.value)}
            placeholder="Filtro audit log..."
            className="w-full md:w-[260px] px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Data
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Admin
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Biznesi
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Veprimi
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Arsyeja
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredAuditLog.map((entry) => (
                <tr key={entry.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(entry.created_at).toLocaleString()}
                  </td>
                  <td
                    className="px-6 py-4 whitespace-nowrap text-sm text-gray-900"
                    title={entry.actor_id}
                  >
                    {entry.actor_id.slice(0, 8)}...
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {entry.business_id || "-"}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {entry.action}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {entry.reason || "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {showMediaManager && (
        <MediaManager
          onClose={() => {
            setShowMediaManager(false);
            setMediaTarget(null);
          }}
          onSelect={(url) => {
            if (mediaTarget?.type === "banner") {
              setNewBanner((prev) => ({ ...prev, image_url: url }));
              toast.success("Imazhi u vendos për banner");
              setShowMediaManager(false);
              setMediaTarget(null);
              return;
            }
            if (mediaTarget?.type === "category" && mediaTarget.id) {
              if (editCategory && editCategory.id === mediaTarget.id) {
                setEditCategory((c) => (c ? { ...(c as any), image_url: url } : c));
                setShowMediaManager(false);
                setMediaTarget(null);
                return;
              }
              void handleSetCategoryImage(mediaTarget.id, url);
              setShowMediaManager(false);
              setMediaTarget(null);
              return;
            }
            navigator.clipboard?.writeText(url ?? "");
            toast.success("URL u kopjua");
            setShowMediaManager(false);
            setMediaTarget(null);
          }}
        />
      )}
      {showCreateBanner && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700">Titulli i reklamës</label>
              <input
                value={newBanner.title}
                onChange={(e) => setNewBanner((prev) => ({ ...prev, title: e.target.value }))}
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Përshkrimi i shkurtër
              </label>
              <input
                value={newBanner.subtitle}
                onChange={(e) => setNewBanner((prev) => ({ ...prev, subtitle: e.target.value }))}
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">URL e imazhit</label>
              <input
                value={newBanner.image_url}
                onChange={(e) => setNewBanner((prev) => ({ ...prev, image_url: e.target.value }))}
                placeholder="https://..."
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Linku i veprimit</label>
              <input
                value={newBanner.link}
                onChange={(e) => setNewBanner((prev) => ({ ...prev, link: e.target.value }))}
                placeholder="https://instagram.com/..."
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Imazhi</label>
              <div className="mt-2 flex items-center gap-3">
                {newBanner.image_url ? (
                  <img
                    src={newBanner.image_url}
                    alt="banner"
                    className="w-36 h-20 object-cover rounded-md border"
                  />
                ) : (
                  <div className="w-36 h-20 bg-gray-50 rounded-md border flex items-center justify-center text-gray-400">
                    Asnjë
                  </div>
                )}
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => {
                      setMediaTarget({ type: "banner" });
                      setShowMediaManager(true);
                    }}
                    className="px-3 py-2 bg-slate-600 text-white rounded-lg"
                  >
                    Zgjidh nga Media Manager
                  </button>
                  <input
                    value={newBanner.image_url}
                    onChange={(e) =>
                      setNewBanner((prev) => ({ ...prev, image_url: e.target.value }))
                    }
                    placeholder="URL i imazhit"
                    className="mt-2 w-60 px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Pozicioni</label>
              <input
                type="number"
                value={newBanner.position}
                onChange={(e) =>
                  setNewBanner((prev) => ({ ...prev, position: Number(e.target.value) }))
                }
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Aktiv</label>
              <select
                value={newBanner.is_active ? "active" : "inactive"}
                onChange={(e) =>
                  setNewBanner((prev) => ({ ...prev, is_active: e.target.value === "active" }))
                }
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              >
                <option value="active">Po</option>
                <option value="inactive">Jo</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Fillon më</label>
              <input
                type="datetime-local"
                value={newBanner.starts_at}
                onChange={(e) => setNewBanner((prev) => ({ ...prev, starts_at: e.target.value }))}
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Përfundon më</label>
              <input
                type="datetime-local"
                value={newBanner.ends_at}
                onChange={(e) => setNewBanner((prev) => ({ ...prev, ends_at: e.target.value }))}
                className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-3">
            <button
              onClick={handleCreateBanner}
              disabled={savingBanner === "new"}
              className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50"
            >
              {savingBanner === "new" ? "Duke ruajtur..." : "Krijo Banner"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ManagementSection({
  businesses,
  users,
  bookings,
  reviews,
  onRefresh,
  navigate,
}: {
  businesses: Biz[];
  users: AdminUser[];
  bookings: BookingRow[];
  reviews: Review[];
  onRefresh: () => void;
  navigate: any;
}) {
  const [selectedType, setSelectedType] = useState<"user" | "business" | null>(null);
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [showCreateBooking, setShowCreateBooking] = useState(false);
  const [newBooking, setNewBooking] = useState({
    business_id: "",
    user_id: "",
    booking_date: "",
    booking_time: "",
    total_price: "",
  });

  const selectedBusiness = businesses.find((b) => b.id === selectedItem);
  const selectedUser = users.find((u) => u.id === selectedItem);

  const businessBookings = bookings.filter((b) => b.business_id === selectedItem);
  const businessReviews = reviews.filter((r) => r.business_id === selectedItem);
  const userBookings = bookings.filter((b) => b.user_id === selectedItem);

  const handleCreateBooking = async () => {
    if (
      !newBooking.business_id ||
      !newBooking.user_id ||
      !newBooking.booking_date ||
      !newBooking.booking_time
    ) {
      toast.error("Plotësoni të gjitha fushat");
      return;
    }

    try {
      const { error } = await supabase.from("bookings").insert([
        {
          business_id: newBooking.business_id,
          user_id: newBooking.user_id,
          booking_date: newBooking.booking_date,
          booking_time: newBooking.booking_time,
          status: "approved",
          total_price: newBooking.total_price ? Number(newBooking.total_price) : null,
        },
      ]);
      if (error) throw error;
      toast.success("Rezervimi u krijua");
      setShowCreateBooking(false);
      setNewBooking({
        business_id: "",
        user_id: "",
        booking_date: "",
        booking_time: "",
        total_price: "",
      });
      onRefresh();
    } catch (error) {
      toast.error("Dështoi krijimi i rezervimit");
    }
  };

  const handleDeleteBooking = async (bookingId: string) => {
    if (!confirm("A jeni i sigurt që dëshironi të fshini këtë rezervim?")) return;
    try {
      const { error } = await supabase.from("bookings").delete().eq("id", bookingId);
      if (error) throw error;
      toast.success("Rezervimi u fshi");
      onRefresh();
    } catch (error) {
      toast.error("Dështoi fshirja e rezervimit");
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!confirm("A jeni i sigurt që dëshironi të fshini këtë review?")) return;
    try {
      const { error } = await supabase.from("reviews").delete().eq("id", reviewId);
      if (error) throw error;
      toast.success("Review u fshi");
      onRefresh();
    } catch (error) {
      toast.error("Dështoi fshirja e review");
    }
  };

  return (
    <div className="space-y-6">
      <AdminCard title="Qendra e plotë e menaxhimit">
        <p className="text-sm text-slate-600">
          Kliko një biznes ose përdorues për të hapur panelin me akses të plotë (rezervime, mesazhe,
          shërbime, foto, oferta, review…)
        </p>
      </AdminCard>

      {!selectedType && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
            <h4 className="text-lg font-semibold text-gray-900 mb-4">Selekto Përdorues</h4>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {users.slice(0, 50).map((user) => (
                <Link
                  key={user.id}
                  to="/admin/customer/$id"
                  params={{ id: user.id }}
                  className="block w-full text-left p-3 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-colors"
                >
                  <div className="font-medium text-gray-900">
                    {user.profile?.full_name || user.email || String(user.id).slice(0, 8) || "Pa emër"}
                  </div>
                  <div className="text-sm text-gray-500">{user.email}</div>
                  <div className="text-xs text-gray-400">{user.roles.join(", ")}</div>
                </Link>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
            <h4 className="text-lg font-semibold text-gray-900 mb-4">Selekto Biznes</h4>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {businesses.map((business) => (
                <Link
                  key={business.id}
                  to="/admin/business/$id"
                  params={{ id: business.id }}
                  className="block w-full text-left p-3 rounded-lg border border-gray-200 hover:border-green-300 hover:bg-green-50 transition-colors"
                >
                  <div className="font-medium text-gray-900">{business.name}</div>
                  <div className="text-sm text-gray-500">
                    {business.category} • {business.city}
                  </div>
                  <div className="text-xs text-gray-400">{business.status}</div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {selectedType === "business" && selectedBusiness && (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h4 className="text-xl font-semibold text-gray-900">{selectedBusiness.name}</h4>
              <p className="text-sm text-gray-500">
                {selectedBusiness.category} • {selectedBusiness.city}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  navigate({ to: "/admin/business/$id", params: { id: selectedBusiness.id } })
                }
                className="px-5 py-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 font-bold text-sm"
              >
                Hap qendrën e plotë →
              </button>
              <button
                onClick={() => {
                  setSelectedType(null);
                  setSelectedItem(null);
                }}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Kthehu
              </button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <div className="text-sm text-gray-500">Rezervime totale</div>
              <div className="text-2xl font-semibold text-gray-900">{businessBookings.length}</div>
            </div>
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <div className="text-sm text-gray-500">Të ardhurat</div>
              <div className="text-2xl font-semibold text-gray-900">
                {formatMKD(
                  businessBookings
                    .filter((b) => b.status === "completed")
                    .reduce((sum, b) => sum + (b.total_price || 0), 0),
                  0,
                )}
              </div>
            </div>
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <div className="text-sm text-gray-500">Reviews</div>
              <div className="text-2xl font-semibold text-gray-900">{businessReviews.length}</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-gray-200">
              <h5 className="text-lg font-semibold text-gray-900">Rezervimet</h5>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Data/Ora
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Klienti
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Statusi
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Çmimi
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Veprime
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {businessBookings.map((booking) => (
                    <tr key={booking.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {booking.booking_date} • {booking.booking_time}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {booking.user_id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            booking.status === "approved"
                              ? "bg-green-100 text-green-800"
                              : booking.status === "pending"
                                ? "bg-yellow-100 text-yellow-800"
                                : booking.status === "completed"
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {booking.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {booking.total_price ? formatMKD(booking.total_price, 0) : "-"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => handleDeleteBooking(booking.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          Fshi
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-gray-200">
              <h5 className="text-lg font-semibold text-gray-900">Reviews</h5>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Rating
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Koment
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Data
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Veprime
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {businessReviews.map((review) => (
                    <tr key={review.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {review.rating}/5
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {review.comment || "Pa koment"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(review.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => handleDeleteReview(review.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          Fshi
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {selectedType === "user" && selectedUser && (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h4 className="text-xl font-semibold text-gray-900">
                {selectedUser.profile?.full_name || selectedUser.email || String(selectedUser.id).slice(0, 8) || "Pa emër"}
              </h4>
              <p className="text-sm text-gray-500">{selectedUser.email}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  navigate({ to: "/admin/customer/$id", params: { id: selectedUser.id } })
                }
                className="px-5 py-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 font-bold text-sm"
              >
                Hap profilin e plotë →
              </button>
              <button
                type="button"
                onClick={() =>
                  navigate({ to: "/profile", search: { previewUserId: selectedUser.id } })
                }
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
              >
                Shiko si klient
              </button>
              <button
                onClick={() => {
                  setSelectedType(null);
                  setSelectedItem(null);
                }}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Kthehu
              </button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <div className="text-sm text-gray-500">Rezervime totale</div>
              <div className="text-2xl font-semibold text-gray-900">{userBookings.length}</div>
            </div>
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <div className="text-sm text-gray-500">Të shpenzuara</div>
              <div className="text-2xl font-semibold text-gray-900">
                {formatMKD(
                  userBookings
                    .filter((b) => b.status === "completed")
                    .reduce((sum, b) => sum + (b.total_price || 0), 0),
                  0,
                )}
              </div>
            </div>
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <div className="text-sm text-gray-500">Rolet</div>
              <div className="text-sm font-semibold text-gray-900">
                {selectedUser.roles.join(", ")}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-gray-200">
              <h5 className="text-lg font-semibold text-gray-900">Rezervimet</h5>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Biznesi
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Data/Ora
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Statusi
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Çmimi
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Veprime
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {userBookings.map((booking) => {
                    const business = businesses.find((b) => b.id === booking.business_id);
                    return (
                      <tr key={booking.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {business?.name || "Pa emër"}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {booking.booking_date} • {booking.booking_time}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              booking.status === "approved"
                                ? "bg-green-100 text-green-800"
                                : booking.status === "pending"
                                  ? "bg-yellow-100 text-yellow-800"
                                  : booking.status === "completed"
                                    ? "bg-blue-100 text-blue-800"
                                    : "bg-gray-100 text-gray-800"
                            }`}
                          >
                            {booking.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {booking.total_price ? formatMKD(booking.total_price, 0) : "-"}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button
                            onClick={() => handleDeleteBooking(booking.id)}
                            className="text-red-600 hover:text-red-900"
                          >
                            Fshi
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {showCreateBooking && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md">
            <h4 className="text-lg font-semibold text-gray-900 mb-4">Krijo Rezervim</h4>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Biznesi</label>
                <select
                  value={newBooking.business_id}
                  onChange={(e) =>
                    setNewBooking((prev) => ({ ...prev, business_id: e.target.value }))
                  }
                  className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="">Selekto biznes</option>
                  {businesses.map((biz) => (
                    <option key={biz.id} value={biz.id}>
                      {biz.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Klienti</label>
                <select
                  value={newBooking.user_id}
                  onChange={(e) => setNewBooking((prev) => ({ ...prev, user_id: e.target.value }))}
                  className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="">Selekto klient</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.profile?.full_name || user.email}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Data</label>
                <input
                  type="date"
                  value={newBooking.booking_date}
                  onChange={(e) =>
                    setNewBooking((prev) => ({ ...prev, booking_date: e.target.value }))
                  }
                  className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Ora</label>
                <input
                  type="time"
                  value={newBooking.booking_time}
                  onChange={(e) =>
                    setNewBooking((prev) => ({ ...prev, booking_time: e.target.value }))
                  }
                  className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Çmimi (MKD)</label>
                <input
                  type="number"
                  value={newBooking.total_price}
                  onChange={(e) =>
                    setNewBooking((prev) => ({ ...prev, total_price: e.target.value }))
                  }
                  className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setShowCreateBooking(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Anulo
              </button>
              <button
                onClick={handleCreateBooking}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Krijo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
