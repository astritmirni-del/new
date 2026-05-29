import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { UserPlus, Trash2, Shield, Mail as MailIcon, Loader2 } from "lucide-react";

type Biz = { id: string; name: string };

type Permissions = {
  manage_bookings: boolean;
  manage_services: boolean;
  manage_staff: boolean;
  manage_reviews: boolean;
  manage_promotions: boolean;
  view_analytics: boolean;
  manage_settings: boolean;
};

type Member = {
  id: string;
  business_id: string;
  user_id: string;
  role: "manager" | "staff" | "viewer";
  status: "pending" | "active" | "revoked";
  permissions: Permissions;
  created_at: string;
  full_name?: string | null;
};

const DEFAULT_PERMS: Permissions = {
  manage_bookings: true,
  manage_services: false,
  manage_staff: false,
  manage_reviews: false,
  manage_promotions: false,
  view_analytics: false,
  manage_settings: false,
};

const PERM_LABELS: Record<keyof Permissions, string> = {
  manage_bookings: "Rezervime",
  manage_services: "Shërbime",
  manage_staff: "Stafi",
  manage_reviews: "Vlerësime",
  manage_promotions: "Promocione",
  view_analytics: "Analitika",
  manage_settings: "Cilësimet",
};

export function TeamPanel({ businesses }: { businesses: Biz[] }) {
  const [bizId, setBizId] = useState<string>(businesses[0]?.id ?? "");
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(false);
  const [showInvite, setShowInvite] = useState(false);

  useEffect(() => {
    if (!bizId && businesses.length) setBizId(businesses[0].id);
  }, [businesses, bizId]);

  const load = useCallback(async () => {
    if (!bizId) return;
    setLoading(true);
    const { data } = await supabase
      .from("business_team_members")
      .select("id,business_id,user_id,role,status,permissions,created_at")
      .eq("business_id", bizId)
      .order("created_at", { ascending: false });
    const ids = (data ?? []).map((m) => m.user_id);
    let names: Record<string, string> = {};
    if (ids.length) {
      const { data: profs } = await supabase
        .from("profiles")
        .select("id,full_name")
        .in("id", ids);
      names = Object.fromEntries((profs ?? []).map((p) => [p.id, p.full_name ?? ""]));
    }
    setMembers(
      ((data ?? []) as Member[]).map((m) => ({ ...m, full_name: names[m.user_id] })),
    );
    setLoading(false);
  }, [bizId]);

  useEffect(() => { void load(); }, [load]);

  const togglePerm = async (m: Member, key: keyof Permissions) => {
    const next = { ...m.permissions, [key]: !m.permissions[key] };
    const { error } = await supabase
      .from("business_team_members")
      .update({ permissions: next, updated_at: new Date().toISOString() })
      .eq("id", m.id);
    if (error) { toast.error(error.message); return; }
    setMembers((arr) => arr.map((x) => (x.id === m.id ? { ...x, permissions: next } : x)));
  };

  const revoke = async (m: Member) => {
    if (!confirm(`Hiq aksesin për ${m.full_name || "këtë përdorues"}?`)) return;
    const { error } = await supabase.from("business_team_members").delete().eq("id", m.id);
    if (error) { toast.error(error.message); return; }
    toast.success("Aksesi u hoq");
    setMembers((arr) => arr.filter((x) => x.id !== m.id));
  };

  if (!businesses.length) {
    return (
      <div className="p-8 text-center text-sm text-muted-foreground">
        Krijo një biznes së pari për të menaxhuar ekipin.
      </div>
    );
  }

  return (
    <div className="px-5 pt-5 space-y-4 pop-in">
      {businesses.length > 1 && (
        <select
          value={bizId}
          onChange={(e) => setBizId(e.target.value)}
          className="w-full h-11 px-3 rounded-2xl bg-card hairline text-sm font-bold"
        >
          {businesses.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">Ekipi i biznesit</h2>
          <p className="text-xs text-muted-foreground">Jepi akses përdoruesve personalë vetëm për këtë biznes.</p>
        </div>
        <button
          onClick={() => setShowInvite(true)}
          className="px-3 h-9 rounded-full bg-primary text-primary-foreground text-xs font-extrabold inline-flex items-center gap-1.5 press-scale shadow-glow"
        >
          <UserPlus className="w-3.5 h-3.5" /> Fto
        </button>
      </div>

      {loading ? (
        <div className="py-10 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
      ) : members.length === 0 ? (
        <div className="bg-card border border-dashed border-border rounded-2xl p-6 text-center">
          <Shield className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
          <p className="font-bold text-sm">Asnjë anëtar ekipi</p>
          <p className="text-xs text-muted-foreground mt-1">Fto një përdorues duke kërkuar email-in e tij.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {members.map((m) => (
            <div key={m.id} className="bg-card hairline rounded-2xl p-4 shadow-soft">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="font-extrabold text-sm">{m.full_name || "Përdorues"}</p>
                  <p className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5">
                    {m.role} · {m.status}
                  </p>
                </div>
                <button onClick={() => revoke(m)} className="text-destructive p-2 press-scale">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(Object.keys(PERM_LABELS) as (keyof Permissions)[]).map((k) => (
                  <button
                    key={k}
                    onClick={() => togglePerm(m, k)}
                    className={`text-[11px] font-bold px-2.5 py-1.5 rounded-xl border transition ${
                      m.permissions[k]
                        ? "bg-primary text-primary-foreground border-primary shadow-xs"
                        : "bg-secondary text-secondary-foreground border-border"
                    }`}
                  >
                    {PERM_LABELS[k]}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {showInvite && (
        <InviteSheet
          businessId={bizId}
          onClose={() => setShowInvite(false)}
          onInvited={() => { setShowInvite(false); void load(); }}
        />
      )}
    </div>
  );
}

function InviteSheet({
  businessId,
  onClose,
  onInvited,
}: {
  businessId: string;
  onClose: () => void;
  onInvited: () => void;
}) {
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<{ id: string; full_name: string | null; phone: string | null }[]>([]);
  const [busy, setBusy] = useState(false);
  const [role, setRole] = useState<"manager" | "staff" | "viewer">("staff");

  const search = async () => {
    if (!query.trim()) return;
    setBusy(true);
    const { data } = await supabase
      .from("profiles")
      .select("id,full_name,phone")
      .or(`full_name.ilike.%${query}%,phone.ilike.%${query}%`)
      .limit(10);
    setMatches(data ?? []);
    setBusy(false);
  };

  const invite = async (uid: string) => {
    setBusy(true);
    const perms = role === "manager"
      ? { manage_bookings: true, manage_services: true, manage_staff: true, manage_reviews: true, manage_promotions: true, view_analytics: true, manage_settings: false }
      : role === "viewer"
      ? { ...DEFAULT_PERMS, manage_bookings: false, view_analytics: true }
      : DEFAULT_PERMS;
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from("business_team_members").insert({
      business_id: businessId,
      user_id: uid,
      role,
      permissions: perms,
      invited_by: user?.id,
      status: "active",
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    await supabase.from("notifications").insert({
      user_id: uid,
      type: "team_invite",
      title: "Akses i ri biznesi",
      message: "Të është dhënë akses për të menaxhuar një biznes në UPIO.",
      link: "/dashboard",
    });
    toast.success("Aksesi u dha");
    onInvited();
  };

  return (
    <div className="fixed inset-0 z-50 bg-foreground/30 backdrop-blur-sm flex items-end sm:items-center justify-center p-4" onClick={onClose}>
      <div className="bg-card rounded-3xl w-full max-w-md p-5 shadow-pop" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-extrabold tracking-tight mb-1">Fto anëtar ekipi</h3>
        <p className="text-xs text-muted-foreground mb-4">Kërko sipas emrit ose telefonit. Pas ftesës mund të përshtatësh aksesin.</p>

        <div className="grid grid-cols-3 gap-1.5 mb-3">
          {(["manager","staff","viewer"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRole(r)}
              className={`h-9 rounded-xl text-[11px] font-extrabold uppercase tracking-wider transition ${
                role === r ? "bg-foreground text-background" : "bg-secondary text-secondary-foreground"
              }`}
            >{r}</button>
          ))}
        </div>

        <div className="flex gap-2 mb-3">
          <div className="flex-1 flex items-center gap-2 h-11 px-3 rounded-2xl bg-secondary">
            <MailIcon className="w-4 h-4 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Emri ose telefoni"
              className="flex-1 bg-transparent outline-none text-sm font-medium"
            />
          </div>
          <button onClick={search} disabled={busy} className="px-4 rounded-2xl bg-primary text-primary-foreground text-xs font-extrabold disabled:opacity-50">
            Kërko
          </button>
        </div>

        <div className="space-y-1.5 max-h-[40vh] overflow-y-auto">
          {matches.map((m) => (
            <button
              key={m.id}
              onClick={() => invite(m.id)}
              disabled={busy}
              className="w-full flex items-center justify-between p-3 rounded-2xl bg-secondary hover:bg-secondary/70 text-left disabled:opacity-50"
            >
              <div>
                <p className="text-sm font-bold">{m.full_name || "Pa emër"}</p>
                <p className="text-[10px] text-muted-foreground">{m.phone}</p>
              </div>
              <UserPlus className="w-4 h-4 text-primary" />
            </button>
          ))}
          {!matches.length && query && !busy && (
            <p className="text-xs text-muted-foreground text-center py-4">Asnjë rezultat</p>
          )}
        </div>

        <button onClick={onClose} className="w-full mt-4 h-11 rounded-2xl bg-secondary text-secondary-foreground font-bold text-sm">
          Mbyll
        </button>
      </div>
    </div>
  );
}