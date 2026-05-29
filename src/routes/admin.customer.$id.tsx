import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useCallback, useMemo } from "react";
import {
  ArrowLeft, Loader2, User, Calendar, Star, Coins, MessageSquare,
  Crown, ShieldAlert, Ban, Send, Save, Trash2, Phone, Mail, Edit3, RefreshCw,
  Activity, CheckCircle2, XCircle, AlertTriangle, Building2, Eye, Download, Key,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { formatMKD } from "@/lib/currency";
import { BookingCalendar, type CalendarBooking } from "@/components/upio/BookingCalendar";
import { MessageCenter } from "@/components/upio/MessageCenter";
import { AdminDetailLayout } from "@/components/upio/AdminDetailLayout";
import { AdminCard, adminCardPad } from "@/components/upio/admin-ui";
import { patchAdminUser } from "@/lib/admin-user-actions";

export const Route = createFileRoute("/admin/customer/$id")({
  head: () => ({ meta: [{ title: "Klienti — UPIO Admin" }] }),
  component: AdminCustomerDetail,
});

type Profile = {
  id: string; full_name: string | null; phone: string | null; city: string | null;
  avatar_url: string | null; vip_tier: string; trust_score: number; account_type: string;
  language: string; created_at: string; referral_code: string | null;
};

type Booking = {
  id: string; business_id: string; booking_date: string; booking_time: string;
  status: CalendarBooking["status"]; total_price: number | null; notes: string | null;
  service_id: string | null; staff_id: string | null;
};

type Review = {
  id: string; business_id: string; rating: number; comment: string | null;
  is_hidden: boolean; created_at: string;
};

type Loyalty = { points_balance: number; lifetime_points: number };
type LoyTx = { id: string; points: number; type: string; description: string | null; created_at: string };
type BizMini = { id: string; name: string; slug: string | null };

type Tab = "overview" | "bookings" | "reviews" | "loyalty" | "messages" | "danger";
type TabPlus = Tab | "edit";

function AdminCustomerDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { user, roles, loading: authLoading } = useAuth();
  const isAdmin = roles.includes("admin");
  const isModerator = roles.includes("moderator");
  const allowed = isAdmin || isModerator;

  const [tab, setTab] = useState<TabPlus>("overview");
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authMeta, setAuthMeta] = useState<{ email: string | null; last_sign_in_at: string | null; banned_until: string | null }>({ email: null, last_sign_in_at: null, banned_until: null });
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loyalty, setLoyalty] = useState<Loyalty | null>(null);
  const [loyTx, setLoyTx] = useState<LoyTx[]>([]);
  const [bizMap, setBizMap] = useState<Record<string, BizMini>>({});

  const log = useCallback(async (action: string, details: Record<string, unknown> = {}) => {
    if (!user) return;
    await supabase.from("admin_actions_log").insert([{
      admin_id: user.id, target_type: "user", target_id: id, action, details,
    }] as never);
  }, [user, id]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, bRes, rRes, lRes, ltRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
        supabase.from("bookings").select("id,business_id,booking_date,booking_time,status,total_price,notes,service_id,staff_id").eq("user_id", id).order("booking_date", { ascending: false }).limit(500),
        supabase.from("reviews").select("id,business_id,rating,comment,is_hidden,created_at").eq("user_id", id).order("created_at", { ascending: false }),
        supabase.from("loyalty_accounts").select("points_balance,lifetime_points").eq("user_id", id).maybeSingle(),
        supabase.from("loyalty_transactions").select("id,points,type,description,created_at").eq("user_id", id).order("created_at", { ascending: false }).limit(100),
      ]);
      const prof = pRes.data as (Profile & { email?: string | null }) | null;
      setProfile(prof ?? null);
      if (prof?.email) {
        setAuthMeta((m) => ({ ...m, email: m.email ?? prof.email ?? null }));
      }
      const bks = (bRes.data ?? []) as Booking[];
      setBookings(bks);
      setReviews((rRes.data ?? []) as Review[]);
      setLoyalty((lRes.data as Loyalty | null) ?? null);
      setLoyTx((ltRes.data ?? []) as LoyTx[]);

      const bizIds = Array.from(new Set([...bks.map((b) => b.business_id), ...(rRes.data ?? []).map((r) => r.business_id)]));
      if (bizIds.length) {
        const { data: bz } = await supabase.from("businesses").select("id,name,slug").in("id", bizIds);
        setBizMap(Object.fromEntries(((bz ?? []) as BizMini[]).map((b) => [b.id, b])));
      }

      // Auth meta via admin endpoint (single user)
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          const res = await fetch(`/api/admin/users?id=${encodeURIComponent(id)}`, {
            headers: { Authorization: `Bearer ${session.access_token}` },
          });
          if (res.ok) {
            const json = await res.json() as { user: { id: string; email: string | null; last_sign_in_at: string | null; banned_until: string | null } };
            const me = json.user;
            if (me) setAuthMeta({ email: me.email, last_sign_in_at: me.last_sign_in_at, banned_until: me.banned_until ?? null });
          }
        }
      } catch {}
    } catch (e) {
      console.error(e);
      toast.error("Gabim gjatë ngarkimit");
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
    const revenue = completed.reduce((s, b) => s + (Number(b.total_price) || 0), 0);
    const businessIds = new Set(bookings.map((b) => b.business_id));
    return {
      total: bookings.length, completed: completed.length, cancelled: cancelled.length,
      noShow: noShow.length, revenue, businesses: businessIds.size,
      avgRating: reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0,
      reviewsCount: reviews.length,
    };
  }, [bookings, reviews]);

  const setVipTier = async (tier: "none" | "silver" | "gold" | "platinum") => {
    const { error } = await supabase.from("profiles").update({ vip_tier: tier }).eq("id", id);
    if (error) return toast.error(error.message);
    await log("vip_set", { tier });
    toast.success("VIP u përditësua");
    void loadAll();
  };

  const setTrustScore = async () => {
    const v = prompt("Trust score (0-100):", String(profile?.trust_score ?? 50));
    if (v === null) return;
    const n = Math.max(0, Math.min(100, Number(v)));
    const { error } = await supabase.from("profiles").update({ trust_score: n }).eq("id", id);
    if (error) return toast.error(error.message);
    await log("trust_score_set", { value: n });
    toast.success("U përditësua");
    void loadAll();
  };

  const adjustPoints = async () => {
    const v = prompt("Pikë për të shtuar (negative për të hequr):", "0");
    if (!v) return;
    const n = Number(v);
    if (!Number.isFinite(n) || n === 0) return;
    const reason = prompt("Arsyeja:") ?? "manual_admin";
    const cur = loyalty?.points_balance ?? 0;
    const lifetime = (loyalty?.lifetime_points ?? 0) + Math.max(0, n);
    const { error } = await supabase.from("loyalty_accounts").upsert([{
      user_id: id, points_balance: cur + n, lifetime_points: lifetime,
    }] as never, { onConflict: "user_id" });
    if (error) return toast.error(error.message);
    await supabase.from("loyalty_transactions").insert([{
      user_id: id, points: n, type: n > 0 ? "earn" : "redeem", description: `Admin: ${reason}`,
    }] as never);
    await log("loyalty_adjust", { delta: n, reason });
    toast.success("U përditësua");
    void loadAll();
  };

  const toggleSuspend = async () => {
    if (!isAdmin) return toast.error("Vetëm super admin mund të pezullojë përdorues.");
    const suspended = !!authMeta.banned_until && new Date(authMeta.banned_until) > new Date();
    if (!confirm(suspended ? "Riaktivizo përdoruesin?" : "Pezullo përdoruesin?")) return;
    const result = await patchAdminUser({
      userId: id,
      action: suspended ? "unsuspend" : "suspend",
    });
    if (!result.ok) return toast.error(result.message);
    await log(suspended ? "unsuspend" : "suspend");
    toast.success(suspended ? "Përdoruesi u riaktivizua" : "Përdoruesi u pezullua");
    void loadAll();
  };

  const resetPassword = async () => {
    if (!isAdmin) return;
    const next = prompt("Vendos fjalëkalim të ri (min 8 karaktere):", "");
    if (!next || next.length < 8) {
      return toast.error("Fjalëkalimi duhet të ketë të paktën 8 karaktere");
    }
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ userId: id, action: "reset_password", password: next }),
      });
      if (!res.ok) throw new Error(await res.text());
      await log("reset_password");
      toast.success("Fjalëkalimi u rifreskua");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const downloadBackup = () => {
    const payload = {
      profile,
      authMeta,
      bookings,
      reviews,
      loyalty,
      loyalty_transactions: loyTx,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `customer-backup-${profile?.id || id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const deleteUser = async () => {
    if (!isAdmin) return;
    if (!confirm("⚠️ Fshi përgjithmonë këtë përdorues? Ky veprim s'mund të zhbëhet.")) return;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const res = await fetch("/api/admin/users", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ userId: id }),
      });
      if (!res.ok) throw new Error(await res.text());
      await log("delete_user");
      toast.success("U fshi");
      navigate({ to: "/admin" });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }
  if (!profile) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-slate-950 text-slate-300">
        <p>Klienti nuk u gjet</p>
        <Link to="/admin" className="text-blue-400 font-bold underline">Kthehu te admin</Link>
      </div>
    );
  }

  const tabs: { id: Tab; label: string; icon: typeof User }[] = [
    { id: "overview", label: "Përmbledhje", icon: User },
    { id: "bookings", label: "Rezervime", icon: Calendar },
    { id: "reviews", label: "Review", icon: Star },
    { id: "loyalty", label: "Loyalty", icon: Coins },
    { id: "messages", label: "Mesazh", icon: MessageSquare },
    { id: "danger", label: "Rrezik", icon: ShieldAlert },
  ];
  const tabsPlus: { id: TabPlus; label: string; icon: typeof User }[] = [
    ...tabs,
    { id: "edit", label: "Edito Profilin", icon: Edit3 },
  ];

  const suspended = !!authMeta.banned_until && new Date(authMeta.banned_until) > new Date();

  return (
    <AdminDetailLayout
      entityName={profile.full_name || authMeta.email || "Pa emër"}
      entitySubtitle={`${authMeta.email || "—"} · Trust ${profile.trust_score} · ${profile.account_type}`}
      breadcrumb="Klientët"
      activeTab={tab}
      onTabChange={(t) => setTab(t as TabPlus)}
      tabs={tabsPlus}
      onBack={() => navigate({ to: "/admin" })}
      onRefresh={() => void loadAll()}
      onPreview={() => navigate({ to: "/profile", search: { previewUserId: id } })}
      headerBadge={
        <>
          {profile.vip_tier !== "none" && <Crown className="w-4 h-4 text-amber-400 shrink-0" />}
          {suspended && <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-rose-500 text-white">Pezulluar</span>}
        </>
      }
    >
        {tab === "overview" && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <KPI icon={Calendar} label="Rezervime" value={metrics.total} color="text-blue-500" />
              <KPI icon={CheckCircle2} label="Përfunduar" value={metrics.completed} color="text-emerald-500" />
              <KPI icon={XCircle} label="Anuluar" value={metrics.cancelled} color="text-rose-500" />
              <KPI icon={AlertTriangle} label="No-show" value={metrics.noShow} color="text-orange-500" />
              <KPI icon={Coins} label="Shpenzuar" value={formatMKD(metrics.revenue, 0)} color="text-emerald-600" />
              <KPI icon={Building2} label="Biznese" value={metrics.businesses} color="text-violet-500" />
              <KPI icon={Star} label="Review" value={metrics.reviewsCount} color="text-amber-500" />
              <KPI icon={Coins} label="Pikë" value={loyalty?.points_balance ?? 0} color="text-primary" />
            </div>

            <Card title="Profili">
              <div className="space-y-1.5 text-sm">
                <Row label="Email" value={authMeta.email || "—"} />
                <Row label="Telefon" value={profile.phone || "—"} />
                <Row label="Qyteti" value={profile.city || "—"} />
                <Row label="Anëtar nga" value={new Date(profile.created_at).toLocaleDateString()} />
                <Row label="Hyrja e fundit" value={authMeta.last_sign_in_at ? new Date(authMeta.last_sign_in_at).toLocaleString() : "kurrë"} />
                <Row label="Kodi i referimit" value={profile.referral_code || "—"} />
                <Row label="Gjuha" value={profile.language} />
              </div>
            </Card>

            <Card title="Veprime të shpejta">
              <div className="grid grid-cols-2 gap-2">
                <ActionBtn icon={Crown} label={profile.vip_tier !== "none" ? `VIP ${profile.vip_tier}` : "Bëje VIP Gold"} onClick={() => setVipTier(profile.vip_tier !== "none" ? "none" : "gold")} variant="primary" />
                <ActionBtn icon={ShieldAlert} label="Trust score" onClick={setTrustScore} variant="ghost" />
                <ActionBtn icon={Coins} label="Rregullo pikët" onClick={adjustPoints} variant="ghost" />
                <ActionBtn icon={Download} label="Backup JSON" onClick={downloadBackup} variant="success" />
                <ActionBtn icon={Key} label="Reset fjalëkalimin" onClick={resetPassword} variant="warn" />
                <ActionBtn icon={Ban} label={suspended ? "Riaktivizo" : "Pezullo"} onClick={toggleSuspend} variant={suspended ? "success" : "danger"} />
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
            <div className="mt-3 space-y-1 max-h-[40vh] overflow-y-auto">
              {bookings.slice(0, 50).map((b) => (
                <div key={b.id} className="text-xs p-2 rounded bg-muted/30 flex justify-between">
                  <div>
                    <p className="font-medium">{b.booking_date} · {b.booking_time.slice(0, 5)}</p>
                    <Link to="/admin/business/$id" params={{ id: b.business_id }} className="text-primary hover:underline">
                      {bizMap[b.business_id]?.name || "—"}
                    </Link>
                  </div>
                  <span className="text-muted-foreground">{b.status}</span>
                </div>
              ))}
            </div>
          </Card>
        )}

        {tab === "reviews" && (
          <Card title={`Review (${reviews.length})`}>
            {reviews.length === 0 ? <Empty /> : (
              <div className="space-y-2 max-h-[60vh] overflow-y-auto">
                {reviews.map((r) => (
                  <div key={r.id} className={`p-3 rounded-lg ${r.is_hidden ? "bg-red-500/5 border border-red-500/20" : "bg-muted/30"}`}>
                    <div className="flex justify-between items-start">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{"⭐".repeat(r.rating)}</p>
                        <Link to="/admin/business/$id" params={{ id: r.business_id }} className="text-xs text-primary hover:underline">
                          {bizMap[r.business_id]?.name || "—"}
                        </Link>
                        {r.comment && <p className="text-xs mt-1">{r.comment}</p>}
                        <p className="text-[10px] text-muted-foreground mt-1">{new Date(r.created_at).toLocaleString()}</p>
                      </div>
                      <button onClick={async () => {
                        const { error } = await supabase.from("reviews").update({ is_hidden: !r.is_hidden }).eq("id", r.id);
                        if (error) return toast.error(error.message);
                        await log(r.is_hidden ? "review_unhide" : "review_hide", { review_id: r.id });
                        void loadAll();
                      }} className="text-xs px-2 py-1 rounded bg-muted">
                        {r.is_hidden ? "Shfaq" : "Fshih"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {tab === "loyalty" && (
          <>
            <Card title="Llogaria loyalty">
              <div className="grid grid-cols-2 gap-3">
                <KPI icon={Coins} label="Pikë aktuale" value={loyalty?.points_balance ?? 0} color="text-primary" />
                <KPI icon={Activity} label="Lifetime" value={loyalty?.lifetime_points ?? 0} color="text-amber-500" />
              </div>
              <button onClick={adjustPoints} className="mt-3 w-full px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium flex items-center justify-center gap-2">
                <Edit3 className="w-4 h-4" /> Rregullo pikët
              </button>
            </Card>
            <Card title={`Transaksione (${loyTx.length})`}>
              {loyTx.length === 0 ? <Empty /> : (
                <div className="space-y-1 max-h-[50vh] overflow-y-auto">
                  {loyTx.map((t) => (
                    <div key={t.id} className="text-xs p-2 rounded bg-muted/30 flex justify-between">
                      <div>
                        <p className="font-medium">{t.description || t.type}</p>
                        <p className="text-muted-foreground">{new Date(t.created_at).toLocaleString()}</p>
                      </div>
                      <span className={t.points >= 0 ? "text-emerald-600 font-bold" : "text-rose-600 font-bold"}>{t.points >= 0 ? "+" : ""}{t.points}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </>
        )}

        {tab === "messages" && (
          <Card title="Histori mesazhesh">
            <MessageCenter userId={id} />
          </Card>
        )}

        {tab === "edit" && (
          <ProfileEditPanel
            profile={profile}
            onSaved={() => { void log("profile_edit"); void loadAll(); }}
          />
        )}

        {tab === "danger" && isAdmin && (
          <Card title="⚠️ Zona e Rrezikshme">
            <div className="space-y-2">
              <button onClick={toggleSuspend} className="w-full p-3 rounded-lg bg-orange-500/10 text-orange-700 hover:bg-orange-500/20 text-sm font-medium flex items-center gap-2">
                <Ban className="w-4 h-4" /> {suspended ? "Riaktivizo" : "Pezullo përdoruesin"}
              </button>
              <button onClick={deleteUser} className="w-full p-3 rounded-lg bg-red-600 text-white hover:bg-red-700 text-sm font-medium flex items-center gap-2">
                <Trash2 className="w-4 h-4" /> FSHI PËRGJITHMONË
              </button>
            </div>
          </Card>
        )}
    </AdminDetailLayout>
  );
}

function KPI({ icon: Icon, label, value, color }: { icon: typeof User; label: string; value: string | number; color: string }) {
  return (
    <div className={`${adminCardPad} flex flex-col`}>
      <Icon className={`w-4 h-4 ${color} mb-1`} />
      <p className="text-lg font-bold">{value}</p>
      <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{label}</p>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return <AdminCard title={title}>{children}</AdminCard>;
}

function Empty() { return <p className="text-xs text-muted-foreground text-center py-4">Nuk ka të dhëna</p>; }

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-right truncate">{value}</span>
    </div>
  );
}

function ActionBtn({ icon: Icon, label, onClick, variant }: {
  icon: typeof User; label: string; onClick: () => void; variant: "primary" | "success" | "warn" | "danger" | "ghost";
}) {
  const styles: Record<string, string> = {
    primary: "bg-primary text-primary-foreground hover:opacity-90",
    success: "bg-green-500/10 text-green-700 hover:bg-green-500/20",
    warn: "bg-amber-500/10 text-amber-700 hover:bg-amber-500/20",
    danger: "bg-red-500/10 text-red-700 hover:bg-red-500/20",
    ghost: "bg-muted text-foreground hover:bg-muted/70",
  };
  return (
    <button onClick={onClick} className={`p-2.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 ${styles[variant]}`}>
      <Icon className="w-3.5 h-3.5" />{label}
    </button>
  );
}

function MessageBox({ userId, userName, onSent }: { userId: string; userName: string; onSent: () => void }) {
  const [title, setTitle] = useState("Nga Administratori UPIO");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const send = async () => {
    if (!body.trim()) return;
    setSending(true);
    const { error } = await supabase.from("notifications").insert({
      user_id: userId, type: "admin_message", title, message: body, link: "/profile",
    });
    setSending(false);
    if (error) return toast.error(error.message);
    setBody(""); onSent();
    toast.success(`Mesazhi u dërgua te ${userName}`);
  };
  return (
    <div className="space-y-2">
      <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-lg border bg-background text-sm" placeholder="Titulli" />
      <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} className="w-full px-3 py-2 rounded-lg border bg-background text-sm" placeholder="Mesazhi…" />
      <button onClick={() => void send()} disabled={sending || !body.trim()}
        className="w-full px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2">
        <Send className="w-4 h-4" /> Dërgo
      </button>
    </div>
  );
}

function ProfileEditPanel({ profile, onSaved }: { profile: Profile; onSaved: () => void }) {
  const [r, setR] = useState({
    full_name: profile.full_name ?? "",
    phone: profile.phone ?? "",
    city: profile.city ?? "",
    avatar_url: profile.avatar_url ?? "",
    language: profile.language ?? "sq",
    account_type: profile.account_type ?? "personal",
    vip_tier: profile.vip_tier ?? "none",
    trust_score: profile.trust_score ?? 50,
    referral_code: profile.referral_code ?? "",
  });
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from("profiles").update({
      full_name: r.full_name || null,
      phone: r.phone || null,
      city: r.city || null,
      avatar_url: r.avatar_url || null,
      language: r.language,
      account_type: r.account_type,
      vip_tier: r.vip_tier as "none" | "silver" | "gold" | "platinum",
      trust_score: Math.max(0, Math.min(100, Number(r.trust_score))),
      referral_code: r.referral_code || null,
    }).eq("id", profile.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Profili u ruajt"); onSaved();
  };
  return (
    <Card title="Edito profilin (akses i plotë)">
      <div className="space-y-2">
        <Field label="Emri i plotë"><input value={r.full_name} onChange={(e) => setR({ ...r, full_name: e.target.value })} className="w-full px-3 py-2 rounded-lg border bg-background text-sm" /></Field>
        <Field label="Telefon"><input value={r.phone} onChange={(e) => setR({ ...r, phone: e.target.value })} className="w-full px-3 py-2 rounded-lg border bg-background text-sm" /></Field>
        <Field label="Qyteti"><input value={r.city} onChange={(e) => setR({ ...r, city: e.target.value })} className="w-full px-3 py-2 rounded-lg border bg-background text-sm" /></Field>
        <Field label="Avatar URL"><input value={r.avatar_url} onChange={(e) => setR({ ...r, avatar_url: e.target.value })} className="w-full px-3 py-2 rounded-lg border bg-background text-sm" /></Field>
        <Field label="Kodi i referimit"><input value={r.referral_code} onChange={(e) => setR({ ...r, referral_code: e.target.value })} className="w-full px-3 py-2 rounded-lg border bg-background text-sm" /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Gjuha">
            <select value={r.language} onChange={(e) => setR({ ...r, language: e.target.value })} className="w-full px-3 py-2 rounded-lg border bg-background text-sm">
              <option value="sq">SQ</option><option value="en">EN</option><option value="mk">MK</option>
            </select>
          </Field>
          <Field label="Lloji">
            <select value={r.account_type} onChange={(e) => setR({ ...r, account_type: e.target.value })} className="w-full px-3 py-2 rounded-lg border bg-background text-sm">
              <option value="personal">Personal</option><option value="business">Biznes</option>
            </select>
          </Field>
          <Field label="VIP">
            <select value={r.vip_tier} onChange={(e) => setR({ ...r, vip_tier: e.target.value })} className="w-full px-3 py-2 rounded-lg border bg-background text-sm">
              <option value="none">Asnjë</option><option value="silver">Silver</option><option value="gold">Gold</option><option value="platinum">Platinum</option>
            </select>
          </Field>
          <Field label="Trust score">
            <input type="number" min={0} max={100} value={r.trust_score} onChange={(e) => setR({ ...r, trust_score: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border bg-background text-sm" />
          </Field>
        </div>
        <button onClick={() => void save()} disabled={saving}
          className="w-full px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2">
          <Save className="w-4 h-4" /> Ruaj ndryshimet
        </button>
      </div>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[10px] font-medium uppercase text-muted-foreground tracking-wide">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
