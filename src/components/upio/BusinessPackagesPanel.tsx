import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, Trash2, Package, UserPlus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { formatMKD } from "@/lib/currency";

export type BusinessPackage = {
  id: string;
  business_id: string;
  name: string;
  description: string | null;
  sessions_total: number;
  price: number | null;
  validity_days: number | null;
  is_active: boolean;
  sort_order: number;
};

type ClientPackage = {
  id: string;
  user_id: string;
  package_id: string;
  sessions_total: number;
  sessions_remaining: number;
  expires_at: string | null;
  notes: string | null;
  profiles?: { full_name: string | null; email: string | null } | null;
  business_packages?: { name: string } | null;
};

export function BusinessPackagesPanel({ businessId }: { businessId: string }) {
  const [packages, setPackages] = useState<BusinessPackage[]>([]);
  const [clients, setClients] = useState<ClientPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sessions, setSessions] = useState(5);
  const [price, setPrice] = useState("");
  const [validityDays, setValidityDays] = useState("");
  const [assignUserId, setAssignUserId] = useState("");
  const [assignPackageId, setAssignPackageId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: pkgs }, { data: cp }] = await Promise.all([
      supabase
        .from("business_packages")
        .select("*")
        .eq("business_id", businessId)
        .order("sort_order")
        .order("created_at"),
      supabase
        .from("client_packages")
        .select("id,user_id,package_id,sessions_total,sessions_remaining,expires_at,notes")
        .eq("business_id", businessId)
        .order("purchased_at", { ascending: false })
        .limit(50),
    ]);
    setPackages((pkgs ?? []) as BusinessPackage[]);
    setClients((cp ?? []) as ClientPackage[]);
    setLoading(false);
  }, [businessId]);

  useEffect(() => {
    void load();
  }, [load]);

  const addPackage = async () => {
    if (!name.trim()) return toast.error("Vendos emrin e paketës");
    setBusy(true);
    const priceVal = price.trim() === "" ? null : Number(price);
    const { error } = await supabase.from("business_packages").insert({
      business_id: businessId,
      name: name.trim(),
      description: description.trim() || null,
      sessions_total: Math.max(1, sessions),
      price: priceVal,
      validity_days: validityDays.trim() ? Number(validityDays) : null,
      sort_order: packages.length,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    setName("");
    setDescription("");
    setPrice("");
    setValidityDays("");
    toast.success("Paketa u shtua");
    void load();
  };

  const toggleActive = async (p: BusinessPackage) => {
    const { error } = await supabase.from("business_packages").update({ is_active: !p.is_active }).eq("id", p.id);
    if (error) return toast.error(error.message);
    void load();
  };

  const removePackage = async (id: string) => {
    if (!confirm("Fshi paketën?")) return;
    const { error } = await supabase.from("business_packages").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("U fshi");
    void load();
  };

  const assignToClient = async () => {
    const pkg = packages.find((p) => p.id === assignPackageId);
    if (!pkg || !assignUserId.trim()) return toast.error("Zgjidh paketën dhe ID-n e klientit (UUID)");
    const expires = pkg.validity_days
      ? new Date(Date.now() + pkg.validity_days * 86400000).toISOString()
      : null;
    setBusy(true);
    const { error } = await supabase.from("client_packages").insert({
      business_id: businessId,
      user_id: assignUserId.trim(),
      package_id: pkg.id,
      sessions_total: pkg.sessions_total,
      sessions_remaining: pkg.sessions_total,
      expires_at: expires,
      notes: "Aktivizuar nga biznesi",
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    setAssignUserId("");
    toast.success("Paketa u aktivizua për klientin");
    void load();
  };

  const useSession = async (cp: ClientPackage) => {
    if (cp.sessions_remaining <= 0) return toast.error("Nuk ka seanca të mbetura");
    const { error } = await supabase
      .from("client_packages")
      .update({ sessions_remaining: cp.sessions_remaining - 1 })
      .eq("id", cp.id);
    if (error) return toast.error(error.message);
    toast.success("1 seancë u zbrit");
    void load();
  };

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Package className="w-5 h-5 text-primary" />
          <h3 className="font-extrabold text-base">Paketa & abonime</h3>
        </div>
        <p className="text-xs text-muted-foreground">
          P.sh. &quot;5 seanca manikyr&quot;, &quot;Abonim 3 muaj spa&quot;. Klientët i shohin në faqen publike.
        </p>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Emri i paketës *"
          className="w-full h-10 px-3 rounded-xl border text-sm"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Përshkrim (opsional)"
          rows={2}
          className="w-full px-3 py-2 rounded-xl border text-sm resize-none"
        />
        <div className="grid grid-cols-3 gap-2">
          <label className="text-xs font-bold text-muted-foreground">
            Seanca
            <input type="number" min={1} value={sessions} onChange={(e) => setSessions(Number(e.target.value))} className="mt-1 w-full h-10 px-2 rounded-xl border text-sm" />
          </label>
          <label className="text-xs font-bold text-muted-foreground">
            Çmimi (MKD)
            <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Ops." className="mt-1 w-full h-10 px-2 rounded-xl border text-sm" />
          </label>
          <label className="text-xs font-bold text-muted-foreground">
            Vlefshmëria (ditë)
            <input type="number" value={validityDays} onChange={(e) => setValidityDays(e.target.value)} placeholder="Ops." className="mt-1 w-full h-10 px-2 rounded-xl border text-sm" />
          </label>
        </div>
        <button
          type="button"
          onClick={() => void addPackage()}
          disabled={busy}
          className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          Shto paketë
        </button>
      </div>

      {packages.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">Ende nuk ka paketa.</p>
      ) : (
        <div className="space-y-2">
          {packages.map((p) => (
            <div key={p.id} className={`p-4 rounded-2xl border bg-white ${!p.is_active ? "opacity-60" : ""}`}>
              <div className="flex justify-between gap-2">
                <div>
                  <p className="font-extrabold text-sm">{p.name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {p.sessions_total} seanca
                    {p.price != null && Number(p.price) > 0 ? ` · ${formatMKD(Number(p.price))}` : ""}
                    {p.validity_days ? ` · ${p.validity_days} ditë` : ""}
                  </p>
                  {p.description && <p className="text-xs mt-1">{p.description}</p>}
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  <button type="button" onClick={() => void toggleActive(p)} className="text-[10px] font-bold text-primary">
                    {p.is_active ? "Çaktivizo" : "Aktivizo"}
                  </button>
                  <button type="button" onClick={() => void removePackage(p.id)} className="text-[10px] font-bold text-destructive flex items-center gap-0.5">
                    <Trash2 className="w-3 h-3" /> Fshi
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white rounded-2xl border p-5 space-y-3">
        <div className="flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-primary" />
          <h3 className="font-extrabold text-sm">Aktivizo paketë për klient</h3>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Vendos UUID-n e klientit (nga rezervimet ose profili). Pagesa bëhet në vend — këtu vetëm regjistroni seancat.
        </p>
        <select
          value={assignPackageId}
          onChange={(e) => setAssignPackageId(e.target.value)}
          className="w-full h-10 px-3 rounded-xl border text-sm"
        >
          <option value="">Zgjidh paketën</option>
          {packages.filter((p) => p.is_active).map((p) => (
            <option key={p.id} value={p.id}>{p.name} ({p.sessions_total} seanca)</option>
          ))}
        </select>
        <input
          value={assignUserId}
          onChange={(e) => setAssignUserId(e.target.value)}
          placeholder="UUID klienti"
          className="w-full h-10 px-3 rounded-xl border text-sm font-mono"
        />
        <button
          type="button"
          onClick={() => void assignToClient()}
          disabled={busy || !assignPackageId}
          className="w-full h-10 rounded-xl bg-foreground text-background font-bold text-sm disabled:opacity-50"
        >
          Aktivizo për klientin
        </button>
      </div>

      {clients.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase text-muted-foreground">Klientë me paketë aktive</p>
          {clients.map((c) => (
            <div key={c.id} className="p-3 rounded-xl border bg-white flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-mono truncate">{c.user_id.slice(0, 8)}…</p>
                <p className="text-sm font-bold">
                  {c.sessions_remaining}/{c.sessions_total} seanca
                </p>
              </div>
              <button
                type="button"
                disabled={c.sessions_remaining <= 0}
                onClick={() => void useSession(c)}
                className="text-xs font-bold px-3 py-2 rounded-lg bg-primary/15 text-primary disabled:opacity-40"
              >
                −1 seancë
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
