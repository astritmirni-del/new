import { useEffect, useState } from "react";
import { X, Building2, Users, CalendarOff, Plus, Trash2, Check, Loader2, MapPin, Bell, BellRing } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { StaffPermissionsPicker } from "./StaffPermissionsPicker";
import { NORTH_MACEDONIA_CITIES } from "@/lib/macedonia";

type Tab = "branches" | "staff" | "holidays" | "waitlist";

type Branch = {
  id: string; business_id: string; name: string; address: string | null; city: string | null;
  phone: string | null; is_main: boolean; is_active: boolean;
};
type Staff = {
  id: string; business_id: string; branch_id: string | null; full_name: string;
  role: string; phone: string | null; email: string | null; is_active: boolean;
  permissions?: string[];
};
type Holiday = {
  id: string; business_id: string; branch_id: string | null; staff_id: string | null;
  starts_on: string; ends_on: string; reason: string | null;
};
type WaitlistRow = {
  id: string; user_id: string; business_id: string; service_id: string | null;
  preferred_date: string; preferred_time_from: string | null; preferred_time_to: string | null;
  notes: string | null; status: string; created_at: string;
};

export function BusinessOpsSheet({ businessId, businessName, onClose }: { businessId: string; businessName: string; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>("branches");
  const [loading, setLoading] = useState(true);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistRow[]>([]);

  const reload = async () => {
    setLoading(true);
    const [{ data: br }, { data: st }, { data: ho }, { data: wl }] = await Promise.all([
      supabase.from("branches").select("*").eq("business_id", businessId).order("created_at"),
      supabase.from("staff").select("*").eq("business_id", businessId).order("created_at"),
      supabase.from("business_holidays").select("*").eq("business_id", businessId).order("starts_on", { ascending: false }),
      supabase.from("waitlist").select("*").eq("business_id", businessId).order("created_at", { ascending: false }),
    ]);
    setBranches((br ?? []) as Branch[]);
    setStaff((st ?? []) as Staff[]);
    setHolidays((ho ?? []) as Holiday[]);
    setWaitlist((wl ?? []) as WaitlistRow[]);
    setLoading(false);
  };

  useEffect(() => { void reload(); }, [businessId]);

  return (
    <div className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="w-full max-w-[480px] max-h-[92svh] bg-card rounded-t-3xl sm:rounded-3xl shadow-pop overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-border flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Operacione</p>
            <h2 className="text-base font-extrabold truncate">{businessName}</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-secondary press-scale"><X className="w-4 h-4" /></button>
        </div>

        <div className="px-5 py-3 border-b border-border flex gap-1.5">
          {([
            { k: "branches", l: "Degë", icon: Building2 },
            { k: "staff", l: "Stafi", icon: Users },
            { k: "holidays", l: "Pushime", icon: CalendarOff },
            { k: "waitlist", l: "Listë", icon: Bell },
          ] as const).map((t) => (
            <button key={t.k} onClick={() => setTab(t.k)}
              className={`flex-1 flex items-center justify-center gap-1.5 text-[11px] font-bold py-2 rounded-full transition press-scale ${tab === t.k ? "bg-primary text-primary-foreground shadow-glow" : "bg-secondary text-secondary-foreground"}`}>
              <t.icon className="w-3.5 h-3.5" /> {t.l}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {loading ? (
            <div className="py-12 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
          ) : tab === "branches" ? (
            <BranchesTab businessId={businessId} branches={branches} reload={reload} />
          ) : tab === "staff" ? (
            <StaffTab businessId={businessId} branches={branches} staff={staff} reload={reload} />
          ) : tab === "waitlist" ? (
            <WaitlistTab waitlist={waitlist} reload={reload} />
          ) : (
            <HolidaysTab businessId={businessId} branches={branches} staff={staff} holidays={holidays} reload={reload} />
          )}
        </div>
      </div>
    </div>
  );
}

function BranchesTab({ businessId, branches, reload }: { businessId: string; branches: Branch[]; reload: () => Promise<void> }) {
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);

  const add = async () => {
    if (!name.trim()) { toast.error("Emri i degës mungon"); return; }
    setBusy(true);
    const { error } = await supabase.from("branches").insert({
      business_id: businessId, name, address: address || null, city: city || null, phone: phone || null,
      is_main: branches.length === 0,
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Dega u shtua"); setName(""); setAddress(""); setCity(""); setPhone("");
    await reload();
  };

  const setMain = async (id: string) => {
    await supabase.from("branches").update({ is_main: false }).eq("business_id", businessId);
    await supabase.from("branches").update({ is_main: true }).eq("id", id);
    await reload();
  };
  const toggleActive = async (b: Branch) => {
    await supabase.from("branches").update({ is_active: !b.is_active }).eq("id", b.id); await reload();
  };
  const remove = async (id: string) => {
    if (!confirm("Fshi këtë degë?")) return;
    await supabase.from("branches").delete().eq("id", id); await reload();
  };

  return (
    <>
      <div className="bg-card border-2 border-primary/30 rounded-2xl p-4 space-y-2">
        <p className="text-xs font-extrabold flex items-center gap-1.5"><Plus className="w-3.5 h-3.5 text-primary" /> Shto degë të re</p>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Emri (p.sh. Dega Qendër)" className="w-full h-10 px-3 rounded-xl bg-secondary outline-none text-sm" />
        <div className="grid grid-cols-2 gap-2">
          <select value={city} onChange={(e) => setCity(e.target.value)} className="h-10 px-3 rounded-xl bg-secondary outline-none text-sm">
            <option value="">Qyteti…</option>
            {NORTH_MACEDONIA_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Telefon" className="h-10 px-3 rounded-xl bg-secondary outline-none text-sm" />
        </div>
        <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Adresa" className="w-full h-10 px-3 rounded-xl bg-secondary outline-none text-sm" />
        <button onClick={add} disabled={busy} className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-extrabold text-sm press-scale disabled:opacity-60">
          {busy ? "Duke ruajtur…" : "Shto degë"}
        </button>
      </div>

      {branches.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-6">Asnjë degë akoma.</p>
      ) : (
        <div className="space-y-2">
          {branches.map((b) => (
            <div key={b.id} className="bg-card border border-border rounded-2xl p-3 shadow-soft">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="font-extrabold text-sm truncate">{b.name}</p>
                    {b.is_main && <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700">Kryesore</span>}
                  </div>
                  <p className="text-[11px] text-muted-foreground truncate">{[b.city, b.address].filter(Boolean).join(" · ") || "Pa adresë"}</p>
                </div>
              </div>
              <div className="flex gap-1.5 mt-2">
                {!b.is_main && (
                  <button onClick={() => setMain(b.id)} className="flex-1 h-8 rounded-lg bg-amber-500/10 text-amber-700 text-[11px] font-bold press-scale">Bëj kryesore</button>
                )}
                <button onClick={() => toggleActive(b)} className={`flex-1 h-8 rounded-lg text-[11px] font-bold press-scale ${b.is_active ? "bg-secondary" : "bg-zinc-500/10 text-zinc-700"}`}>
                  {b.is_active ? "Aktive" : "Joaktive"}
                </button>
                <button onClick={() => remove(b.id)} className="h-8 px-3 rounded-lg bg-rose-500/10 text-rose-600 press-scale"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function WaitlistTab({ waitlist, reload }: { waitlist: WaitlistRow[]; reload: () => Promise<void> }) {
  const update = async (id: string, status: string) => {
    const { error } = await supabase.from("waitlist").update({ status }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success(status === "notified" ? "Klienti u njoftua" : "Statusi u përditësua");
    await reload();
  };
  const remove = async (id: string) => {
    if (!confirm("Hiq nga lista?")) return;
    await supabase.from("waitlist").delete().eq("id", id);
    await reload();
  };

  if (waitlist.length === 0) {
    return <p className="text-xs text-muted-foreground text-center py-12">Asnjë klient në listë pritjeje.</p>;
  }

  const STATUS: Record<string, string> = {
    waiting: "bg-amber-500/15 text-amber-700",
    notified: "bg-sky-500/15 text-sky-700",
    booked: "bg-emerald-500/15 text-emerald-700",
    cancelled: "bg-zinc-500/15 text-zinc-700",
  };

  return (
    <div className="space-y-2">
      <div className="bg-card border border-border rounded-2xl p-3">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-primary" />
          <p className="text-xs font-extrabold">Lista e pritjes</p>
        </div>
        <p className="text-[11px] text-muted-foreground mt-1">Kur lirohet një slot, shtyp "Njofto" — klienti merr njoftim automatik.</p>
      </div>
      {waitlist.map((w) => (
        <div key={w.id} className="bg-card border border-border rounded-2xl p-3 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-extrabold">{w.preferred_date}</p>
            <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${STATUS[w.status] ?? "bg-secondary"}`}>{w.status}</span>
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {w.preferred_time_from && w.preferred_time_to ? `${w.preferred_time_from.slice(0,5)} – ${w.preferred_time_to.slice(0,5)}` : "Çdo orë"}
          </p>
          {w.notes && <p className="text-[11px] mt-1">{w.notes}</p>}
          <div className="flex gap-1.5 mt-2">
            {w.status === "waiting" && (
              <button onClick={() => update(w.id, "notified")} className="flex-1 h-8 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold flex items-center justify-center gap-1 press-scale">
                <BellRing className="w-3.5 h-3.5" /> Njofto
              </button>
            )}
            {w.status === "notified" && (
              <button onClick={() => update(w.id, "booked")} className="flex-1 h-8 rounded-lg bg-emerald-500 text-white text-[11px] font-bold flex items-center justify-center gap-1 press-scale">
                <Check className="w-3.5 h-3.5" /> U rezervua
              </button>
            )}
            <button onClick={() => remove(w.id)} className="h-8 px-3 rounded-lg bg-rose-500/10 text-rose-600 press-scale"><Trash2 className="w-3.5 h-3.5" /></button>
          </div>
        </div>
      ))}
    </div>
  );
}

function StaffTab({ businessId, branches, staff, reload }: { businessId: string; branches: Branch[]; staff: Staff[]; reload: () => Promise<void> }) {
  const [name, setName] = useState("");
  const [role, setRole] = useState("staff");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [branchId, setBranchId] = useState<string>("");
  const [permissions, setPermissions] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const add = async () => {
    if (!name.trim()) { toast.error("Emri mungon"); return; }
    setBusy(true);
    const { error } = await supabase.from("staff").insert({
      business_id: businessId, branch_id: branchId || null, full_name: name, role,
      phone: phone || null, email: email || null, permissions: permissions.length ? permissions : null,
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Stafi u shtua"); setName(""); setPhone(""); setEmail(""); setBranchId("");
    setPermissions([]);
    await reload();
  };
  const toggleActive = async (s: Staff) => {
    await supabase.from("staff").update({ is_active: !s.is_active }).eq("id", s.id); await reload();
  };
  const remove = async (id: string) => {
    if (!confirm("Fshi këtë anëtar stafi?")) return;
    await supabase.from("staff").delete().eq("id", id); await reload();
  };

  return (
    <>
      <div className="bg-card border-2 border-primary/30 rounded-2xl p-4 space-y-2">
        <p className="text-xs font-extrabold flex items-center gap-1.5"><Plus className="w-3.5 h-3.5 text-primary" /> Shto staf</p>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Emri i plotë" className="w-full h-10 px-3 rounded-xl bg-secondary outline-none text-sm" />
        <div className="grid grid-cols-2 gap-2">
          <select value={role} onChange={(e) => setRole(e.target.value)} className="h-10 px-3 rounded-xl bg-secondary outline-none text-sm">
            <option value="staff">Punonjës</option>
            <option value="manager">Menaxher</option>
            <option value="specialist">Specialist</option>
            <option value="receptionist">Recepsionist</option>
          </select>
          <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="h-10 px-3 rounded-xl bg-secondary outline-none text-sm">
            <option value="">Pa degë</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </div>
        <div className="mt-2">
          <label className="block text-xs font-bold mb-1">Lejet e punëtorit</label>
          <StaffPermissionsPicker value={permissions} onChange={setPermissions} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Telefon" className="h-10 px-3 rounded-xl bg-secondary outline-none text-sm" />
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="h-10 px-3 rounded-xl bg-secondary outline-none text-sm" />
        </div>
        <button onClick={add} disabled={busy} className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-extrabold text-sm press-scale disabled:opacity-60">
          {busy ? "Duke ruajtur…" : "Shto staf"}
        </button>
      </div>

      {staff.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-6">Asnjë staf akoma.</p>
      ) : (
        <div className="space-y-2">
          {staff.map((s) => {
            const branch = branches.find((b) => b.id === s.branch_id);
            return (
              <div key={s.id} className="bg-card border border-border rounded-2xl p-3 shadow-soft flex items-center gap-2">
                <div className="w-9 h-9 rounded-full bg-gradient-primary text-primary-foreground flex items-center justify-center font-extrabold text-sm shrink-0">
                  {s.full_name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-extrabold text-sm truncate">{s.full_name}</p>
                  <p className="text-[11px] text-muted-foreground capitalize">{s.role}{branch ? ` · ${branch.name}` : ""}</p>
                </div>
                <button onClick={() => toggleActive(s)} className={`text-[10px] font-bold px-2 py-1 rounded-lg ${s.is_active ? "bg-emerald-500/15 text-emerald-700" : "bg-zinc-500/15 text-zinc-700"}`}>
                  {s.is_active ? "ON" : "OFF"}
                </button>
                <button onClick={() => remove(s.id)} className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 press-scale"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

function HolidaysTab({ businessId, branches, staff, holidays, reload }: { businessId: string; branches: Branch[]; staff: Staff[]; holidays: Holiday[]; reload: () => Promise<void> }) {
  const today = new Date().toISOString().slice(0, 10);
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const [reason, setReason] = useState("");
  const [branchId, setBranchId] = useState("");
  const [staffId, setStaffId] = useState("");
  const [busy, setBusy] = useState(false);

  const add = async () => {
    if (start > end) { toast.error("Data e fillimit pas datës së mbarimit"); return; }
    setBusy(true);
    const { error } = await supabase.from("business_holidays").insert({
      business_id: businessId, branch_id: branchId || null, staff_id: staffId || null,
      starts_on: start, ends_on: end, reason: reason || null,
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Pushimi u shtua"); setReason("");
    await reload();
  };
  const remove = async (id: string) => {
    if (!confirm("Fshi këtë pushim?")) return;
    await supabase.from("business_holidays").delete().eq("id", id); await reload();
  };

  return (
    <>
      <div className="bg-card border-2 border-primary/30 rounded-2xl p-4 space-y-2">
        <p className="text-xs font-extrabold flex items-center gap-1.5"><Plus className="w-3.5 h-3.5 text-primary" /> Shto pushim / mbyllje</p>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-[10px] font-bold">Nga<input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="w-full h-10 px-3 mt-1 rounded-xl bg-secondary outline-none text-sm" /></label>
          <label className="text-[10px] font-bold">Deri<input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className="w-full h-10 px-3 mt-1 rounded-xl bg-secondary outline-none text-sm" /></label>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="h-10 px-3 rounded-xl bg-secondary outline-none text-sm">
            <option value="">Të gjitha degët</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <select value={staffId} onChange={(e) => setStaffId(e.target.value)} className="h-10 px-3 rounded-xl bg-secondary outline-none text-sm">
            <option value="">I gjithë biznesi</option>
            {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
          </select>
        </div>
        <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Arsye (festë, leje, etj.)" className="w-full h-10 px-3 rounded-xl bg-secondary outline-none text-sm" />
        <button onClick={add} disabled={busy} className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-extrabold text-sm press-scale disabled:opacity-60">
          {busy ? "Duke ruajtur…" : "Shto pushim"}
        </button>
      </div>

      {holidays.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-6">Asnjë mbyllje e planifikuar.</p>
      ) : (
        <div className="space-y-2">
          {holidays.map((h) => {
            const isPast = new Date(h.ends_on) < new Date();
            return (
              <div key={h.id} className={`rounded-2xl p-3 shadow-soft border ${isPast ? "bg-secondary/40 border-border opacity-60" : "bg-card border-border"}`}>
                <div className="flex items-center gap-2">
                  <CalendarOff className="w-4 h-4 text-primary shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-extrabold">{h.starts_on}{h.starts_on !== h.ends_on ? ` → ${h.ends_on}` : ""}</p>
                    {h.reason && <p className="text-[11px] text-muted-foreground">{h.reason}</p>}
                  </div>
                  <button onClick={() => remove(h.id)} className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 press-scale"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}