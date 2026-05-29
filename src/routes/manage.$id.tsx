import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  Loader2, Building2, Calendar, MessageSquare, Star, Users, Wrench,
  CheckCircle2, XCircle, Settings, BarChart3, Package, Clock, Edit3, Layers,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { formatMKD } from "@/lib/currency";
import { BookingCalendar, type CalendarBooking } from "@/components/upio/BookingCalendar";
import { BusyTimesCalendar } from "@/components/upio/BusyTimesCalendar";
import { BlockedTimesManager } from "@/components/upio/BlockedTimesManager";
import { MessageCenter } from "@/components/upio/MessageCenter";
import { AutoMessageManager } from "@/components/upio/AutoMessageManager";
import { TeamPanel } from "@/components/upio/TeamPanel";
import { BusinessStaffManager } from "@/components/upio/BusinessStaffManager";
import { BusinessPdfExports } from "@/components/upio/BusinessPdfExports";
import { BusinessAnalytics } from "@/components/upio/BusinessAnalytics";
import { ProductsPanel } from "@/components/upio/ProductsPanel";
import { BusinessNotificationSettings } from "@/components/upio/BusinessNotificationSettings";
import { BusinessProfileEnhanced } from "@/components/upio/BusinessProfileEnhanced";
import { BusinessPackagesPanel } from "@/components/upio/BusinessPackagesPanel";
import { DepositSettings } from "@/components/upio/DepositSettings";
import {
  BusinessWorkspaceLayout,
  WorkspaceQuickActions,
  WorkspacePageTitle,
  type WorkspaceNavGroup,
} from "@/components/upio/BusinessWorkspaceLayout";

export const Route = createFileRoute("/manage/$id")({
  head: () => ({ meta: [{ title: "Paneli i Biznesit — UPIO" }] }),
  component: ManageBusinessPage,
});

type Tab = "overview" | "bookings" | "messages" | "reviews" | "team" | "services" | "packages" | "products" | "settings";

type Biz = {
  id: string;
  owner_id: string;
  name: string;
  slug?: string | null;
  city: string;
  category?: string;
  status: string;
  rating: number;
  reviews_count: number;
  cover_url: string | null;
  logo_url?: string | null;
  gallery_urls?: string[] | null;
  description: string | null;
  phone: string | null;
  address: string | null;
  opening_hours?: Record<string, { open: string; close: string; closed: boolean }>;
  instant_approval?: boolean;
  cancellation_window_hours?: number;
  show_service_prices?: boolean;
  show_service_duration?: boolean;
  show_service_workers?: boolean;
  verified?: boolean;
  is_on_holiday?: boolean;
  holiday_until?: string | null;
  is_vip?: boolean;
  amenities?: Record<string, boolean>;
  badges?: string[];
  deposit_enabled?: boolean;
  deposit_type?: string;
  deposit_amount?: number;
  deposit_percent?: number;
};

type BookingRow = {
  id: string; booking_date: string; booking_time: string; status: "pending" | "approved" | "rejected" | "completed" | "cancelled" | "no_show" | "rescheduled";
  notes: string | null; total_price: number | null; user_id: string; business_id?: string | null; service_id?: string | null;
  deposit_amount?: number | null; deposit_paid?: boolean;
};

type ReviewRow = {
  id: string; rating: number; comment: string | null; user_id: string;
  created_at: string; is_hidden: boolean; owner_response: string | null;
};

function ManageBusinessPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { user, roles, loading: authLoading } = useAuth();
  const isPlatformStaff = roles.includes("admin") || roles.includes("moderator");

  const [tab, setTab] = useState<Tab>("overview");
  const [bookingViewMode, setBookingViewMode] = useState<"full" | "busy">("full");
  const [biz, setBiz] = useState<Biz | null>(null);
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [blockedTimes, setBlockedTimes] = useState<any[]>([]);
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [services, setServices] = useState<{ id: string; name: string; price: number }[]>([]);
  const [staff, setStaff] = useState<{ id: string; full_name: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && isPlatformStaff && id) {
      navigate({ to: "/admin/business/$id", params: { id }, replace: true });
    }
  }, [authLoading, isPlatformStaff, id, navigate]);

  const load = useCallback(async () => {
    setLoading(true);
    const { data: b, error } = await supabase
      .from("businesses")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error || !b) {
      setBiz(null);
      setLoading(false);
      return;
    }
    const row = b as Biz & { owner_id: string };
    if (!isPlatformStaff && user && row.owner_id !== user.id) {
      toast.error("Nuk keni akses në këtë biznes");
      navigate({ to: "/dashboard" });
      return;
    }
    setBiz(row);
    const [{ data: bk }, { data: bt }, { data: rv }, { data: sv }, { data: st }] = await Promise.all([
      supabase.from("bookings").select("id,booking_date,booking_time,status,notes,total_price,user_id,deposit_amount,deposit_paid")
        .eq("business_id", id).order("booking_date", { ascending: false }).limit(5000),
      supabase.from("blocked_times").select("id,start_time,end_time,reason,notes,is_break")
        .eq("business_id", id).order("start_time", { ascending: false }).limit(1000),
      supabase.from("reviews").select("id,rating,comment,user_id,created_at,is_hidden,owner_response")
        .eq("business_id", id).order("created_at", { ascending: false }).limit(100),
      supabase.from("services").select("id,name,price").eq("business_id", id).eq("is_active", true),
      supabase.from("staff").select("id,full_name").eq("business_id", id).eq("is_active", true),
    ]);
    setBookings((bk ?? []) as BookingRow[]);
    setBlockedTimes((bt ?? []) as any[]);
    setReviews((rv ?? []) as ReviewRow[]);
    setServices((sv ?? []) as { id: string; name: string; price: number }[]);
    setStaff((st ?? []) as { id: string; full_name: string }[]);
    setLoading(false);
  }, [id, user, isPlatformStaff, navigate]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate({ to: "/auth" }); return; }
    void load();
  }, [authLoading, user, load, navigate]);

  const updateBookingStatus = async (bid: string, status: string) => {
    const { error } = await supabase.from("bookings").update({ status }).eq("id", bid);
    if (error) return toast.error(error.message);
    toast.success("Statusi u përditësua");
    void load();
  };

  const markDepositPaid = async (bid: string, paid: boolean) => {
    const { error } = await supabase.from("bookings").update({ deposit_paid: paid }).eq("id", bid);
    if (error) return toast.error(error.message);
    toast.success(paid ? "Depozita u shënuar si e paguar" : "Depozita u shënua si e papaguar");
    void load();
  };

  const toggleReviewHidden = async (rid: string, hidden: boolean) => {
    const { error } = await supabase.from("reviews").update({ is_hidden: !hidden }).eq("id", rid);
    if (error) return toast.error(error.message);
    void load();
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!biz) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6">
        <p className="text-muted-foreground">Biznesi nuk u gjet</p>
        <Link to="/dashboard" className="text-primary font-bold">Kthehu</Link>
      </div>
    );
  }

  const pending = bookings.filter((b) => b.status === "pending").length;
  const goTab = (t: Tab) => setTab(t);

  const navGroups: WorkspaceNavGroup[] = [
    { title: "Kryesore", items: [{ id: "overview", label: "Përmbledhje", icon: BarChart3 }] },
    {
      title: "Ditore",
      items: [
        { id: "bookings", label: "Rezervime", icon: Calendar, badge: pending },
        { id: "messages", label: "Mesazhe", icon: MessageSquare },
        { id: "reviews", label: "Review", icon: Star },
      ],
    },
    {
      title: "Oferta",
      items: [
        { id: "services", label: "Shërbimet", icon: Wrench },
        { id: "packages", label: "Paketat", icon: Layers },
        { id: "products", label: "Produktet", icon: Package },
        { id: "team", label: "Stafi", icon: Users },
      ],
    },
    { title: "Cilësime", items: [{ id: "settings", label: "Profili & rregulla", icon: Settings }] },
  ];

  return (
    <BusinessWorkspaceLayout
      mode={isPlatformStaff ? "admin" : "owner"}
      business={{
        id: biz.id,
        name: biz.name,
        city: biz.city ?? "",
        category: biz.category ?? "",
        status: biz.status,
        rating: biz.rating,
        reviews_count: biz.reviews_count,
        cover_url: biz.cover_url ?? null,
      }}
      activeTab={tab}
      onTabChange={(t) => setTab(t as Tab)}
      navGroups={navGroups}
      onBack={() => navigate({ to: isPlatformStaff ? "/admin" : "/dashboard" })}
      backLabel={isPlatformStaff ? "Admin" : "Dashboard"}
      onRefresh={() => void load()}
      onPreview={() => navigate({ to: "/business/$id", params: { id } })}
    >
      {isPlatformStaff && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900 flex flex-wrap items-center justify-between gap-2">
          <span>Po menaxhon si <b>Super Admin</b> — akses i plotë si pronari.</span>
          <Link
            to="/admin/business/$id"
            params={{ id }}
            className="text-xs font-bold px-3 py-1.5 rounded-lg bg-blue-600 text-white"
          >
            Paneli i avancuar →
          </Link>
        </div>
      )}

      {tab === "overview" && (
        <>
          <WorkspacePageTitle
            title="Mirë se vini në panelin tuaj"
            subtitle="Menaxhoni rezervimet, klientët dhe ofertën nga një vend i vetëm."
          />
          <WorkspaceQuickActions
            actions={[
              { id: "b", label: "Rezervime", description: `${pending} në pritje për konfirmim`, icon: Calendar, onClick: () => goTab("bookings"), tone: pending > 0 ? "warn" : "primary" },
              { id: "m", label: "Mesazhe", description: "Përgjigjuni klientëve", icon: MessageSquare, onClick: () => goTab("messages") },
              { id: "r", label: "Review", description: `${reviews.length} vlerësime`, icon: Star, onClick: () => goTab("reviews") },
              { id: "s", label: "Shërbimet", description: `${services.length} aktive`, icon: Wrench, onClick: () => goTab("services") },
              { id: "t", label: "Stafi", description: `${staff.length} anëtarë`, icon: Users, onClick: () => goTab("team") },
              { id: "p", label: "Cilësimet", description: "Të dhënat e biznesit", icon: Settings, onClick: () => goTab("settings") },
            ]}
          />
          <div className="grid grid-cols-3 gap-3">
            <StatCard label="Rezervime" value={String(bookings.length)} />
            <StatCard label="Në pritje" value={String(pending)} highlight={pending > 0} />
            <StatCard label="Review" value={String(reviews.length)} />
          </div>
          <BusinessAnalytics bookings={bookings as never} services={services as never} />
        </>
      )}

      {tab === "bookings" && (
        <>
          <div className="flex items-center justify-between mb-4">
            <WorkspacePageTitle title="Rezervimet" subtitle="Konfirmoni ose anuloni — kalendar dhe listë." />
            <div className="inline-flex bg-secondary rounded-full p-1 gap-1">
              <button
                onClick={() => setBookingViewMode("full")}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
                  bookingViewMode === "full"
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Detalet Plota
              </button>
              <button
                onClick={() => setBookingViewMode("busy")}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
                  bookingViewMode === "busy"
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Orë të Zëna
              </button>
            </div>
          </div>

          {bookingViewMode === "full" ? (
            <>
              <BookingCalendar
                bookings={bookings.map((b) => ({
                  id: b.id,
                  booking_date: b.booking_date,
                  booking_time: b.booking_time,
                  status: b.status as any,
                  notes: b.notes,
                  total_price: b.total_price,
                  business_id: (b as any).business_id ?? id,
                  service_id: (b as any).service_id ?? null,
                  user_id: b.user_id,
                }))}
                staff={staff}
                onChanged={load}
              />
              <div className="space-y-2">
                {bookings.map((b) => (
                  <div key={b.id} className="bg-white border border-border rounded-2xl p-4 shadow-sm">
                    <div className="flex justify-between gap-3">
                      <div>
                        <p className="font-bold">{b.booking_date} · {String(b.booking_time).slice(0, 5)}</p>
                        <p className="text-xs text-muted-foreground capitalize">Status: {b.status}</p>
                        {b.notes && <p className="text-xs mt-1 italic text-muted-foreground">&quot;{b.notes}&quot;</p>}
                        {b.deposit_amount != null && Number(b.deposit_amount) > 0 && (
                          <p className="text-xs mt-1 text-amber-800 font-bold">
                            Depozitë: {formatMKD(Number(b.deposit_amount))} · {b.deposit_paid ? "E paguar ✓" : "Në pritje"}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col gap-1 shrink-0">
                      {b.deposit_amount != null && Number(b.deposit_amount) > 0 && (
                        <button
                          type="button"
                          onClick={() => markDepositPaid(b.id, !b.deposit_paid)}
                          className="px-3 py-2 rounded-xl bg-amber-100 text-amber-900 text-xs font-bold"
                        >
                          {b.deposit_paid ? "Anulo depozitën" : "Depozita u pagua"}
                        </button>
                      )}
                      {b.status === "pending" && (
                        <>
                          <button
                            type="button"
                            onClick={() => updateBookingStatus(b.id, "approved")}
                            className="px-3 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Konfirmo
                          </button>
                          <button
                            type="button"
                            onClick={() => updateBookingStatus(b.id, "cancelled")}
                            className="px-3 py-2 rounded-xl bg-destructive/10 text-destructive text-xs font-bold flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Anulo
                          </button>
                        </>
                      )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <BusyTimesCalendar
              bookings={bookings.map((b) => ({
                id: b.id,
                booking_date: b.booking_date,
                booking_time: b.booking_time,
                status: b.status,
              }))}
              blockedTimes={blockedTimes.map((bt) => ({
                id: bt.id,
                start_time: bt.start_time,
                end_time: bt.end_time,
                reason: bt.reason,
                is_break: bt.is_break,
              }))}
            />
          )}
        </>
      )}

      {tab === "messages" && (
        <>
          <WorkspacePageTitle title="Mesazhet me klientët" subtitle="Biseda direkte — përgjigjuni shpejt." />
          <MessageCenter businessId={id} />
        </>
      )}

      {tab === "reviews" && (
        <>
          <WorkspacePageTitle title="Vlerësimet" subtitle="Lexoni dhe përgjigjuni publikisht." />
          <div className="space-y-2">
            {reviews.length === 0 ? (
              <p className="text-center text-sm text-muted-foreground py-10 bg-white rounded-2xl border">Ende nuk ka review</p>
            ) : (
              reviews.map((r) => (
                <div key={r.id} className={`p-4 rounded-2xl border bg-white ${r.is_hidden ? "opacity-60 border-dashed" : ""}`}>
                  <p className="text-sm font-bold">{"⭐".repeat(r.rating)}</p>
                  <p className="text-sm mt-1">{r.comment || "—"}</p>
                  <button
                    type="button"
                    onClick={() => toggleReviewHidden(r.id, r.is_hidden)}
                    className="mt-2 text-xs font-bold text-primary"
                  >
                    {r.is_hidden ? "Shfaq përsëri" : "Fshih nga publiku"}
                  </button>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {tab === "team" && (
        <div className="space-y-6 max-w-3xl">
          <TeamPanel businesses={[{ id: biz.id, name: biz.name }]} />
          <BusinessStaffManager businessId={id} />
        </div>
      )}

      {tab === "services" && (
        <div className="bg-white rounded-2xl border p-6 text-center">
          <Wrench className="w-10 h-10 text-primary mx-auto mb-3 opacity-50" />
          <p className="text-sm text-muted-foreground mb-4">{services.length} shërbime aktive</p>
          <Link to="/dashboard" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-sm">
            <Edit3 className="w-4 h-4" /> Menaxho shërbimet
          </Link>
        </div>
      )}

      {tab === "packages" && (
        <>
          <WorkspacePageTitle title="Paketa & abonime" subtitle="Oferta me shumë seanca — klientët i shohin te faqja publike." />
          <BusinessPackagesPanel businessId={id} />
        </>
      )}

      {tab === "products" && <ProductsPanel businessId={id} canEdit />}

      {tab === "settings" && (
        <div className="space-y-6">
          <WorkspacePageTitle title="Profili i biznesit" subtitle="Emër, foto, orar dhe kontakt — pa dalë nga paneli." />
          <BusinessProfileEnhanced biz={biz} onSaved={() => void load()} />
          <DepositSettings biz={biz} onSaved={() => void load()} />

          <div className="bg-white rounded-2xl border p-6">
            <BusinessNotificationSettings businessId={id} />
          </div>

          <div className="bg-white rounded-2xl border p-6">
            <BlockedTimesManager businessId={id} />
          </div>

          <BusinessPdfExports businessId={id} businessName={biz.name} />
        </div>
      )}
    </BusinessWorkspaceLayout>
  );
}

function StatCard({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`rounded-2xl border p-4 text-center ${highlight ? "border-amber-300 bg-amber-50" : "border-border bg-white"}`}>
      <p className="text-xl font-extrabold">{value}</p>
      <p className="text-[10px] font-bold uppercase text-muted-foreground mt-1">{label}</p>
    </div>
  );
}
