import { useState } from "react";
import { Bell, X, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

export function WaitlistButton({ businessId, services }: { businessId: string; services: Array<{ id: string; name: string }> }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [from, setFrom] = useState("09:00");
  const [to, setTo] = useState("18:00");
  const [serviceId, setServiceId] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const join = async () => {
    if (!user) { toast.error("Hyr për të hyrë në listën e pritjes"); return; }
    setBusy(true);
    const { error } = await supabase.from("waitlist").insert({
      user_id: user.id, business_id: businessId, service_id: serviceId || null,
      preferred_date: date, preferred_time_from: from, preferred_time_to: to,
      notes: notes || null,
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("U shtove në listën e pritjes! Do të njoftohesh kur të lirohet.");
    setOpen(false); setNotes("");
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="w-full h-11 rounded-2xl bg-secondary text-secondary-foreground text-sm font-bold flex items-center justify-center gap-2 press-scale">
        <Bell className="w-4 h-4" /> Shto në listë pritjeje
      </button>

      {open && (
        <div className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center" onClick={() => setOpen(false)}>
          <div className="w-full max-w-[440px] bg-card rounded-t-3xl sm:rounded-3xl shadow-pop overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-border flex items-center gap-2">
              <Bell className="w-4 h-4 text-primary" />
              <h2 className="text-base font-extrabold flex-1">Listë pritjeje</h2>
              <button onClick={() => setOpen(false)} className="p-1.5 rounded-full hover:bg-secondary press-scale"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-2.5">
              <p className="text-[11px] text-muted-foreground">Lëre të dhënat — biznesi do të të njoftojë automatikisht kur të hapet një slot.</p>
              <label className="text-[10px] font-bold block">Data preferuar
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full h-10 px-3 mt-1 rounded-xl bg-secondary outline-none text-sm" />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[10px] font-bold">Nga ora
                  <input type="time" value={from} onChange={(e) => setFrom(e.target.value)} className="w-full h-10 px-3 mt-1 rounded-xl bg-secondary outline-none text-sm" />
                </label>
                <label className="text-[10px] font-bold">Deri në
                  <input type="time" value={to} onChange={(e) => setTo(e.target.value)} className="w-full h-10 px-3 mt-1 rounded-xl bg-secondary outline-none text-sm" />
                </label>
              </div>
              {services.length > 0 && (
                <label className="text-[10px] font-bold block">Shërbimi (opsional)
                  <select value={serviceId} onChange={(e) => setServiceId(e.target.value)} className="w-full h-10 px-3 mt-1 rounded-xl bg-secondary outline-none text-sm">
                    <option value="">— Çdo shërbim —</option>
                    {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </label>
              )}
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Shënim (opsional)" rows={2} className="w-full px-3 py-2 rounded-xl bg-secondary outline-none text-sm resize-none" />
              <button onClick={join} disabled={busy} className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-extrabold text-sm press-scale disabled:opacity-60">
                {busy ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Shtohu në listë"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}