import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useCallback, useRef } from "react";
import { Building2, Plus, Calendar, Users, Star, Loader2, ChevronRight, CheckCircle2, XCircle, Clock, ArrowLeft, Settings as SettingsIcon, ShieldAlert, Hourglass, Ban, ImageIcon, Pencil, Wrench, Download, UserCircle2, Phone as PhoneIcon, Mail, ArrowUp, ArrowDown, GripVertical, Crop as CropIcon, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { BookingCalendar } from "@/components/upio/BookingCalendar";
import { BusinessOpsSheet } from "@/components/upio/BusinessOpsSheet";
import { BusinessAnalytics } from "@/components/upio/BusinessAnalytics";
import { TeamPanel } from "@/components/upio/TeamPanel";
import { BusinessPdfExports } from "@/components/upio/BusinessPdfExports";
import { BusinessStaffManager } from "@/components/upio/BusinessStaffManager";
import { CouponManager } from "@/components/upio/CouponManager";
import { CouponScanner } from "@/components/upio/CouponScanner";
import { NORTH_MACEDONIA_CITIES, DEFAULT_MK_CITY } from "@/lib/macedonia";
import { formatMKD } from "@/lib/currency";
import { upsertLocalBusiness } from "@/lib/local-business-store";
import {
  ProfessionalBookingsList,
  enrichBookingsWithProfiles,
  type BookingListRow,
} from "@/components/upio/ProfessionalBookingsList";
import { AmenitiesEditor } from "@/components/upio/AmenitiesEditor";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "Business Dashboard — UPIO" }] }),
  component: Dashboard,
});

type Biz = {
  id: string;
  name: string;
  category: string;
  city: string;
  status: "pending" | "approved" | "suspended" | "rejected";
  rating: number;
  reviews_count: number;
  is_vip: boolean;
  rejection_reason?: string | null;
  cover_url?: string | null;
  description?: string | null;
  phone?: string | null;
  address?: string | null;
  opening_hours?: any;
  is_on_holiday?: boolean;
  holiday_until?: string | null;
  instant_approval?: boolean;
  cancellation_window_hours?: number;
  loyalty_enabled?: boolean;
  loyalty_rate?: number;
  amenities?: { wifi?: boolean; parking?: boolean; card_payment?: boolean; delivery?: boolean; home_service?: boolean } | null;
  logo_url?: string | null;
  gallery_urls?: string[] | null;
  show_service_prices?: boolean;
  show_service_duration?: boolean;
  show_service_workers?: boolean;
};

type BookingRow = {
  id: string;
  booking_date: string;
  booking_time: string;
  status: "pending" | "approved" | "rejected" | "completed" | "cancelled";
  notes: string | null;
  total_price: number | null;
  business_id: string;
  service_id: string | null;
  staff_id?: string | null;
  user_id?: string;
};

type ServiceRow = {
  id: string;
  name: string;
  duration_minutes: number;
  price: number | null;
  is_active: boolean;
  business_id: string;
};

