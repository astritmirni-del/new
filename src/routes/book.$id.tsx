import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft, Check, Clock, CalendarDays, User, Wallet, Sparkles, ShieldCheck,
  Loader2, ChevronRight, Zap,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { MobileShell } from "@/components/upio/MobileShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { formatMKD } from "@/lib/currency";
import { BookingDatePicker, bookingFmtDate } from "@/components/upio/BookingDatePicker";
import { calcBookingDeposit } from "@/components/upio/DepositSettings";
import { canUseDatabaseBusinessId, fetchBusinessByRef } from "@/lib/fetch-business";
import { insertReservation, queueReservation, syncPendingReservations } from "@/lib/reservation-sync";

export const Route = createFileRoute("/book/$id")({
  validateSearch: (s: Record<string, unknown>): { service?: number } => ({
    service: s.service !== undefined ? Number(s.service) : undefined,
  }),
  head: () => ({ meta: [{ title: "Rezervo — UPIO" }] }),
  component: BookPage,
});

type Biz = {
  id: string; name: string; cover_url: string | null; phone: string | null;
  city: string; address: string | null; cancellation_window_hours: number;
  instant_approval: boolean;
  deposit_enabled?: boolean;
  deposit_type?: string | null;
  deposit_amount?: number | null;
  deposit_percent?: number | null;
  deposit_refundable?: boolean;
};
type Service = { id: string; name: string; duration_minutes: number; price: number | null };
type StaffRow = { id: string; full_name: string; avatar_url: string | null; rating: number };

const ALL_SLOTS = [
  "09:00","09:30","10:00","10:30","11:00","11:30","12:00","12:30",
  "13:00","13:30","14:00","14:30","15:00","15:30","16:00","16:30",
  "17:00","17:30","18:00","18:30","19:00","19:30",
];

