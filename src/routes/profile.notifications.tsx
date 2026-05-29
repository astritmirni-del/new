import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MobileShell } from "@/components/upio/MobileShell";
import { ChevronLeft, Bell, Smartphone, Mail, Calendar, MessageSquare, Star, Award, Megaphone } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/profile/notifications")({
  head: () => ({ meta: [{ title: "Njoftimet — UPIO" }] }),
  component: NotifPrefs,
});

type Prefs = {
  in_app_enabled: boolean;
  push_enabled: boolean;
  email_enabled: boolean;
  bookings: boolean;
  messages: boolean;
  reviews: boolean;
  loyalty: boolean;
  marketing: boolean;
};

const DEFAULTS: Prefs = {
  in_app_enabled: true, push_enabled: true, email_enabled: false,
  bookings: true, messages: true, reviews: true, loyalty: true, marketing: false,
};

function NotifPrefs() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const [saving, setSaving] = useState(false);
  const [pushPerm, setPushPerm] = useState<NotificationPermission | "unsupported">("default");

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPushPerm(Notification.permission);
    } else setPushPerm("unsupported");
  }, []);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from("notification_preferences").select("*").eq("user_id", user.id).maybeSingle();
      if (data) setPrefs({ ...DEFAULTS, ...data });
    })();
  }, [user]);

  const update = async (next: Partial<Prefs>) => {
    if (!user) return;
    const merged = { ...prefs, ...next };
    setPrefs(merged);
    setSaving(true);
    const { error } = await supabase.from("notification_preferences")
      .upsert({ user_id: user.id, ...merged }, { onConflict: "user_id" });
    setSaving(false);
    if (error) toast.error("S'u ruajt"); else toast.success("U ruajt");
  };

  const requestPush = async () => {
    if (!("Notification" in window)) { toast.error("Pajisja s'mbështet njoftime"); return; }
    const p = await Notification.requestPermission();
    setPushPerm(p);
    if (p === "granted") {
      await update({ push_enabled: true });
      toast.success("Njoftimet push u aktivizuan");
    } else {
      toast.error("Lejet u refuzuan. Aktivizoji nga cilësimet e shfletuesit.");
    }
  };

  return (
    <MobileShell>
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-xl border-b border-border" style={{ paddingTop: "var(--app-safe-top)" }}>
        <div className="flex items-center gap-3 px-4 py-3">
          <Link to="/profile" className="p-2 -ml-2 rounded-full hover:bg-secondary press-scale">
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <div className="flex-1">
            <h1 className="text-base font-extrabold">Njoftimet</h1>
            <p className="text-[11px] text-muted-foreground">Zgjidh çfarë dhe ku të të vijnë</p>
          </div>
          {saving && <span className="text-[11px] text-muted-foreground">Po ruhet…</span>}
        </div>
      </header>

      <section className="px-4 pt-4">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2 px-1">Kanalet</h3>
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-soft">
          <Row icon={<Bell className="w-4.5 h-4.5 text-primary" />} label="Brenda app-it" desc="Njoftime në kambanë & toast" checked={prefs.in_app_enabled} onChange={(v) => update({ in_app_enabled: v })} />
          <Row
            icon={<Smartphone className="w-4.5 h-4.5 text-primary" />}
            label="Push në pajisje"
            desc={pushPerm === "granted" ? "I aktivizuar në pajisje" : pushPerm === "denied" ? "Bllokuar nga sistemi" : "Kërkon leje për push"}
            checked={prefs.push_enabled && pushPerm === "granted"}
            onChange={async (v) => {
              if (v && pushPerm !== "granted") { await requestPush(); return; }
              await update({ push_enabled: v });
            }}
            disabled={pushPerm === "unsupported"}
          />
          <Row icon={<Mail className="w-4.5 h-4.5 text-primary" />} label="Email" desc="Permbledhje & lajmërime kryesore" checked={prefs.email_enabled} onChange={(v) => update({ email_enabled: v })} last />
        </div>
      </section>

      <section className="px-4 pt-5 pb-8">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2 px-1">Llojet e njoftimeve</h3>
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-soft">
          <Row icon={<Calendar className="w-4.5 h-4.5 text-primary" />} label="Rezervime" desc="Krijim, konfirmim, anulim, përfundim" checked={prefs.bookings} onChange={(v) => update({ bookings: v })} />
          <Row icon={<MessageSquare className="w-4.5 h-4.5 text-primary" />} label="Mesazhe" desc="Mesazhe nga biznesi ose klientët" checked={prefs.messages} onChange={(v) => update({ messages: v })} />
          <Row icon={<Star className="w-4.5 h-4.5 text-primary" />} label="Vlerësime" desc="Review të reja për biznesin" checked={prefs.reviews} onChange={(v) => update({ reviews: v })} />
          <Row icon={<Award className="w-4.5 h-4.5 text-primary" />} label="Pikë & shpërblime" desc="Cashback, loyalty, referime" checked={prefs.loyalty} onChange={(v) => update({ loyalty: v })} />
          <Row icon={<Megaphone className="w-4.5 h-4.5 text-primary" />} label="Promo & marketing" desc="Oferta dhe lajme" checked={prefs.marketing} onChange={(v) => update({ marketing: v })} last />
        </div>
        <p className="text-[11px] text-muted-foreground mt-3 px-1 leading-relaxed">
          Disa njoftime kritike (si konfirmime sigurie) dërgohen gjithmonë.
        </p>
      </section>
    </MobileShell>
  );
}

function Row({ icon, label, desc, checked, onChange, last, disabled }: {
  icon: React.ReactNode; label: string; desc?: string;
  checked: boolean; onChange: (v: boolean) => void; last?: boolean; disabled?: boolean;
}) {
  return (
    <label className={`flex items-center gap-3 px-4 py-3 ${last ? "" : "border-b border-border"} ${disabled ? "opacity-60" : ""}`}>
      <div className="shrink-0">{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold">{label}</p>
        {desc && <p className="text-[11px] text-muted-foreground">{desc}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative w-11 h-6 rounded-full transition shrink-0 ${checked ? "bg-primary" : "bg-muted"}`}
      >
        <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </label>
  );
}