function Dashboard() {
  const { user, roles, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const isStaff = roles.includes("admin") || roles.includes("moderator");

  const [businesses, setBusinesses] = useState<Biz[]>([]);
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [bookingClients, setBookingClients] = useState<BookingListRow[]>([]);
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [staffList, setStaffList] = useState<{ id: string; full_name: string; business_id: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"overview" | "calendar" | "bookings" | "services" | "analytics" | "customers" | "team" | "coupons" | "reports">("overview");
  const [showNew, setShowNew] = useState(false);
  const [editBiz, setEditBiz] = useState<Biz | null>(null);
  const [opsBiz, setOpsBiz] = useState<Biz | null>(null);
  const [selectedBookings, setSelectedBookings] = useState<Set<string>>(new Set());

  const refresh = useCallback(async (uid: string) => {
    setLoading(true);
    const { data: biz } = await supabase
      .from("businesses")
      .select("id,name,category,city,status,rating,reviews_count,is_vip,rejection_reason,cover_url,description,phone,address,opening_hours,is_on_holiday,holiday_until,instant_approval,cancellation_window_hours,loyalty_enabled,loyalty_rate,amenities,logo_url,gallery_urls,show_service_prices,show_service_duration,show_service_workers")
      .eq("owner_id", uid)
      .order("created_at", { ascending: false });
    setBusinesses((biz ?? []) as Biz[]);
    const ids = (biz ?? []).map((b) => b.id);
    if (ids.length) {
      const [{ data: bk }, { data: sv }, { data: st }] = await Promise.all([
        supabase
          .from("bookings")
          .select("id,booking_date,booking_time,status,notes,total_price,business_id,service_id,staff_id,user_id")
          .in("business_id", ids)
          .order("booking_date", { ascending: false }),
        supabase
          .from("services")
          .select("id,name,duration_minutes,price,is_active,business_id")
          .in("business_id", ids)
          .order("created_at", { ascending: false }),
        supabase
          .from("staff")
          .select("id,full_name,business_id")
          .in("business_id", ids)
          .eq("is_active", true),
      ]);
      const bkRows = (bk ?? []) as BookingRow[];
      setBookings(bkRows);
      const userIds = Array.from(new Set(bkRows.map((b) => b.user_id).filter(Boolean))) as string[];
      if (userIds.length) {
        const { data: profs } = await supabase
          .from("profiles")
          .select("id,full_name,phone")
          .in("id", userIds);
        setBookingClients(enrichBookingsWithProfiles(bkRows, (profs ?? []) as { id: string; full_name: string | null; phone: string | null }[]));
      } else {
        setBookingClients(bkRows as BookingListRow[]);
      }
      setServices((sv ?? []) as ServiceRow[]);
      setStaffList((st ?? []) as { id: string; full_name: string; business_id: string }[]);
    } else {
      setBookings([]);
      setBookingClients([]);
      setServices([]);
      setStaffList([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/auth" });
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (user) void refresh(user.id);
  }, [user, refresh]);

  // Auto-open new business form for business accounts that don't have a business yet
  useEffect(() => {
    if (!loading && !authLoading && user && businesses.length === 0 && (roles.includes("business_owner") || isStaff)) {
      setShowNew(true);
    }
  }, [loading, authLoading, user, businesses.length, roles, isStaff]);

  const updateBookingStatus = async (id: string, status: BookingRow["status"]) => {
    const { error } = await supabase.from("bookings").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(`Booking ${status}`);
    if (user) void refresh(user.id);
  };

  const bulkUpdateBookings = async (status: BookingRow["status"]) => {
    const ids = Array.from(selectedBookings);
    if (!ids.length) return toast.error("Asnjë rezervim i përzgjedhur");
    if (!confirm(`Konfirmo: ${ids.length} rezervime → ${status}?`)) return;
    const { error } = await supabase.from("bookings").update({ status }).in("id", ids);
    if (error) return toast.error(error.message);
    toast.success(`${ids.length} rezervime u përditësuan`);
    setSelectedBookings(new Set());
    if (user) void refresh(user.id);
  };

  const toggleSelected = (id: string) => {
    setSelectedBookings((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  };

  const stats = {
    total: bookings.length,
    pending: bookings.filter((b) => b.status === "pending").length,
    revenue: bookings
      .filter((b) => b.status === "approved" || b.status === "completed")
      .reduce((s, b) => s + Number(b.total_price ?? 0), 0),
    avgRating: businesses.length
      ? (businesses.reduce((s, b) => s + Number(b.rating), 0) / businesses.length).toFixed(1)
      : "—",
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-[100svh] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  // ---- Business approval gate ----
  // Personal users (no business) and staff bypass this gate.
  // Owners with at least one approved business get full access.
  // Otherwise show a professional status screen.
  const hasApproved = businesses.some((b) => b.status === "approved");
  const onlyBlocked = businesses.length > 0 && !hasApproved;
  if (onlyBlocked && !isStaff) {
    const worst =
      businesses.find((b) => b.status === "suspended") ??
      businesses.find((b) => b.status === "rejected") ??
      businesses[0];
    return (
      <BusinessGate
        status={worst.status}
        businessName={worst.name}
        businessId={worst.id}
        rejectionReason={worst.rejection_reason ?? null}
        onNew={() => setShowNew(true)}
        showNew={showNew}
        user={user}
        onCreated={() => { setShowNew(false); void refresh(user!.id); }}
        onClose={() => setShowNew(false)}
      />
    );
  }

  return (
    <div className="min-h-[100dvh] bg-background pb-6">
      <div className="max-w-[480px] mx-auto">
        {/* HERO HEADER — Wolt style */}
        <header className="sticky top-0 z-20 glass border-b border-border/60">
          <div className="px-5 pb-2 app-safe-top-tight">
            <div className="flex items-center gap-3">
              <Link to="/profile" className="p-2 -ml-2 rounded-full hover:bg-secondary press-scale">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary/80">Paneli i Biznesit</p>
                <h1 className="text-[19px] font-extrabold leading-tight tracking-tight truncate" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                  {businesses[0]?.name ?? "Mirësevjen 👋"}
                </h1>
              </div>
              <button
                onClick={() => setShowNew(true)}
                className="h-10 px-3.5 rounded-full bg-primary text-primary-foreground shadow-glow press-scale flex items-center gap-1.5 text-xs font-extrabold"
              >
                <Plus className="w-4 h-4" /> Biznes
              </button>
            </div>
          </div>

          {/* Capsule tabs */}
          <div className="flex gap-1.5 px-5 pb-3 overflow-x-auto scrollbar-hide">
            {(["overview", "calendar", "bookings", "customers", "services", "analytics", "team", "coupons", "reports"] as const).map((t) => {
              const labelMap: Record<typeof t, string> = {
                overview: "Përmbledhje",
                calendar: "Kalendar",
                bookings: "Rezervime",
                customers: "Klientët",
                services: "Shërbime",
                analytics: "Analitika",
                team: "Ekipi",
                coupons: "Kuponat",
                reports: "Raporte PDF",
              } as const;
              const active = tab === t;
              return (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`shrink-0 px-4 text-[12px] font-extrabold h-9 rounded-full transition press-scale ${
                    active
                      ? "bg-foreground text-background shadow-pop"
                      : "bg-secondary text-secondary-foreground hover:bg-secondary/70"
                  }`}
                >
                  {labelMap[t]}
                </button>
              );
            })}
          </div>
        </header>

        {/* OVERVIEW */}
        {tab === "overview" && (
          <div className="px-5 pt-5 space-y-6 pop-in">
            {/* Hero KPI card */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-hero text-primary-foreground p-5 shadow-glow">
              <div className="absolute inset-0 bg-gradient-mesh opacity-60 pointer-events-none" />
              <div className="relative">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-80">Të ardhura totale</p>
                <p className="text-4xl font-extrabold tracking-tight mt-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                  {formatMKD(stats.revenue, 0)}
                </p>
                <div className="mt-4 flex items-center gap-4 text-[11px]">
                  <div className="flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 fill-current text-[oklch(0.95_0.14_85)]" />
                    <span className="font-extrabold">{stats.avgRating}</span>
                    <span className="opacity-75">vlerësim</span>
                  </div>
                  <span className="opacity-30">·</span>
                  <span className="opacity-90"><b className="font-extrabold">{stats.total}</b> rezervime</span>
                </div>
              </div>
            </div>

            {/* Mini KPI grid */}
            <div className="grid grid-cols-3 gap-2.5">
              <MiniStat icon={Hourglass} value={stats.pending} label="Në pritje" tone="warning" />
              <MiniStat icon={Calendar} value={bookings.filter((b) => b.booking_date === new Date().toISOString().slice(0, 10)).length} label="Sot" tone="primary" />
              <MiniStat icon={Users} value={services.length} label="Shërbime" tone="muted" />
            </div>

            <section>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-muted-foreground">Bizneset e mia · {businesses.length}</h3>
                <button onClick={() => setShowNew(true)} className="text-xs font-extrabold text-primary press-scale">+ Shto</button>
              </div>
              {businesses.length === 0 ? (
                <EmptyCard
                  icon={Building2}
                  title="Asnjë biznes ende"
                  hint="Krijo listingun e parë për të filluar marrjen e rezervimeve."
                  cta="Krijo biznes"
                  onClick={() => setShowNew(true)}
                />
              ) : (
                <div className="space-y-3">
                  {businesses.map((b) => (
                    <div key={b.id} className="bg-card border border-border/70 rounded-3xl overflow-hidden shadow-card press-scale">
                      <div className="relative aspect-[16/8] bg-secondary">
                        {b.cover_url ? (
                          <img src={b.cover_url} alt={b.name} className="w-full h-full object-cover object-top" loading="lazy" />
                        ) : (
                          <div className="w-full h-full bg-gradient-mesh flex items-center justify-center">
                            <Building2 className="w-10 h-10 text-primary/40" />
                          </div>
                        )}
                        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 to-transparent" />
                        <div className="absolute top-3 right-3 flex gap-1.5">
                          {b.is_vip && <span className="text-[9px] font-extrabold uppercase px-2 py-1 rounded-full bg-gradient-vip text-white shadow-pop">VIP</span>}
                          <StatusBadge status={b.status} />
                        </div>
                        <div className="absolute bottom-3 left-3 right-3 text-white">
                          <p className="font-extrabold text-base leading-tight truncate drop-shadow">{b.name}</p>
                          <p className="text-[11px] opacity-90 capitalize truncate">{b.category} · {b.city}</p>
                        </div>
                      </div>
                      <div className="p-3.5">
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-3">
                          <span className="flex items-center gap-1 font-bold text-foreground">
                            <Star className="w-3 h-3 fill-[oklch(0.78_0.16_80)] text-[oklch(0.78_0.16_80)]" />
                            {Number(b.rating).toFixed(1)}
                            <span className="text-muted-foreground font-normal">({b.reviews_count})</span>
                          </span>
                          {b.is_on_holiday && (
                            <span className="text-[10px] font-bold text-orange-600 bg-orange-500/10 px-2 py-0.5 rounded-full">Pushim</span>
                          )}
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <Link
                            to="/manage/$id"
                            params={{ id: b.id }}
                            className="h-11 rounded-2xl bg-primary text-primary-foreground text-sm font-extrabold flex items-center justify-center gap-2 press-scale col-span-3 shadow-glow"
                          >
                            <Calendar className="w-4 h-4" /> Hap panelin e menaxhimit
                          </Link>
                          <button
                            onClick={() => setEditBiz(b)}
                            className="h-10 rounded-2xl bg-secondary text-secondary-foreground text-xs font-extrabold flex items-center justify-center gap-1.5 press-scale hover:bg-secondary/70"
                          >
                            <Pencil className="w-3.5 h-3.5" /> Modifiko
                          </button>
                          <button
                            onClick={() => setOpsBiz(b)}
                            className="col-span-2 h-10 rounded-2xl bg-foreground text-background text-xs font-extrabold flex items-center justify-center gap-1.5 press-scale"
                          >
                            <Wrench className="w-3.5 h-3.5" /> Operacione
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* CALENDAR */}
        {tab === "calendar" && (
          <div className="px-5 pt-4">
            <BookingCalendar
              bookings={bookings as any}
              onChanged={() => user && void refresh(user.id)}
              staff={staffList.map((s) => ({ id: s.id, full_name: s.full_name }))}
            />
          </div>
        )}

        {/* ANALYTICS */}
        {tab === "analytics" && (
          <div className="px-5 pt-4">
            <BusinessAnalytics bookings={bookings as any} services={services as any} />
          </div>
        )}

        {/* BOOKINGS */}
        {tab === "bookings" && (
          <div className="px-5 pt-4 space-y-3">
            {bookings.length > 0 && (
              <div className="flex items-center justify-end">
                <button
                  onClick={() => exportBookingsCSV(bookings, businesses, services)}
                  className="text-[11px] font-extrabold text-primary flex items-center gap-1 press-scale"
                >
                  <Download className="w-3 h-3" /> Eksporto CSV
                </button>
              </div>
            )}
            {selectedBookings.size > 0 && (
              <div className="sticky top-[100px] z-10 bg-foreground text-background rounded-2xl p-2.5 shadow-pop flex items-center gap-2 pop-in">
                <span className="text-xs font-extrabold flex-1">{selectedBookings.size} të zgjedhura</span>
                <button onClick={() => bulkUpdateBookings("approved")} className="text-[10px] font-extrabold px-2.5 py-1.5 rounded-lg bg-emerald-500 press-scale">Aprovo</button>
                <button onClick={() => bulkUpdateBookings("completed")} className="text-[10px] font-extrabold px-2.5 py-1.5 rounded-lg bg-primary press-scale">Përfundo</button>
                <button onClick={() => bulkUpdateBookings("cancelled")} className="text-[10px] font-extrabold px-2.5 py-1.5 rounded-lg bg-rose-500 press-scale">Anulo</button>
                <button onClick={() => setSelectedBookings(new Set())} className="text-[10px] font-extrabold px-2 py-1.5 rounded-lg bg-background/20 press-scale">✕</button>
              </div>
            )}
            <ProfessionalBookingsList
              bookings={bookingClients}
              showBusiness={businesses.length > 1}
              businessName={(bid) => businesses.find((x) => x.id === bid)?.name}
              serviceName={(sid) => services.find((x) => x.id === sid)?.name}
              selected={selectedBookings}
              onToggleSelect={(id) => toggleSelected(id)}
              onStatusChange={(id, status) => void updateBookingStatus(id, status as BookingRow["status"])}
              emptyTitle="Asnjë rezervim ende"
              emptyHint="Kur klientët rezervojnë, shfaqen këtu me emër dhe telefon."
            />
          </div>
        )}

        {/* CUSTOMERS */}
        {tab === "customers" && (
          <CustomersPanel businessIds={businesses.map((b) => b.id)} />
        )}

        {/* SERVICES */}
        {tab === "services" && (
          <ServicesPanel
            businesses={businesses}
            services={services}
            onChange={() => user && refresh(user.id)}
          />
        )}

        {/* TEAM */}
        {tab === "team" && (
          <div className="space-y-6">
            <TeamPanel businesses={businesses.map((b) => ({ id: b.id, name: b.name }))} />
            {businesses[0] && (
              <div className="px-5">
                <BusinessStaffManager businessId={businesses[0].id} />
              </div>
            )}
          </div>
        )}

        {/* COUPONS */}
        {tab === "coupons" && (
          <div className="px-5 pt-4 space-y-4">
            <CouponScanner businessId={businesses[0]?.id ?? ""} />
            <CouponManager businesses={businesses.map((b) => ({ id: b.id, name: b.name }))} />
          </div>
        )}

        {/* REPORTS */}
        {tab === "reports" && businesses[0] && (
          <div className="px-5 pt-4">
            <BusinessPdfExports businessId={businesses[0].id} businessName={businesses[0].name} />
          </div>
        )}
      </div>

      {showNew && user && (
        <NewBusinessSheet
          onClose={() => setShowNew(false)}
          onCreated={() => { setShowNew(false); void refresh(user.id); }}
          ownerId={user.id}
          mandatory={businesses.length === 0 && (roles.includes("business_owner") || isStaff)}
          isStaff={isStaff}
        />
      )}
      {editBiz && user && (
        <EditBusinessSheet
          biz={editBiz}
          ownerId={user.id}
          onClose={() => setEditBiz(null)}
          onSaved={() => { setEditBiz(null); void refresh(user.id); }}
        />
      )}
      {opsBiz && (
        <BusinessOpsSheet
          businessId={opsBiz.id}
          businessName={opsBiz.name}
          onClose={() => setOpsBiz(null)}
        />
      )}
    </div>
  );
}

function Stat({ icon: Icon, label, value, accent }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; accent?: boolean }) {
  return (
    <div className={`rounded-2xl p-4 border shadow-soft ${accent ? "bg-primary/10 border-primary/30" : "bg-card border-border"}`}>
      <Icon className="w-4 h-4 text-primary mb-2" />
      <p className="text-lg font-extrabold leading-none">{value}</p>
      <p className="text-[11px] text-muted-foreground mt-1">{label}</p>
    </div>
  );
}

function MiniStat({
  icon: Icon, value, label, tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  value: number | string;
  label: string;
  tone: "primary" | "warning" | "muted";
}) {
  const toneMap: Record<string, string> = {
    primary: "bg-primary-soft text-primary border-primary/20",
    warning: "bg-[oklch(0.97_0.05_85)] text-[oklch(0.55_0.16_80)] border-[oklch(0.86_0.12_85)]/40",
    muted: "bg-card text-foreground border-border",
  };
  return (
    <div className={`rounded-2xl p-3 border shadow-card ${toneMap[tone]}`}>
      <Icon className="w-3.5 h-3.5 mb-1.5 opacity-80" />
      <p className="text-xl font-extrabold leading-none tracking-tight" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{value}</p>
      <p className="text-[10px] font-bold uppercase tracking-wider opacity-70 mt-1">{label}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    approved: "bg-[oklch(0.7_0.15_150)]/15 text-[oklch(0.45_0.15_150)]",
    pending: "bg-[oklch(0.78_0.16_80)]/20 text-[oklch(0.55_0.16_80)]",
    rejected: "bg-destructive/15 text-destructive",
    completed: "bg-primary/15 text-primary",
    cancelled: "bg-muted text-muted-foreground",
    suspended: "bg-destructive/15 text-destructive",
  };
  return (
    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full whitespace-nowrap ${map[status] ?? "bg-muted text-muted-foreground"}`}>
      {status}
    </span>
  );
}

function EmptyCard({ icon: Icon, title, hint, cta, onClick }: { icon: React.ComponentType<{ className?: string }>; title: string; hint: string; cta?: string; onClick?: () => void }) {
  return (
    <div className="bg-card border border-dashed border-border rounded-2xl p-6 text-center">
      <Icon className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
      <p className="font-bold text-sm">{title}</p>
      <p className="text-xs text-muted-foreground mt-1">{hint}</p>
      {cta && (
        <button onClick={onClick} className="mt-4 px-4 py-2 rounded-full bg-primary text-primary-foreground text-xs font-bold">
          {cta}
        </button>
      )}
    </div>
  );
}

function exportBookingsCSV(bookings: BookingRow[], businesses: Biz[], services: ServiceRow[]) {
  if (!bookings.length) { toast.error("Asnjë rezervim për të eksportuar"); return; }
  const header = ["id", "date", "time", "status", "business", "service", "price", "notes"];
  const escape = (v: string | number | null | undefined) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = bookings.map((b) => {
    const biz = businesses.find((x) => x.id === b.business_id);
    const svc = services.find((x) => x.id === b.service_id);
    return [b.id, b.booking_date, b.booking_time, b.status, biz?.name, svc?.name, b.total_price, b.notes].map(escape).join(",");
  });
  const csv = [header.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `upio-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast.success(`U eksportuan ${bookings.length} rezervime`);
}

function CustomersPanel({ businessIds }: { businessIds: string[] }) {
  const [customers, setCustomers] = useState<Array<{ user_id: string; full_name: string | null; phone: string | null; total_bookings: number; completed: number; cancelled: number; revenue: number; last_booking: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  useEffect(() => {
    if (!businessIds.length) { setLoading(false); return; }
    void (async () => {
      setLoading(true);
      const { data: bks } = await supabase
        .from("bookings")
        .select("user_id,status,total_price,booking_date")
        .in("business_id", businessIds)
        .order("booking_date", { ascending: false });
      if (!bks?.length) { setCustomers([]); setLoading(false); return; }
      const userIds = Array.from(new Set(bks.map((b: any) => b.user_id)));
      const { data: profs } = await supabase
        .from("profiles")
        .select("id,full_name,phone")
        .in("id", userIds);
      const profMap = new Map((profs ?? []).map((p: any) => [p.id, p]));
      const grouped = new Map<string, { full_name: string | null; phone: string | null; total_bookings: number; completed: number; cancelled: number; revenue: number; last_booking: string }>();
      bks.forEach((b: any) => {
        const cur = grouped.get(b.user_id) ?? {
          full_name: profMap.get(b.user_id)?.full_name ?? null,
          phone: profMap.get(b.user_id)?.phone ?? null,
          total_bookings: 0, completed: 0, cancelled: 0, revenue: 0, last_booking: b.booking_date,
        };
        cur.total_bookings += 1;
        if (b.status === "completed") { cur.completed += 1; cur.revenue += Number(b.total_price ?? 0); }
        if (b.status === "cancelled" || b.status === "no_show") cur.cancelled += 1;
        if (b.booking_date > cur.last_booking) cur.last_booking = b.booking_date;
        grouped.set(b.user_id, cur);
      });
      const arr = Array.from(grouped.entries()).map(([user_id, v]) => ({ user_id, ...v }))
        .sort((a, b) => b.total_bookings - a.total_bookings);
      setCustomers(arr);
      setLoading(false);
    })();
  }, [businessIds.join(",")]);

  const filtered = customers.filter((c) =>
    !q || c.full_name?.toLowerCase().includes(q.toLowerCase()) || c.phone?.includes(q)
  );

  if (!businessIds.length) {
    return <div className="px-5 pt-4"><EmptyCard icon={Users} title="Krijo një biznes së pari" hint="Klientët shfaqen kur të kesh rezervime." /></div>;
  }

  if (loading) {
    return <div className="px-5 pt-8 text-center"><Loader2 className="w-5 h-5 animate-spin text-primary mx-auto" /></div>;
  }

  return (
    <div className="px-5 pt-4 space-y-3">
      <div className="bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 rounded-2xl p-4">
        <div className="flex items-center gap-2">
          <UserCircle2 className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-extrabold">Baza e klientëve · {customers.length}</h3>
        </div>
        <p className="text-[11px] text-muted-foreground mt-1">Klientët unik që kanë rezervuar nga ti, sortuar nga më aktivët.</p>
      </div>
      <label className="flex items-center gap-2 h-11 px-3 rounded-2xl bg-card border border-border">
        <Users className="w-4 h-4 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kërko emër ose telefon…" className="flex-1 bg-transparent outline-none text-sm" />
      </label>
      {filtered.length === 0 ? (
        <EmptyCard icon={Users} title={q ? "Asnjë rezultat" : "Asnjë klient ende"} hint={q ? "Provo një kërkim tjetër." : "Klientët shfaqen sapo të kenë rezervime."} />
      ) : (
        filtered.map((c) => (
          <div key={c.user_id} className="bg-card border border-border rounded-2xl p-3.5 shadow-soft">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-full bg-gradient-primary text-primary-foreground font-extrabold flex items-center justify-center shrink-0">
                {(c.full_name || "?").charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-extrabold text-sm truncate">{c.full_name || "Pa emër"}</p>
                {c.phone && (
                  <a href={`tel:${c.phone}`} className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                    <PhoneIcon className="w-3 h-3" /> {c.phone}
                  </a>
                )}
                <p className="text-[10px] text-muted-foreground mt-1">Rezervimi i fundit: {new Date(c.last_booking).toLocaleDateString("sq-AL")}</p>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-1.5 mt-3">
              <div className="text-center bg-secondary rounded-lg py-1.5">
                <p className="text-sm font-extrabold">{c.total_bookings}</p>
                <p className="text-[9px] text-muted-foreground font-bold uppercase">Total</p>
              </div>
              <div className="text-center bg-emerald-500/10 rounded-lg py-1.5">
                <p className="text-sm font-extrabold text-emerald-700">{c.completed}</p>
                <p className="text-[9px] text-muted-foreground font-bold uppercase">Të mbara</p>
              </div>
              <div className="text-center bg-rose-500/10 rounded-lg py-1.5">
                <p className="text-sm font-extrabold text-rose-700">{c.cancelled}</p>
                <p className="text-[9px] text-muted-foreground font-bold uppercase">Anulime</p>
              </div>
              <div className="text-center bg-primary/10 rounded-lg py-1.5">
                <p className="text-sm font-extrabold text-primary">{c.revenue.toFixed(0)}</p>
                <p className="text-[9px] text-muted-foreground font-bold uppercase">MKD</p>
              </div>
            </div>
          </div>
        ))
      )}
      <div className="text-[10px] text-muted-foreground text-center pt-2">
        <Mail className="w-3 h-3 inline mr-1" /> Mund të kontaktosh klientët direkt nga inbox-i.
      </div>
    </div>
  );
}

function ServicesPanel({ businesses, services, onChange }: { businesses: Biz[]; services: ServiceRow[]; onChange: () => void }) {
  const [bizId, setBizId] = useState<string>(businesses[0]?.id ?? "");
  const [name, setName] = useState("");
  const [duration, setDuration] = useState(30);
  const [price, setPrice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (!bizId && businesses[0]) setBizId(businesses[0].id); }, [businesses, bizId]);

  const add = async () => {
    if (!bizId || !name.trim()) return toast.error("Pick a business and enter a name");
    setBusy(true);
    const priceVal = price.trim() === "" ? null : Number(price);
    if (priceVal !== null && (Number.isNaN(priceVal) || priceVal < 0)) {
      return toast.error("Çmimi nuk është valid");
    }
    const { error } = await supabase.from("services").insert({
      business_id: bizId, name: name.trim(), duration_minutes: duration, price: priceVal,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    setName("");
    toast.success("Service added");
    onChange();
  };

  const toggle = async (s: ServiceRow) => {
    const { error } = await supabase.from("services").update({ is_active: !s.is_active }).eq("id", s.id);
    if (error) return toast.error(error.message);
    onChange();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("services").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Removed");
    onChange();
  };

  if (businesses.length === 0) {
    return <div className="px-5 pt-4"><EmptyCard icon={SettingsIcon} title="Create a business first" hint="Services belong to a business listing." /></div>;
  }

  return (
    <div className="px-5 pt-4 space-y-4">
      <div className="bg-card border border-border rounded-2xl p-4 shadow-soft space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Add service</p>
        <select value={bizId} onChange={(e) => setBizId(e.target.value)} className="w-full h-11 px-3 rounded-xl bg-background border border-border text-sm">
          {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Service name" className="w-full h-11 px-3 rounded-xl bg-background border border-border text-sm" />
        <div className="grid grid-cols-2 gap-2">
          <input type="number" value={duration} onChange={(e) => setDuration(Number(e.target.value))} placeholder="Minutes" className="h-11 px-3 rounded-xl bg-background border border-border text-sm" />
          <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Çmimi (MKD) — bosh = opsional" className="h-11 px-3 rounded-xl bg-background border border-border text-sm" />
        </div>
        <button onClick={add} disabled={busy} className="w-full h-11 rounded-xl bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60">
          {busy && <Loader2 className="w-4 h-4 animate-spin" />} Add service
        </button>
      </div>

      {services.length === 0 ? (
        <EmptyCard icon={SettingsIcon} title="No services yet" hint="Add your first service above." />
      ) : (
        <div className="space-y-2">
          {services.map((s) => {
            const biz = businesses.find((b) => b.id === s.business_id);
            return (
              <div key={s.id} className="bg-card border border-border rounded-2xl p-4 shadow-soft">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-sm truncate">{s.name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {biz?.name} · {s.duration_minutes} min · {s.price != null && Number(s.price) > 0 ? formatMKD(Number(s.price)) : "Pa çmim"}
                    </p>
                  </div>
                  <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-full ${s.is_active ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>
                    {s.is_active ? "Active" : "Off"}
                  </span>
                </div>
                <div className="flex gap-2 mt-3">
                  <button onClick={() => toggle(s)} className="flex-1 py-2 rounded-xl bg-secondary text-secondary-foreground text-xs font-bold">
                    {s.is_active ? "Disable" : "Enable"}
                  </button>
                  <button onClick={() => remove(s.id)} className="flex-1 py-2 rounded-xl bg-destructive/10 text-destructive text-xs font-bold">
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const CATEGORIES = ["barber", "salon", "dentist", "clinic", "restaurant", "hotel", "fitness", "car", "phone", "spa"];

function NewBusinessSheet({ onClose, onCreated, ownerId, mandatory = false, isStaff = false }: { onClose: () => void; onCreated: () => void; ownerId: string; mandatory?: boolean; isStaff?: boolean }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("barber");
  const [city, setCity] = useState(DEFAULT_MK_CITY);
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!name.trim()) return toast.error("Emri i biznesit është i detyrueshëm");
    if (!city.trim()) return toast.error("Qyteti është i detyrueshëm");
    if (!phone.trim()) return toast.error("Telefoni është i detyrueshëm");

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") + "-" + Math.random().toString(36).slice(2, 6);
    const status = isStaff ? "approved" as const : "pending" as const;
    const localRecord = {
      id: `local-${Date.now()}`,
      owner_id: ownerId,
      name: name.trim(),
      category,
      city,
      address,
      phone,
      description,
      slug,
      status,
      is_vip: false,
      rating: 0,
      reviews_count: 0,
      created_at: new Date().toISOString(),
      license_expires_at: null,
      verified_tier: null,
      verified: false,
      badges: [],
      cover_url: null,
      createdInApp: true,
    };

    setBusy(true);
    try {
      const { data, error } = await supabase
        .from("businesses")
        .insert({
          owner_id: ownerId,
          name: name.trim(),
          category,
          city,
          address,
          phone,
          description,
          slug,
          status,
        })
        .select("id")
        .maybeSingle();

      if (error) throw error;

      upsertLocalBusiness({ ...localRecord, id: data?.id ?? localRecord.id });
      toast.success(isStaff ? "Biznesi u krijua me sukses dhe u publikua menjëherë ✨" : "Biznesi u dërgua për aprovim ✨");
      onCreated();
    } catch (error: any) {
      upsertLocalBusiness(localRecord);
      toast.warning("Biznesi u ruajt lokalisht për testim; DB do të sinkronizohet kur të jetë e mundur.");
      onCreated();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end justify-center" onClick={mandatory ? undefined : onClose}>
      <div className="w-full max-w-[480px] bg-background rounded-t-3xl p-5 max-h-[92svh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="w-12 h-1 bg-border rounded-full mx-auto mb-4" />
        <h2 className="text-xl font-extrabold mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
          {mandatory ? "Regjistro biznesin tënd 🚀" : "Biznes i ri"}
        </h2>
        <p className="text-xs text-muted-foreground mb-4">
          {mandatory
            ? (isStaff ? "Plotëso të dhënat bazë dhe krijo biznesin menjëherë, pa pritje për aprovimin." : "Plotëso info-t bazike. Pjesët e tjera mund t'i shtosh më vonë nga paneli.")
            : (isStaff ? "Krijo biznesin direkt dhe publikohu menjëherë." : "Plotëso të dhënat për të dërguar biznesin për aprovim.")}
        </p>
        <div className="space-y-3">
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5 block">Emri i biznesit <span className="text-destructive">*</span></label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="P.sh. Salloni Bella" className="w-full h-12 px-3.5 rounded-xl bg-card border border-border text-sm" />
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5 block">Kategoria <span className="text-destructive">*</span></label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full h-12 px-3.5 rounded-xl bg-card border border-border text-sm capitalize">
              {CATEGORIES.map((c) => <option key={c} value={c} className="capitalize">{c}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5 block">Qyteti <span className="text-destructive">*</span></label>
              <select value={city} onChange={(e) => setCity(e.target.value)} className="w-full h-12 px-3.5 rounded-xl bg-card border border-border text-sm">
                {NORTH_MACEDONIA_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5 block">Telefoni <span className="text-destructive">*</span></label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+389…" className="w-full h-12 px-3.5 rounded-xl bg-card border border-border text-sm" />
            </div>
          </div>
          <div className="pt-3 mt-2 border-t border-border/60">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Opsionale (mund t'i shtosh më vonë)</p>
            <div className="space-y-2">
              <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Adresa" className="w-full h-11 px-3 rounded-xl bg-card border border-border text-sm" />
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Përshkrim i shkurtër" rows={2} className="w-full px-3 py-2.5 rounded-xl bg-card border border-border text-sm" />
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground bg-primary/5 border border-primary/20 rounded-xl p-3">
            ℹ️ Biznesi shqyrtohet nga administratori para se të bëhet publik.
          </p>
          <div className="flex gap-2 pt-2">
            {!mandatory && (
              <button onClick={onClose} className="flex-1 h-12 rounded-xl bg-secondary text-secondary-foreground text-sm font-bold">Anulo</button>
            )}
            <button onClick={submit} disabled={busy} className={`${mandatory ? "w-full" : "flex-1"} h-12 rounded-xl bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60 shadow-glow`}>
              {busy && <Loader2 className="w-4 h-4 animate-spin" />} {isStaff ? "Krijo biznesin" : "Dërgo për aprovim"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function BusinessGate({
  status, businessName, businessId, rejectionReason, onNew, showNew, user, onCreated, onClose,
}: {
  status: string; businessName: string; businessId: string; rejectionReason: string | null;
  onNew: () => void; showNew: boolean;
  user: { id: string } | null; onCreated: () => void; onClose: () => void;
}) {
  const [history, setHistory] = useState<Array<{ id: string; action: string; reason: string | null; created_at: string }>>([]);
  useEffect(() => {
    void (async () => {
      const { data } = await supabase
        .from("business_audit_log" as never)
        .select("id,action,reason,created_at")
        .eq("business_id", businessId)
        .order("created_at", { ascending: false })
        .limit(10);
      setHistory((data ?? []) as Array<{ id: string; action: string; reason: string | null; created_at: string }>);
    })();
  }, [businessId]);

  const map: Record<string, { Icon: React.ComponentType<{ className?: string }>; title: string; message: string; tone: string }> = {
    pending: {
      Icon: Hourglass,
      title: "Profili juaj është në pritje të aprovimit",
      message: "Profili juaj i biznesit po pret aprovimin nga administratori. Do të njoftoheni sapo llogaria juaj të aprovohet.",
      tone: "from-primary/15 to-primary/5 border-primary/30 text-primary",
    },
    rejected: {
      Icon: ShieldAlert,
      title: "Aplikimi u refuzua",
      message: "Aplikimi juaj për biznes u refuzua. Ju lutemi kontaktoni mbështetjen për më shumë informacion.",
      tone: "from-destructive/15 to-destructive/5 border-destructive/30 text-destructive",
    },
    suspended: {
      Icon: Ban,
      title: "Llogaria u pezullua",
      message: "Llogaria juaj e biznesit është pezulluar. Ju lutemi kontaktoni mbështetjen.",
      tone: "from-destructive/15 to-destructive/5 border-destructive/30 text-destructive",
    },
  };
  const cfg = map[status] ?? map.pending;
  const { Icon } = cfg;
  return (
    <div className="min-h-[100dvh] bg-background pb-6">
      <div className="max-w-[480px] mx-auto px-5">
        <header className="py-4 flex items-center gap-3">
          <Link to="/profile" className="p-1 -ml-1"><ArrowLeft className="w-5 h-5" /></Link>
          <h1 className="text-lg font-extrabold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Business Dashboard</h1>
        </header>

        <div className={`mt-4 rounded-3xl p-6 bg-gradient-to-br ${cfg.tone} border-2 shadow-pop pop-in`}>
          <Icon className="w-10 h-10 mb-3" />
          <p className="text-[11px] font-bold uppercase tracking-wider opacity-80">{businessName}</p>
          <h2 className="text-xl font-extrabold mt-1 leading-tight" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{cfg.title}</h2>
          <p className="text-sm mt-3 leading-relaxed text-foreground/80">{cfg.message}</p>
          {status === "rejected" && rejectionReason && (
            <div className="mt-4 bg-white/50 rounded-xl p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider opacity-70">Arsyeja</p>
              <p className="text-sm font-semibold mt-0.5">{rejectionReason}</p>
            </div>
          )}
        </div>

        <div className="mt-5 bg-card border border-border rounded-2xl p-4">
          <h3 className="text-sm font-extrabold mb-2">Çfarë të bëni më pas?</h3>
          <ul className="text-xs text-muted-foreground space-y-2">
            <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" /> Ne po e shqyrtojmë profilin tuaj.</li>
            <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" /> Pasi të aprovohet, do të keni akses të plotë në panelin e biznesit.</li>
            <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" /> Mund të shtoni edhe një tjetër biznes ndërkohë.</li>
          </ul>
          <div className="flex gap-2 mt-4">
            <button onClick={onNew} className="flex-1 h-11 rounded-xl bg-primary text-primary-foreground text-sm font-bold press-scale flex items-center justify-center gap-1">
              <Plus className="w-4 h-4" /> Aplikim i ri
            </button>
            <Link to="/profile" className="flex-1 h-11 rounded-xl bg-secondary text-secondary-foreground text-sm font-bold press-scale flex items-center justify-center">
              Profili
            </Link>
          </div>
        </div>

        {history.length > 0 && (
          <div className="mt-5 bg-card border border-border rounded-2xl p-4">
            <h3 className="text-sm font-extrabold mb-3">Historiku i veprimeve</h3>
            <ol className="space-y-2.5">
              {history.map((h) => (
                <li key={h.id} className="flex gap-3 text-xs">
                  <span className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold capitalize">{h.action}</p>
                    {h.reason && <p className="text-muted-foreground italic">"{h.reason}"</p>}
                    <p className="text-[10px] text-muted-foreground/70 mt-0.5">
                      {new Date(h.created_at).toLocaleString("sq-AL")}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}

        <p className="text-[11px] text-muted-foreground text-center mt-6">
          Mbështetje: support@upio.app
        </p>
      </div>

      {showNew && user && (
        <NewBusinessSheet onClose={onClose} onCreated={onCreated} ownerId={user.id} />
      )}
    </div>
  );
}
// silence unused-import lint for ChevronRight (kept for future use)
void ChevronRight;
void ImageIcon;

const EDIT_DAYS: Array<{ key: string; label: string }> = [
  { key: "mon", label: "Hënë" }, { key: "tue", label: "Martë" }, { key: "wed", label: "Mërkurë" },
  { key: "thu", label: "Enjte" }, { key: "fri", label: "Premte" }, { key: "sat", label: "Shtunë" }, { key: "sun", label: "Diel" },
];

const DEFAULT_HOURS: any = {
  mon:{open:"09:00",close:"18:00",closed:false},
  tue:{open:"09:00",close:"18:00",closed:false},
  wed:{open:"09:00",close:"18:00",closed:false},
  thu:{open:"09:00",close:"18:00",closed:false},
  fri:{open:"09:00",close:"18:00",closed:false},
  sat:{open:"10:00",close:"16:00",closed:false},
  sun:{open:"00:00",close:"00:00",closed:true},
};

function readImageDims(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve({ width: img.naturalWidth, height: img.naturalHeight }); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("invalid image")); };
    img.src = url;
  });
}

function EditBusinessSheet({ biz, ownerId, onClose, onSaved }: { biz: Biz; ownerId: string; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(biz.name);
  const [city, setCity] = useState(biz.city);
  const [address, setAddress] = useState(biz.address ?? "");
  const [phone, setPhone] = useState(biz.phone ?? "");
  const [description, setDescription] = useState(biz.description ?? "");
  const [coverUrl, setCoverUrl] = useState<string | null>(biz.cover_url ?? null);
  const [logoUrl, setLogoUrl] = useState<string | null>(biz.logo_url ?? null);
  const [galleryUrls, setGalleryUrls] = useState<string[]>(biz.gallery_urls ?? []);
  const [hours, setHours] = useState<any>(biz.opening_hours ?? DEFAULT_HOURS);
  const [onHoliday, setOnHoliday] = useState<boolean>(biz.is_on_holiday ?? false);
  const [holidayUntil, setHolidayUntil] = useState<string>(biz.holiday_until ? biz.holiday_until.slice(0, 10) : "");
  const [instant, setInstant] = useState<boolean>(biz.instant_approval ?? false);
  const [cancelWindow, setCancelWindow] = useState<number>(biz.cancellation_window_hours ?? 24);
  const [loyaltyOn, setLoyaltyOn] = useState<boolean>(biz.loyalty_enabled ?? false);
  const [loyaltyRate, setLoyaltyRate] = useState<number>(Number(biz.loyalty_rate ?? 5));
  const [showPrices, setShowPrices] = useState<boolean>(biz.show_service_prices !== false);
  const [showDuration, setShowDuration] = useState<boolean>(biz.show_service_duration !== false);
  const [showWorkers, setShowWorkers] = useState<boolean>(biz.show_service_workers !== false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const logoRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [logoCropFile, setLogoCropFile] = useState<File | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const onPickFile = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) return toast.error("Foto duhet të jetë nën 5 MB");
    setUploading(true);
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${ownerId}/${biz.id}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("business-covers").upload(path, file, { upsert: true, contentType: file.type });
    if (error) { setUploading(false); return toast.error(error.message); }
    const { data: pub } = supabase.storage.from("business-covers").getPublicUrl(path);
    setCoverUrl(pub.publicUrl);
    setUploading(false);
    toast.success("Foto u ngarkua");
  };

  const onPickLogo = async (file: File) => {
    if (!file.type.startsWith("image/")) return toast.error("Vetëm imazhe lejohen");
    if (file.size > 2 * 1024 * 1024) return toast.error("Logoja duhet të jetë nën 2 MB");
    // Validate min dimensions
    try {
      const dims = await readImageDims(file);
      if (dims.width < 200 || dims.height < 200) {
        return toast.error("Logoja duhet të jetë së paku 200×200 px");
      }
    } catch {
      return toast.error("Skedari nuk është imazh i vlefshëm");
    }
    setLogoCropFile(file);
  };

  const uploadCroppedLogo = async (blob: Blob) => {
    setUploadingLogo(true);
    const path = `${ownerId}/${biz.id}-logo-${Date.now()}.jpg`;
    const { error } = await supabase.storage.from("business-covers").upload(path, blob, { upsert: true, contentType: "image/jpeg" });
    if (error) { setUploadingLogo(false); setLogoCropFile(null); return toast.error(error.message); }
    const { data: pub } = supabase.storage.from("business-covers").getPublicUrl(path);
    setLogoUrl(pub.publicUrl + `?t=${Date.now()}`);
    setUploadingLogo(false);
    setLogoCropFile(null);
    toast.success("Logoja u ngarkua");
  };

  const onPickGallery = async (files: FileList) => {
    if (galleryUrls.length + files.length > 12) return toast.error("Maksimumi 12 foto në galeri");
    setUploadingGallery(true);
    const uploaded: string[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/")) { toast.error(`${file.name}: vetëm imazhe`); continue; }
      if (file.size > 5 * 1024 * 1024) { toast.error(`${file.name} > 5 MB, u kapërcye`); continue; }
      try {
        const dims = await readImageDims(file);
        if (dims.width < 400 || dims.height < 300) { toast.error(`${file.name}: minimum 400×300 px`); continue; }
      } catch { toast.error(`${file.name}: imazh i pavlefshëm`); continue; }
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${ownerId}/${biz.id}-gal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const { error } = await supabase.storage.from("business-covers").upload(path, file, { upsert: false, contentType: file.type });
      if (!error) {
        const { data: pub } = supabase.storage.from("business-covers").getPublicUrl(path);
        uploaded.push(pub.publicUrl);
      }
    }
    setGalleryUrls((g) => [...g, ...uploaded]);
    setUploadingGallery(false);
    if (uploaded.length) toast.success(`${uploaded.length} foto u shtuan`);
  };

  const moveGallery = (from: number, to: number) => {
    if (to < 0 || to >= galleryUrls.length) return;
    setGalleryUrls((g) => {
      const next = [...g];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  };
  const removeGalleryAt = (i: number) => setGalleryUrls((g) => g.filter((_, idx) => idx !== i));
  const setAsCover = (i: number) => {
    const url = galleryUrls[i];
    if (!url) return;
    setCoverUrl(url);
    toast.success("U vendos si foto kapaku");
  };

  const setDay = (key: string, patch: any) => setHours((h: any) => ({ ...h, [key]: { ...h[key], ...patch } }));

  const save = async () => {
    if (!name.trim()) return toast.error("Emri është i detyrueshëm");
    setBusy(true);
    const { error } = await supabase.from("businesses").update({
      name: name.trim(), city, address, phone, description,
      cover_url: coverUrl, opening_hours: hours,
      logo_url: logoUrl,
      gallery_urls: galleryUrls,
      is_on_holiday: onHoliday,
      holiday_until: onHoliday && holidayUntil ? new Date(holidayUntil).toISOString() : null,
      instant_approval: instant,
      cancellation_window_hours: Math.max(0, Math.min(168, cancelWindow)),
      loyalty_enabled: loyaltyOn,
      loyalty_rate: Math.max(0, Math.min(50, loyaltyRate)),
      show_service_prices: showPrices,
      show_service_duration: showDuration,
      show_service_workers: showWorkers,
    }).eq("id", biz.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Ndryshimet u ruajtën");
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center" onClick={onClose}>
      <div className="w-full max-w-[480px] bg-background rounded-t-3xl p-5 max-h-[92svh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="w-12 h-1 bg-border rounded-full mx-auto mb-4" />
        <h2 className="text-lg font-extrabold mb-1">Modifiko biznesin</h2>
        <p className="text-xs text-muted-foreground mb-4">Përditëso info, foton dhe orarin e punës.</p>

        {/* Cover */}
        <div className="mb-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Foto kapaku</p>
          <div className="aspect-[16/9] rounded-2xl overflow-hidden bg-muted border border-border relative">
            {coverUrl ? (
              <img src={coverUrl} alt="cover" className="w-full h-full object-cover object-top" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">Pa foto</div>
            )}
            {uploading && <div className="absolute inset-0 bg-black/40 flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-white" /></div>}
          </div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && onPickFile(e.target.files[0])} />
          <div className="flex gap-2 mt-2">
            <button onClick={() => fileRef.current?.click()} className="flex-1 h-10 rounded-xl bg-secondary text-secondary-foreground text-xs font-bold">
              {coverUrl ? "Ndrysho foton" : "Ngarko foto"}
            </button>
            {coverUrl && (
              <button onClick={() => setCoverUrl(null)} className="h-10 px-3 rounded-xl bg-destructive/10 text-destructive text-xs font-bold">Hiq</button>
            )}
          </div>
        </div>

        {/* Logo */}
        <div className="mb-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Logo</p>
          <div className="flex items-center gap-3">
            <div className="w-20 h-20 rounded-2xl overflow-hidden bg-muted border border-border relative shrink-0">
              {logoUrl ? (
                <img src={logoUrl} alt="logo" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground text-[10px]">Pa logo</div>
              )}
              {uploadingLogo && <div className="absolute inset-0 bg-black/40 flex items-center justify-center"><Loader2 className="w-5 h-5 animate-spin text-white" /></div>}
            </div>
            <input ref={logoRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && onPickLogo(e.target.files[0])} />
            <div className="flex-1 flex flex-col gap-2">
              <button onClick={() => logoRef.current?.click()} className="h-9 rounded-xl bg-secondary text-secondary-foreground text-xs font-bold">
                {logoUrl ? "Ndrysho logon" : "Ngarko logon"}
              </button>
              {logoUrl && (
                <button onClick={() => setLogoUrl(null)} className="h-9 rounded-xl bg-destructive/10 text-destructive text-xs font-bold">Hiq logon</button>
              )}
            </div>
          </div>
        </div>

        {/* Galeria */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Galeria · {galleryUrls.length}/12</p>
            <button onClick={() => galleryRef.current?.click()} disabled={uploadingGallery || galleryUrls.length >= 12}
              className="text-[11px] font-bold text-primary disabled:opacity-40 flex items-center gap-1">
              {uploadingGallery ? <Loader2 className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />}
              Shto foto
            </button>
          </div>
          <input ref={galleryRef} type="file" accept="image/*" multiple hidden
            onChange={(e) => e.target.files && e.target.files.length > 0 && onPickGallery(e.target.files)} />
          {galleryUrls.length === 0 ? (
            <div className="aspect-[16/6] rounded-2xl border-2 border-dashed border-border flex items-center justify-center text-[11px] text-muted-foreground">
              Asnjë foto në galeri
            </div>
          ) : (
            <>
              <p className="text-[10px] text-muted-foreground mb-2">Tërhiq për të riorganizuar · foto e parë shfaqet më lart në profil</p>
              <div className="grid grid-cols-3 gap-2">
                {galleryUrls.map((url, i) => (
                  <div
                    key={url}
                    draggable
                    onDragStart={() => setDragIndex(i)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => { if (dragIndex !== null && dragIndex !== i) moveGallery(dragIndex, i); setDragIndex(null); }}
                    onDragEnd={() => setDragIndex(null)}
                    className={`relative aspect-square rounded-xl overflow-hidden border ${dragIndex === i ? "border-primary opacity-50" : "border-border"} bg-muted`}
                  >
                    <img src={url} alt={`Foto ${i + 1}`} className="w-full h-full object-cover pointer-events-none" />
                    <div className="absolute top-1 left-1 w-5 h-5 rounded-full bg-black/70 text-white text-[10px] font-bold flex items-center justify-center">{i + 1}</div>
                    <button
                      onClick={() => removeGalleryAt(i)}
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center"
                      aria-label="Hiq"
                      title="Hiq foton"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                    <div className="absolute bottom-0 inset-x-0 bg-black/60 backdrop-blur-sm flex items-center justify-between px-1 py-1">
                      <button onClick={() => moveGallery(i, i - 1)} disabled={i === 0}
                        className="w-6 h-6 rounded-md bg-white/10 text-white disabled:opacity-30 flex items-center justify-center" aria-label="Lart">
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button onClick={() => setAsCover(i)}
                        className="text-[9px] font-bold text-white px-1.5 py-0.5 rounded bg-primary/80 hover:bg-primary" title="Vendos si kapak">
                        Kapak
                      </button>
                      <button onClick={() => moveGallery(i, i + 1)} disabled={i === galleryUrls.length - 1}
                        className="w-6 h-6 rounded-md bg-white/10 text-white disabled:opacity-30 flex items-center justify-center" aria-label="Poshtë">
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 hover:opacity-60 pointer-events-none">
                      <GripVertical className="w-5 h-5 text-white" />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="space-y-3 mb-5">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Emri i biznesit" className="w-full h-11 px-3 rounded-xl bg-card border border-border text-sm" />
          <div className="grid grid-cols-2 gap-2">
            <select value={city} onChange={(e) => setCity(e.target.value)} className="h-11 px-3 rounded-xl bg-card border border-border text-sm">
              {NORTH_MACEDONIA_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Telefoni" className="h-11 px-3 rounded-xl bg-card border border-border text-sm" />
          </div>
          <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Adresa" className="w-full h-11 px-3 rounded-xl bg-card border border-border text-sm" />
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Përshkrim i shkurtër" rows={3} className="w-full px-3 py-2.5 rounded-xl bg-card border border-border text-sm" />
        </div>

        {/* Opening hours */}
        <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Orari i punës</p>
        <div className="bg-card border border-border rounded-2xl p-3 space-y-3 mb-4">
          <label className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-bold">Modaliteti pushim</p>
              <p className="text-[10px] text-muted-foreground">Bllokon rezervimet e reja deri në datë</p>
            </div>
            <input type="checkbox" checked={onHoliday} onChange={(e) => setOnHoliday(e.target.checked)} className="w-5 h-5 accent-primary" />
          </label>
          {onHoliday && (
            <input type="date" value={holidayUntil} onChange={(e) => setHolidayUntil(e.target.value)}
              min={new Date().toISOString().slice(0, 10)}
              className="w-full h-10 px-3 rounded-xl bg-background border border-border text-sm" />
          )}
          <label className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-bold">Aprovim i menjëhershëm</p>
              <p className="text-[10px] text-muted-foreground">Rezervimet konfirmohen automatikisht</p>
            </div>
            <input type="checkbox" checked={instant} onChange={(e) => setInstant(e.target.checked)} className="w-5 h-5 accent-primary" />
          </label>
          <label className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-bold">Afat anulimi (orë)</p>
              <p className="text-[10px] text-muted-foreground">Sa orë para kohës mund të anulojë klienti</p>
            </div>
            <input type="number" min={0} max={168} value={cancelWindow} onChange={(e) => setCancelWindow(Number(e.target.value))}
              className="w-20 h-10 px-3 rounded-xl bg-background border border-border text-sm font-bold text-center" />
          </label>
          <label className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-bold">Loyalty / Cashback</p>
              <p className="text-[10px] text-muted-foreground">Klientët fitojnë pikë pas çdo rezervimi të kompletuar</p>
            </div>
            <input type="checkbox" checked={loyaltyOn} onChange={(e) => setLoyaltyOn(e.target.checked)} className="w-5 h-5 accent-primary" />
          </label>
          {loyaltyOn && (
            <label className="flex items-center justify-between gap-2 pl-3 border-l-2 border-primary/30">
              <div className="min-w-0">
                <p className="text-xs font-bold">Norma cashback (%)</p>
                <p className="text-[10px] text-muted-foreground">P.sh. 5 = 5 pikë për 100 njësi</p>
              </div>
              <input type="number" min={1} max={50} step={1} value={loyaltyRate} onChange={(e) => setLoyaltyRate(Number(e.target.value))}
                className="w-20 h-10 px-3 rounded-xl bg-background border border-border text-sm font-bold text-center" />
            </label>
          )}
        </div>
        <div className="bg-card border border-border rounded-2xl p-3 space-y-2 mb-5">
          {EDIT_DAYS.map((d) => {
            const x = hours[d.key] || { open:"09:00", close:"18:00", closed:false };
            return (
              <div key={d.key} className="flex items-center gap-2">
                <span className="w-16 text-xs font-bold">{d.label}</span>
                {x.closed ? (
                  <span className="flex-1 text-xs text-muted-foreground italic">Mbyllur</span>
                ) : (
                  <>
                    <input type="time" value={x.open} onChange={(e) => setDay(d.key, { open: e.target.value })} className="flex-1 h-9 px-2 rounded-lg bg-background border border-border text-xs" />
                    <span className="text-xs text-muted-foreground">–</span>
                    <input type="time" value={x.close} onChange={(e) => setDay(d.key, { close: e.target.value })} className="flex-1 h-9 px-2 rounded-lg bg-background border border-border text-xs" />
                  </>
                )}
                <button onClick={() => setDay(d.key, { closed: !x.closed })} className={`text-[10px] font-bold px-2 py-1 rounded-md ${x.closed ? "bg-destructive/15 text-destructive" : "bg-secondary text-secondary-foreground"}`}>
                  {x.closed ? "Hap" : "Mbyll"}
                </button>
              </div>
            );
          })}
        </div>

        <div className="mb-5">
          <AmenitiesEditor businessId={biz.id} initial={biz.amenities} onSaved={onSaved} compact />
        </div>

        {/* Vizibiliteti i shërbimeve */}
        <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Çfarë shfaqet publikisht</p>
        <div className="bg-card border border-border rounded-2xl p-3 space-y-3 mb-5">
          {([
            { v: showPrices, set: setShowPrices, l: "Shfaq çmimet e shërbimeve", d: "Klientët shohin koston e secilit shërbim" },
            { v: showDuration, set: setShowDuration, l: "Shfaq kohëzgjatjen", d: "Sa minuta zgjat çdo shërbim" },
            { v: showWorkers, set: setShowWorkers, l: "Shfaq stafin", d: "Lista publike e punonjësve" },
          ] as const).map((it, i) => (
            <label key={i} className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold">{it.l}</p>
                <p className="text-[10px] text-muted-foreground">{it.d}</p>
              </div>
              <input type="checkbox" checked={it.v} onChange={(e) => it.set(e.target.checked)} className="w-5 h-5 accent-primary" />
            </label>
          ))}
        </div>

        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 h-11 rounded-xl bg-secondary text-secondary-foreground text-sm font-bold">Anulo</button>
          <button onClick={save} disabled={busy} className="flex-1 h-11 rounded-xl bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60">
            {busy && <Loader2 className="w-4 h-4 animate-spin" />} Ruaj
          </button>
        </div>
      </div>
      {logoCropFile && (
        <LogoCropModal
          file={logoCropFile}
          uploading={uploadingLogo}
          onCancel={() => setLogoCropFile(null)}
          onConfirm={uploadCroppedLogo}
        />
      )}
    </div>
  );
}

function LogoCropModal({ file, uploading, onCancel, onConfirm }: { file: File; uploading: boolean; onCancel: () => void; onConfirm: (blob: Blob) => void }) {
  const [src, setSrc] = useState<string>("");
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [imgSize, setImgSize] = useState({ w: 0, h: 0 });
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const SIZE = 256;

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    const img = new Image();
    img.onload = () => setImgSize({ w: img.naturalWidth, h: img.naturalHeight });
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const baseScale = imgSize.w && imgSize.h ? Math.max(SIZE / imgSize.w, SIZE / imgSize.h) : 1;
  const scale = baseScale * zoom;
  const drawW = imgSize.w * scale;
  const drawH = imgSize.h * scale;

  const clamp = (x: number, y: number) => ({
    x: Math.min(0, Math.max(SIZE - drawW, x)),
    y: Math.min(0, Math.max(SIZE - drawH, y)),
  });

  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const next = clamp(e.clientX - dragRef.current.x, e.clientY - dragRef.current.y);
    setOffset(next);
  };
  const onPointerUp = () => { dragRef.current = null; };

  const exportCrop = async () => {
    const out = 512;
    const canvas = document.createElement("canvas");
    canvas.width = out; canvas.height = out;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const ratio = out / SIZE;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, out, out);
      ctx.drawImage(img, offset.x * ratio, offset.y * ratio, drawW * ratio, drawH * ratio);
      canvas.toBlob((blob) => { if (blob) onConfirm(blob); }, "image/jpeg", 0.9);
    };
    img.src = src;
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4" onClick={onCancel}>
      <div className="w-full max-w-sm bg-background rounded-3xl p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 mb-3">
          <CropIcon className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-extrabold">Përshtat logon</h3>
        </div>
        <p className="text-[11px] text-muted-foreground mb-3">Tërhiq imazhin për ta pozicionuar dhe rregullo zoom-in.</p>
        <div
          className="relative mx-auto bg-muted overflow-hidden rounded-full border-2 border-primary/30 select-none touch-none"
          style={{ width: SIZE, height: SIZE }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          {src && (
            <img
              src={src}
              alt="crop"
              draggable={false}
              style={{
                position: "absolute",
                left: offset.x,
                top: offset.y,
                width: drawW,
                height: drawH,
                maxWidth: "none",
                cursor: "grab",
              }}
            />
          )}
        </div>
        <div className="mt-4 flex items-center gap-2">
          <span className="text-[10px] font-bold text-muted-foreground">Zoom</span>
          <input
            type="range" min={1} max={3} step={0.05} value={zoom}
            onChange={(e) => {
              const z = parseFloat(e.target.value);
              setZoom(z);
              // Reclamp offset for new size
              setTimeout(() => setOffset((o) => clamp(o.x, o.y)), 0);
            }}
            className="flex-1 accent-primary"
          />
          <span className="text-[10px] tabular-nums w-8 text-right">{zoom.toFixed(2)}x</span>
        </div>
        <div className="flex gap-2 mt-4">
          <button onClick={onCancel} disabled={uploading} className="flex-1 h-11 rounded-xl bg-secondary text-secondary-foreground text-sm font-bold disabled:opacity-50">Anulo</button>
          <button onClick={exportCrop} disabled={uploading || !imgSize.w} className="flex-1 h-11 rounded-xl bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CropIcon className="w-4 h-4" />}
            Ruaj logon
          </button>
        </div>
      </div>
    </div>
  );
}