import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useCallback, useMemo } from "react";
import {
  ArrowLeft, Loader2, Users, Calendar, Star, Clock, Save, Trash2,
  RefreshCw, CheckCircle2, XCircle, AlertTriangle, DollarSign, Building2, Edit3,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { formatMKD } from "@/lib/currency";
import { BookingCalendar, type CalendarBooking } from "@/components/upio/BookingCalendar";

export const Route = createFileRoute("/admin/staff/$id")({
  head: () => ({ meta: [{ title: "Punëtori — UPIO Admin" }] }),
  component: AdminStaffDetail,
});

type Staff = {
  id: string; business_id: string; full_name: string; role: string; bio: string | null;
  avatar_url: string | null; phone: string | null; email: string | null;
  rating: number; is_active: boolean; created_at: string;
  working_hours: Record<string, { open: string; close: string; closed: boolean }>;
};

type Booking = {
  id: string; user_id: string; business_id: string; booking_date: string; booking_time: string;
  status: CalendarBooking["status"]; total_price: number | null; notes: string | null;
  service_id: string | null; staff_id: string | null;
};

type Tab = "overview" | "bookings" | "schedule" | "edit";

const DAYS = [
  { key: "mon", label: "Hënë" }, { key: "tue", label: "Mar" }, { key: "wed", label: "Mër" },
  { key: "thu", label: "Enj" }, { key: "fri", label: "Pre" }, { key: "sat", label: "Sht" }, { key: "sun", label: "Diel" },
];

function AdminStaffDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { user, roles, loading: authLoading } = useAuth();
  const isAdmin = roles.includes("admin");
  const isModerator = roles.includes("moderator");
  const allowed = isAdmin || isModerator;

  const [tab, setTab] = useState<Tab>("overview");
  const [loading, setLoading] = useState(true);
  const [staff, setStaff] = useState<Staff | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bizName, setBizName] = useState<string>("");

  const log = useCallback(async (action: string, details: Record<string, unknown> = {}) => {
    if (!user) return;
    await supabase.from("admin_actions_log").insert([{
      admin_id: user.id, target_type: "staff", target_id: id, action, details,
    }] as never);
  }, [user, id]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const { data: s } = await supabase.from("staff").select("*").eq("id", id).maybeSingle();
      if (!s) { setStaff(null); return; }
      setStaff(s as unknown as Staff);
      const [{ data: bks }, { data: biz }] = await Promise.all([
        supabase.from("bookings").select("id,user_id,business_id,booking_date,booking_time,status,total_price,notes,service_id,staff_id").eq("staff_id", id).order("booking_date", { ascending: false }).limit(500),
        supabase.from("businesses").select("name").eq("id", (s as { business_id: string }).business_id).maybeSingle(),
      ]);
      setBookings((bks ?? []) as Booking[]);
      setBizName((biz as { name: string } | null)?.name || "");
    } catch (e) {
      console.error(e); toast.error("Gabim gjatë ngarkimit");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate({ to: "/auth" }); return; }
    if (!allowed) { toast.error("Vetëm admin/moderator"); navigate({ to: "/" }); return; }
    void loadAll();
  }, [authLoading, user, allowed, loadAll, navigate]);

  const metrics = useMemo(() => {
    const completed = bookings.filter((b) => b.status === "completed");
    const cancelled = bookings.filter((b) => b.status === "cancelled");
    const noShow = bookings.filter((b) => b.status === "no_show");
    const today = new Date().toISOString().slice(0, 10);
    const week = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
    const month = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
    return {
      total: bookings.length,
      today: bookings.filter((b) => b.booking_date === today).length,
      week: bookings.filter((b) => b.booking_date >= week).length,
      month: bookings.filter((b) => b.booking_date >= month).length,
      completed: completed.length, cancelled: cancelled.length, noShow: noShow.length,
      revenue: completed.reduce((s, b) => s + (Number(b.total_price) || 0), 0),
      conversion: bookings.length ? Math.round((completed.length / bookings.length) * 100) : 0,
    };
  }, [bookings]);

  if (authLoading || loading) {
    return <div className="min-h-screen flex items-center justify-center bg-background"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }
  if (!staff) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background">
        <p className="text-muted-foreground">Punëtori nuk u gjet</p>
        <Link to="/admin" className="text-primary underline">Kthehu te admin</Link>
      </div>
    );
  }

  const tabs: { id: Tab; label: string; icon: typeof Users }[] = [
    { id: "overview", label: "Përmbledhje", icon: Users },
    { id: "bookings", label: "Rezervime", icon: Calendar },
    { id: "schedule", label: "Orari", icon: Clock },
    { id: "edit", label: "Edito", icon: Edit3 },
  ];

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-30 bg-card/95 backdrop-blur border-b border-border">
        <div className="px-4 py-3 flex items-center gap-3">
          <Link to="/admin/business/$id" params={{ id: staff.business_id }} className="p-2 rounded-lg hover:bg-muted">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold truncate">{staff.full_name}</h1>
              {!staff.is_active && <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-muted">Joaktiv</span>}
            </div>
            <p className="text-xs text-muted-foreground truncate">
              {staff.role} · ⭐ {Number(staff.rating).toFixed(1)} ·{" "}
              <Link to="/admin/business/$id" params={{ id: staff.business_id }} className="text-primary hover:underline">{bizName}</Link>
            </p>
          </div>
          <button onClick={() => void loadAll()} className="p-2 rounded-lg hover:bg-muted"><RefreshCw className="w-4 h-4" /></button>
        </div>
        <div className="flex gap-1 px-2 pb-2 overflow-x-auto scrollbar-hide">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${tab === t.id ? "bg-primary text-primary-foreground" : "bg-muted text-foreground hover:bg-muted/70"}`}>
              <t.icon className="w-3.5 h-3.5" />{t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 space-y-4">
        {tab === "overview" && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <KPI icon={Calendar} label="Sot" value={metrics.today} color="text-blue-500" />
              <KPI icon={Calendar} label="7 ditë" value={metrics.week} color="text-indigo-500" />
              <KPI icon={Calendar} label="30 ditë" value={metrics.month} color="text-violet-500" />
              <KPI icon={Calendar} label="Total" value={metrics.total} color="text-purple-500" />
              <KPI icon={CheckCircle2} label="Përfunduar" value={metrics.completed} color="text-emerald-500" />
              <KPI icon={XCircle} label="Anuluar" value={metrics.cancelled} color="text-rose-500" />
              <KPI icon={AlertTriangle} label="No-show" value={metrics.noShow} color="text-orange-500" />
              <KPI icon={DollarSign} label="Të ardhura" value={formatMKD(metrics.revenue, 0)} color="text-emerald-600" />
            </div>
            <Card title="Detajet">
              <div className="space-y-1.5 text-sm">
                <Row label="Roli" value={staff.role} />
                <Row label="Telefon" value={staff.phone || "—"} />
                <Row label="Email" value={staff.email || "—"} />
                <Row label="Vlerësimi" value={`⭐ ${Number(staff.rating).toFixed(1)}`} />
                <Row label="Konvertim" value={`${metrics.conversion}%`} />
                <Row label="Anëtar nga" value={new Date(staff.created_at).toLocaleDateString()} />
                {staff.bio && <div><p className="text-muted-foreground text-xs mt-2">Bio</p><p className="text-xs">{staff.bio}</p></div>}
              </div>
            </Card>
            <Card title="Veprime">
              <div className="grid grid-cols-2 gap-2">
                <button onClick={async () => {
                  const { error } = await supabase.from("staff").update({ is_active: !staff.is_active }).eq("id", id);
                  if (error) return toast.error(error.message);
                  await log(staff.is_active ? "deactivate" : "activate");
                  toast.success("U përditësua"); void loadAll();
                }} className={`p-2.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 ${staff.is_active ? "bg-amber-500/10 text-amber-700" : "bg-emerald-500/10 text-emerald-700"}`}>
                  {staff.is_active ? "Çaktivizo" : "Aktivizo"}
                </button>
                <Link to="/admin/business/$id" params={{ id: staff.business_id }} className="p-2.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 bg-muted">
                  <Building2 className="w-3.5 h-3.5" /> Te biznesi
                </Link>
              </div>
            </Card>
          </>
        )}

        {tab === "bookings" && (
          <Card title={`Rezervime (${bookings.length})`}>
            <BookingCalendar
              bookings={bookings as unknown as CalendarBooking[]}
              onChanged={() => void loadAll()}
            />
          </Card>
        )}

        {tab === "schedule" && (
          <SchedulePanel staff={staff} onSaved={() => { void loadAll(); void log("schedule_update"); }} />
        )}

        {tab === "edit" && (
          <EditPanel staff={staff} onSaved={() => { void loadAll(); void log("staff_edit"); }} onDelete={async () => {
            if (!confirm("Fshi këtë punëtor?")) return;
            const { error } = await supabase.from("staff").delete().eq("id", id);
            if (error) return toast.error(error.message);
            await log("delete"); toast.success("U fshi");
            navigate({ to: "/admin/business/$id", params: { id: staff.business_id } });
          }} />
        )}
      </div>
    </div>
  );
}

function KPI({ icon: Icon, label, value, color }: { icon: typeof Users; label: string; value: string | number; color: string }) {
  return (
    <div className="p-3 rounded-xl bg-card border border-border">
      <Icon className={`w-4 h-4 ${color} mb-1`} />
      <p className="text-lg font-bold">{value}</p>
      <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{label}</p>
    </div>
  );
}
function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="bg-card rounded-xl border border-border p-4"><h2 className="text-sm font-bold mb-3">{title}</h2>{children}</section>;
}
function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-2"><span className="text-muted-foreground">{label}</span><span className="font-medium text-right truncate">{value}</span></div>;
}

function SchedulePanel({ staff, onSaved }: { staff: Staff; onSaved: () => void }) {
  const [hours, setHours] = useState(staff.working_hours || {});
  const [saving, setSaving] = useState(false);
  const update = (day: string, patch: Partial<{ open: string; close: string; closed: boolean }>) => {
    setHours((h) => ({ ...h, [day]: { ...(h[day] || { open: "09:00", close: "18:00", closed: false }), ...patch } }));
  };
  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from("staff").update({ working_hours: hours }).eq("id", staff.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Orari u ruajt"); onSaved();
  };
  return (
    <Card title="Orari i punës">
      <div className="space-y-2">
        {DAYS.map(({ key, label }) => {
          const h = hours[key] || { open: "09:00", close: "18:00", closed: false };
          return (
            <div key={key} className="flex items-center gap-2 p-2 rounded bg-muted/30">
              <span className="text-xs font-medium w-10">{label}</span>
              <label className="flex items-center gap-1 text-xs">
                <input type="checkbox" checked={!h.closed} onChange={(e) => update(key, { closed: !e.target.checked })} /> Punon
              </label>
              <input type="time" disabled={h.closed} value={h.open} onChange={(e) => update(key, { open: e.target.value })}
                className="px-2 py-1 rounded border bg-background text-xs disabled:opacity-50" />
              <span className="text-xs">–</span>
              <input type="time" disabled={h.closed} value={h.close} onChange={(e) => update(key, { close: e.target.value })}
                className="px-2 py-1 rounded border bg-background text-xs disabled:opacity-50" />
            </div>
          );
        })}
        <button onClick={() => void save()} disabled={saving}
          className="w-full px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2">
          <Save className="w-4 h-4" /> Ruaj orarin
        </button>
      </div>
    </Card>
  );
}

function EditPanel({ staff, onSaved, onDelete }: { staff: Staff; onSaved: () => void; onDelete: () => void }) {
  const [r, setR] = useState({
    full_name: staff.full_name, role: staff.role, phone: staff.phone ?? "",
    email: staff.email ?? "", bio: staff.bio ?? "", rating: Number(staff.rating),
    is_active: staff.is_active, avatar_url: staff.avatar_url ?? "",
  });
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from("staff").update({
      full_name: r.full_name, role: r.role, phone: r.phone || null, email: r.email || null,
      bio: r.bio || null, rating: r.rating, is_active: r.is_active, avatar_url: r.avatar_url || null,
    }).eq("id", staff.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("U ruajt"); onSaved();
  };
  return (
    <Card title="Edito punëtorin">
      <div className="space-y-2">
        <input value={r.full_name} onChange={(e) => setR({ ...r, full_name: e.target.value })} placeholder="Emri" className="w-full px-3 py-2 rounded-lg border bg-background text-sm" />
        <input value={r.role} onChange={(e) => setR({ ...r, role: e.target.value })} placeholder="Roli" className="w-full px-3 py-2 rounded-lg border bg-background text-sm" />
        <input value={r.phone} onChange={(e) => setR({ ...r, phone: e.target.value })} placeholder="Telefon" className="w-full px-3 py-2 rounded-lg border bg-background text-sm" />
        <input value={r.email} onChange={(e) => setR({ ...r, email: e.target.value })} placeholder="Email" className="w-full px-3 py-2 rounded-lg border bg-background text-sm" />
        <input value={r.avatar_url} onChange={(e) => setR({ ...r, avatar_url: e.target.value })} placeholder="Avatar URL" className="w-full px-3 py-2 rounded-lg border bg-background text-sm" />
        <textarea value={r.bio} onChange={(e) => setR({ ...r, bio: e.target.value })} placeholder="Bio" rows={3} className="w-full px-3 py-2 rounded-lg border bg-background text-sm" />
        <div className="flex items-center gap-2">
          <label className="text-xs flex-1 flex items-center gap-1">
            <Star className="w-3 h-3" /> Vlerësimi:
          </label>
          <input type="number" step="0.1" min="0" max="5" value={r.rating} onChange={(e) => setR({ ...r, rating: Number(e.target.value) })} className="w-24 px-2 py-1 rounded border bg-background text-sm" />
        </div>
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={r.is_active} onChange={(e) => setR({ ...r, is_active: e.target.checked })} /> Aktiv
        </label>
        <button onClick={() => void save()} disabled={saving}
          className="w-full px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2">
          <Save className="w-4 h-4" /> Ruaj
        </button>
        <button onClick={onDelete} className="w-full px-3 py-2 rounded-lg bg-red-600 text-white text-sm font-medium flex items-center justify-center gap-2">
          <Trash2 className="w-4 h-4" /> Fshi punëtorin
        </button>
      </div>
    </Card>
  );
}
