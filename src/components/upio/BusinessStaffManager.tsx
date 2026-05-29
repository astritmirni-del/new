import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { StaffPermissionsPicker } from "./StaffPermissionsPicker";
import { parseStaffPermissions } from "./staff-permissions";

type StaffRow = {
  id: string;
  full_name: string;
  role: string;
  phone: string | null;
  email: string | null;
  is_active: boolean;
  permissions?: unknown;
};

export function BusinessStaffManager({ businessId }: { businessId: string }) {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [role, setRole] = useState("staff");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [permissions, setPermissions] = useState<string[]>(["manage_bookings"]);
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPerms, setEditPerms] = useState<string[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("staff")
      .select("id,full_name,role,phone,email,is_active,permissions")
      .eq("business_id", businessId)
      .order("created_at", { ascending: false });
    setStaff((data ?? []) as StaffRow[]);
    setLoading(false);
  }, [businessId]);

  useEffect(() => {
    void load();
  }, [load]);

  const add = async () => {
    if (!name.trim()) {
      toast.error("Emri mungon");
      return;
    }
    setBusy(true);
    const { error } = await supabase.from("staff").insert({
      business_id: businessId,
      full_name: name.trim(),
      role,
      phone: phone || null,
      email: email || null,
      permissions: permissions.length ? permissions : ["manage_bookings"],
    } as never);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Punëtori u shtua");
    setName("");
    setPhone("");
    setEmail("");
    setPermissions(["manage_bookings"]);
    void load();
  };

  const savePerms = async (id: string) => {
    const { error } = await supabase.from("staff").update({ permissions: editPerms } as never).eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Lejet u përditësuan");
    setEditingId(null);
    void load();
  };

  const remove = async (id: string) => {
    if (!confirm("Fshi këtë punëtor?")) return;
    const { error } = await supabase.from("staff").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("U fshi");
    void load();
  };

  return (
    <div className="bg-card hairline rounded-3xl p-5 shadow-soft space-y-4">
      <div className="flex items-center gap-2">
        <Users className="w-5 h-5 text-primary" />
        <div>
          <h3 className="font-extrabold text-sm">Punëtorët (staf operativ)</h3>
          <p className="text-[10px] text-muted-foreground">Shto punëtorë dhe zgjidh çfarë mund të bëjnë në panel.</p>
        </div>
      </div>

      <div className="space-y-2 border border-primary/20 rounded-2xl p-3 bg-primary/5">
        <p className="text-[10px] font-extrabold uppercase text-muted-foreground">Shto punëtor</p>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Emër mbiemër" className="w-full h-10 px-3 rounded-xl bg-background border border-border text-sm" />
        <select value={role} onChange={(e) => setRole(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-background border border-border text-sm font-semibold">
          <option value="staff">Punonjës</option>
          <option value="manager">Menaxher</option>
          <option value="receptionist">Recepsionist</option>
          <option value="specialist">Specialist</option>
        </select>
        <div className="grid grid-cols-2 gap-2">
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Telefon" className="h-10 px-3 rounded-xl bg-background border border-border text-sm" />
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="h-10 px-3 rounded-xl bg-background border border-border text-sm" />
        </div>
        <p className="text-[10px] font-bold text-muted-foreground">Lejet</p>
        <StaffPermissionsPicker value={permissions} onChange={setPermissions} compact />
        <button type="button" onClick={() => void add()} disabled={busy} className="w-full h-10 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold press-scale disabled:opacity-50 flex items-center justify-center gap-1">
          <Plus className="w-3.5 h-3.5" /> {busy ? "Duke ruajtur…" : "Shto punëtor"}
        </button>
      </div>

      {loading ? (
        <p className="text-xs text-muted-foreground text-center py-4">Duke ngarkuar…</p>
      ) : staff.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-4">Asnjë punëtor ende.</p>
      ) : (
        <div className="space-y-2">
          {staff.map((s) => {
            const perms = parseStaffPermissions(s.permissions);
            const editing = editingId === s.id;
            return (
              <div key={s.id} className="rounded-2xl border border-border p-3 bg-background/50">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-extrabold text-sm truncate">{s.full_name}</p>
                    <p className="text-[10px] text-muted-foreground">{s.role}{!s.is_active ? " · jo aktiv" : ""}</p>
                    {(s.phone || s.email) && (
                      <p className="text-[10px] text-muted-foreground truncate">{[s.phone, s.email].filter(Boolean).join(" · ")}</p>
                    )}
                  </div>
                  <button type="button" onClick={() => void remove(s.id)} className="p-2 rounded-lg text-destructive hover:bg-destructive/10">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                {!editing ? (
                  <button
                    type="button"
                    onClick={() => { setEditingId(s.id); setEditPerms(perms.length ? perms : ["manage_bookings"]); }}
                    className="mt-2 text-[10px] font-bold text-primary"
                  >
                    Ndrysho lejet ({perms.length || 0})
                  </button>
                ) : (
                  <div className="mt-2 space-y-2">
                    <StaffPermissionsPicker value={editPerms} onChange={setEditPerms} compact />
                    <div className="flex gap-2">
                      <button type="button" onClick={() => void savePerms(s.id)} className="flex-1 h-8 rounded-lg bg-primary text-primary-foreground text-[10px] font-extrabold">Ruaj</button>
                      <button type="button" onClick={() => setEditingId(null)} className="px-3 h-8 rounded-lg bg-secondary text-[10px] font-bold">Anulo</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