function BookPage() {
  const { id } = Route.useParams();
  const { service: serviceIdx } = Route.useSearch();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [biz, setBiz] = useState<Biz | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [taken, setTaken] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  /** undefined = nuk është zgjedhur ende; null = rezervim pa shërbim */
  const [serviceId, setServiceId] = useState<string | null | undefined>(undefined);
  const [bookingDate, setBookingDate] = useState<Date>(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const [slot, setSlot] = useState<string | null>(null);
  const [staffId, setStaffId] = useState<string>("auto");
  const [notes, setNotes] = useState("");
  const [posting, setPosting] = useState(false);

  const servicePriceLabel = (s: Service) => {
    if (s.price == null || Number(s.price) <= 0) return "Pa çmim fiks";
    return formatMKD(Number(s.price));
  };

  useEffect(() => {
    void syncPendingReservations();
    const onOnline = () => { void syncPendingReservations(); };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, []);

  // Initial load
  useEffect(() => {
    let cancel = false;
    void (async () => {
      setLoading(true);
      setLoadError(null);
      const { data: b, error: bizErr } = await fetchBusinessByRef(id);
      if (cancel) return;
      if (bizErr) {
        setLoadError(bizErr.message);
        setBiz(null);
        setServices([]);
        setStaff([]);
        setLoading(false);
        return;
      }
      const bizId = (b as Biz | null)?.id;
      if (!bizId) {
        setBiz(null);
        setServices([]);
        setStaff([]);
        setLoading(false);
        return;
      }
      const canUseDb = canUseDatabaseBusinessId(bizId);
      const [{ data: svc }, { data: st }] = canUseDb
        ? await Promise.all([
            supabase.from("services").select("id,name,duration_minutes,price").eq("business_id", bizId).eq("is_active", true).order("price"),
            supabase.from("staff").select("id,full_name,avatar_url,rating").eq("business_id", bizId).eq("is_active", true).order("created_at"),
          ])
        : [ { data: [] as Service[], error: null }, { data: [] as StaffRow[], error: null } ];
      if (cancel) return;
      setBiz(b as Biz | null);
      const list = (svc as Service[]) || [];
      setServices(list);
      setStaff((st as StaffRow[]) || []);
      if (serviceIdx !== undefined && list[serviceIdx]) {
        setServiceId(list[serviceIdx].id);
      } else {
        setServiceId(undefined);
      }
      setLoading(false);
    })();
    return () => { cancel = true; };
  }, [id, serviceIdx]);

  // Load taken slots whenever day or staff changes
  useEffect(() => {
    if (!biz || !canUseDatabaseBusinessId(biz.id)) return;
    const date = bookingFmtDate(bookingDate);
    void (async () => {
      let q = supabase.from("bookings").select("booking_time,staff_id")
        .eq("business_id", biz.id).eq("booking_date", date)
        .in("status", ["pending", "approved"]);
      const { data } = await q;
      const set = new Set<string>();
      (data || []).forEach((row: any) => {
        if (staffId === "auto" || !row.staff_id || row.staff_id === staffId) {
          set.add(String(row.booking_time).slice(0, 5));
        }
      });
      setTaken(set);
    })();
  }, [biz, bookingDate, staffId]);

  const service = typeof serviceId === "string" ? services.find((s) => s.id === serviceId) ?? null : null;

  const totalPrice =
    service?.price != null && Number(service.price) > 0 ? Number(service.price) : null;
  const depositDue = biz ? calcBookingDeposit(biz, totalPrice) : null;

  const confirmBooking = async () => {
    if (!user) { navigate({ to: "/auth" }); return; }
    if (!biz || !slot) return;

    setPosting(true);
    const date = bookingFmtDate(bookingDate);
    const initialStatus = biz.instant_approval ? "approved" : "pending";
    const baseRow = {
      business_id: biz.id,
      user_id: user.id,
      service_id: service ? service.id : null,
      staff_id: staffId === "auto" ? null : staffId,
      booking_date: date,
      booking_time: `${slot}:00`,
      total_price: totalPrice,
      notes: notes.trim() || null,
      status: initialStatus as "approved" | "pending",
    };
    const withDeposit =
      depositDue != null && depositDue > 0
        ? {
            ...baseRow,
            deposit_amount: depositDue,
            deposit_paid: false,
            deposit_refundable: biz.deposit_refundable !== false,
            payment_status: "unpaid",
          }
        : { ...baseRow, payment_status: "unpaid" };
    let inserted: any = null;
    const insertResult = await insertReservation({
      id: `pending-booking-${Date.now()}`,
      created_at: new Date().toISOString(),
      ...withDeposit,
    } as any);

    if (!insertResult.ok) {
      queueReservation({
        business_id: biz.id,
        user_id: user.id,
        service_id: service ? service.id : null,
        staff_id: staffId === "auto" ? null : staffId,
        booking_date: date,
        booking_time: `${slot}:00`,
        total_price: totalPrice,
        notes: notes.trim() || null,
        status: initialStatus,
      });
      setPosting(false);
      toast.info("Rezervimi u ruajt për sinkronizim — do të shfaqet automatikisht sapo lidhja rikthehet.", {
        description: "Përdorimi i bazës së të dhënave vazhdon në sfond."
      });
      setTimeout(() => navigate({ to: "/bookings" }), 700);
      return;
    }

    inserted = insertResult.data;

    setPosting(false);
    toast.success(biz.instant_approval ? "Rezervimi u konfirmua! 🎉" : "Rezervimi u dërgua për aprovim", {
      description: `${biz.name} · ${bookingDate.toLocaleDateString("sq-AL",{weekday:"short",day:"numeric",month:"short"})} në ${slot}`,
    });
    // Send auto-message if configured (fire-and-forget)
    try {
      if (inserted && inserted.id) {
        void fetch("/api/booking.auto-message", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bookingId: inserted.id, userId: user.id, businessId: biz.id }),
        }).then(async (res) => {
          try {
            const json = await res.json();
            if (!res.ok || !json.success) {
              console.warn("Auto-message API warning:", json);
            }
          } catch (e) {}
        }).catch((e) => console.warn("Auto-message send failed:", e));
      }
    } catch (e) {
      console.warn("Failed to call auto-message endpoint", e);
    }
    setTimeout(() => navigate({ to: "/bookings" }), 700);
  };

  if (loading) {
    return <MobileShell><div className="p-20 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div></MobileShell>;
  }
  if (!biz) {
    return (
      <MobileShell>
        <div className="p-10 text-center space-y-2">
          <p className="font-extrabold">Biznesi nuk u gjet</p>
          <p className="text-sm text-muted-foreground">
            {loadError
              ? loadError
              : "Biznesi mund të jetë ende në pritje aprovimi ose linku është i gabuar."}
          </p>
          <Link to="/" className="text-primary font-bold inline-block mt-2">Kreu</Link>
        </div>
      </MobileShell>
    );
  }

  // If there are no published services, the flow will allow a generic reservation (service=null).

  const canNext = step === 1 ? serviceId !== undefined : step === 2 ? !!slot : true;
  const stepTitles = ["Shërbimi", "Data & Ora", "Konfirmo"] as const;

  const contentPad = step === 2 ? "pb-52" : "pb-36";

  return (
    <MobileShell hideBell hideTabBar>
      {/* Header with progress */}
      <header className="sticky top-0 z-30 glass border-b border-border/60">
        <div className="px-4 pb-2 flex items-center gap-3 app-safe-top-tight">
          <button
            onClick={() => (step > 1 ? setStep((s) => (s - 1) as 1 | 2 | 3) : navigate({ to: "/business/$id", params: { id: biz.id } }))}
            className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center shadow-card press-scale"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">Hapi {step}/3</p>
            <h1 className="text-base font-extrabold leading-tight truncate" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              {stepTitles[step - 1]}
            </h1>
          </div>
        </div>
        {/* Progress segments */}
        <div className="flex gap-1.5 px-4 pb-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className={`h-1.5 flex-1 rounded-full transition-all ${i <= step ? "bg-primary" : "bg-secondary"}`} />
          ))}
        </div>
      </header>

      {/* Sticky business chip */}
      <div className="px-4 pt-4">
        <div className="flex items-center gap-3 p-3 rounded-2xl bg-card border border-border/70 shadow-card">
          <div className="w-12 h-12 rounded-xl overflow-hidden bg-secondary shrink-0">
            {biz.cover_url ? <img src={biz.cover_url} alt={biz.name} className="w-full h-full object-cover object-top" /> :
              <div className="w-full h-full bg-gradient-mesh" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-extrabold text-sm truncate">{biz.name}</p>
            <p className="text-[11px] text-muted-foreground truncate">{biz.city}{biz.address ? ` · ${biz.address}` : ""}</p>
          </div>
          {biz.instant_approval && (
            <span className="text-[9px] font-extrabold uppercase px-2 py-1 rounded-full bg-emerald-500/15 text-emerald-700 flex items-center gap-1">
              <Zap className="w-2.5 h-2.5" /> Instant
            </span>
          )}
        </div>
      </div>

      <div className={`${contentPad} pt-4`}>
        {/* STEP 1 — Service */}
        {step === 1 && (
          <div className="px-4 space-y-2 pop-in">
            <SectionLabel icon={Sparkles}>{services.length > 0 ? "Zgjidh shërbimin (opsional)" : "Rezervim"}</SectionLabel>
            <button
              type="button"
              onClick={() => setServiceId(null)}
              className={`w-full flex items-center justify-between p-4 rounded-2xl border text-left press-scale mb-2 ${
                serviceId === null ? "border-primary bg-primary-soft shadow-pop" : "border-border bg-card shadow-card"
              }`}
            >
              <div>
                <p className="font-extrabold text-sm">Rezervim i përgjithshëm</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">Pa shërbim specifik — vetëm data dhe ora</p>
              </div>
              {serviceId === null ? (
                <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                  <Check className="w-3 h-3 text-primary-foreground" />
                </div>
              ) : (
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              )}
            </button>
            {services.map((s) => {
              const active = serviceId === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => setServiceId(s.id)}
                  className={`w-full flex items-center justify-between p-4 rounded-2xl border text-left transition press-scale ${
                    active ? "border-primary bg-primary-soft shadow-pop" : "border-border bg-card shadow-card"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-extrabold text-sm truncate">{s.name}</p>
                    <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3" /> {s.duration_minutes} min
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    <p className="font-extrabold text-base tracking-tight" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                      {servicePriceLabel(s)}
                    </p>
                    {active ? (
                      <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center"><Check className="w-3 h-3 text-primary-foreground" /></div>
                    ) : (
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* STEP 2 — Date & Time */}
        {step === 2 && (
          <div className="space-y-5 pop-in">
            <section className="px-4">
              <SectionLabel icon={CalendarDays}>Zgjidh datën</SectionLabel>
              <BookingDatePicker
                value={bookingDate}
                onChange={(d) => { setBookingDate(d); setSlot(null); }}
              />
            </section>

            {staff.length > 0 && (
              <section className="px-4">
                <SectionLabel icon={User}>Specialisti</SectionLabel>
                <div className="flex gap-2 overflow-x-auto scrollbar-hide -mx-4 px-4">
                  {[{ id: "auto", full_name: "Çdo specialist", avatar_url: null, rating: 0 } as StaffRow, ...staff].map((s) => {
                    const active = staffId === s.id;
                    return (
                      <button
                        key={s.id}
                        onClick={() => { setStaffId(s.id); setSlot(null); }}
                        className={`shrink-0 flex flex-col items-center gap-1.5 px-3 py-2.5 rounded-2xl border transition press-scale ${
                          active ? "border-primary bg-primary-soft" : "border-border bg-card"
                        }`}
                      >
                        {s.avatar_url ? (
                          <img src={s.avatar_url} alt={s.full_name} className="w-10 h-10 rounded-full object-cover" />
                        ) : (
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-extrabold text-sm ${
                            s.id === "auto" ? "bg-gradient-primary text-primary-foreground" : "bg-secondary text-foreground"
                          }`}>
                            {s.id === "auto" ? <Sparkles className="w-4 h-4" /> : s.full_name[0]}
                          </div>
                        )}
                        <p className="text-[11px] font-extrabold whitespace-nowrap">{s.full_name}</p>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            <section className="px-4">
              <SectionLabel icon={Clock}>Orari i lirë</SectionLabel>
              <div className="grid grid-cols-4 gap-2">
                {ALL_SLOTS.map((s) => {
                  const active = slot === s;
                  const isTaken = taken.has(s);
                  const now = new Date();
                  const slotDate = new Date(bookingDate);
                  const [hh, mm] = s.split(":").map(Number);
                  slotDate.setHours(hh, mm, 0, 0);
                  const isPast = slotDate < now;
                  const disabled = isTaken || isPast;
                  return (
                    <button
                      key={s}
                      onClick={() => !disabled && setSlot(s)}
                      disabled={disabled}
                      className={`py-2.5 rounded-xl text-sm font-extrabold border transition press-scale ${
                        disabled
                          ? "bg-muted/40 border-transparent text-muted-foreground/50 line-through cursor-not-allowed"
                          : active
                            ? "bg-foreground text-background border-foreground shadow-pop"
                            : "bg-card border-border hover:border-primary"
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
              {Array.from(taken).length > 0 && (
                <p className="text-[11px] text-muted-foreground mt-2 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-sm bg-muted/60 inline-block" /> Të zëna · {taken.size}
                </p>
              )}
            </section>
          </div>
        )}

        {/* STEP 3 — Confirm */}
        {step === 3 && (
          <div className="px-4 space-y-4 pop-in">
            <SectionLabel icon={ShieldCheck}>Përmbledhja</SectionLabel>
            <div className="bg-card border border-border rounded-3xl p-5 shadow-card space-y-4">
              <Row label="Shërbimi" value={service ? service.name : "Pa shërbim"} sub={service ? `${service.duration_minutes} min` : undefined} />
              <Row label="Data" value={bookingDate.toLocaleDateString("sq-AL", { weekday: "long", day: "numeric", month: "long" })} />
              <Row label="Ora" value={slot ?? "—"} />
              <Row label="Specialisti" value={staffId === "auto" ? "Çdo specialist" : staff.find((s) => s.id === staffId)?.full_name ?? "—"} />
              <div className="border-t border-dashed border-border pt-4 flex items-end justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Total</span>
                <p className="font-extrabold text-2xl tracking-tight" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                  {service ? servicePriceLabel(service) : "Sipas marrëveshjes"}
                </p>
              </div>
              {depositDue != null && depositDue > 0 && (
                <div className="flex items-end justify-between pt-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-700">Depozitë (në vend)</span>
                  <p className="font-extrabold text-lg text-amber-800">{formatMKD(depositDue)}</p>
                </div>
              )}
            </div>

            {/* Notes */}
            <div>
              <SectionLabel>Shënim për biznesin (opsional)</SectionLabel>
              <textarea
                value={notes} onChange={(e) => setNotes(e.target.value)} rows={3}
                placeholder="P.sh. preferenca, alergji, kërkesa të veçanta…"
                className="w-full px-3.5 py-3 rounded-2xl bg-card border border-border text-sm resize-none focus:border-primary focus:outline-none transition"
              />
            </div>

            {/* Payment block */}
            <div className="flex items-center gap-3 p-4 rounded-2xl border border-primary/30 bg-primary-soft">
              <div className="w-11 h-11 rounded-2xl bg-gradient-primary flex items-center justify-center shadow-glow">
                <Wallet className="w-5 h-5 text-primary-foreground" />
              </div>
              <div className="flex-1">
                <p className="font-extrabold text-sm">
                  {depositDue != null && depositDue > 0 ? `Depozitë ${formatMKD(depositDue)} + pjesa tjetër në vend` : "Para në dorë në vend"}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {depositDue != null && depositDue > 0
                    ? "Depozita konfirmon rezervimin; pagesa online vjen së shpejti."
                    : "Paguaj direkt te biznesi pas shërbimit."}
                </p>
              </div>
              <Check className="w-5 h-5 text-primary" />
            </div>

            <p className="flex items-start gap-1.5 text-[11px] text-muted-foreground px-1 leading-relaxed">
              <ShieldCheck className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
              Anulim falas deri {biz.cancellation_window_hours}h para shërbimit. {biz.instant_approval ? "Konfirmim i menjëhershëm." : "Biznesi do ta konfirmojë rezervimin tuaj."}
            </p>
          </div>
        )}
      </div>

      {/* Sticky bottom CTA */}
      <div
        className="fixed left-1/2 -translate-x-1/2 w-full max-w-[480px] px-4 z-40"
        style={{ bottom: "max(1rem, env(safe-area-inset-bottom, 0px))" }}
      >
        {step < 3 ? (
          <button
            onClick={() => canNext && setStep((s) => (s + 1) as 1 | 2 | 3)}
            disabled={!canNext}
            className="flex items-center justify-between w-full bg-foreground text-background pl-5 pr-2 py-2 rounded-full shadow-glow disabled:opacity-40 disabled:shadow-none press-scale"
          >
            <span className="font-extrabold text-sm">
              {step === 1
                ? (service ? servicePriceLabel(service) : serviceId === null ? "Pa shërbim" : "Zgjidh opsionin")
                : slot
                  ? `${slot} · ${bookingDate.toLocaleDateString("sq-AL",{day:"numeric",month:"short"})}`
                  : "Zgjidh orarin"}
            </span>
            <span className="bg-primary text-primary-foreground font-extrabold text-sm px-4 h-10 rounded-full flex items-center gap-1.5">
              Vazhdo <ChevronRight className="w-4 h-4" />
            </span>
          </button>
        ) : (
          <button
            onClick={confirmBooking}
            disabled={posting}
            className="flex items-center justify-center gap-2 w-full bg-foreground text-background font-extrabold py-4 rounded-full shadow-glow disabled:opacity-60 press-scale"
          >
            {posting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            {biz.instant_approval ? "Konfirmo rezervimin" : "Dërgo kërkesën"}
          </button>
        )}
      </div>
    </MobileShell>
  );
}

function SectionLabel({ icon: Icon, children }: { icon?: React.ComponentType<{ className?: string }>; children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-muted-foreground mb-3" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      {Icon && <Icon className="w-3.5 h-3.5 text-primary" />} {children}
    </h2>
  );
}

function Row({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground pt-0.5">{label}</span>
      <div className="text-right min-w-0">
        <p className="font-extrabold text-sm">{value}</p>
        {sub && <p className="text-[11px] text-muted-foreground">{sub}</p>}
      </div>
    </div>
  );
}
