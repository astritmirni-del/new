import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bell, ArrowLeft, Loader2, Trash2 } from "lucide-react";
import { MobileShell } from "@/components/upio/MobileShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

export const Route = createFileRoute("/waitlist")({
  head: () => ({ meta: [{ title: "Lista ime e pritjes — UPIO" }] }),
  component: WaitlistPage,
});

type Row = {
  id: string; business_id: string; preferred_date: string;
  preferred_time_from: string | null; preferred_time_to: string | null;
  status: string; notes: string | null;
  business: { name: string; city: string | null } | null;
};

function WaitlistPage() {
  const { user, loading: auth } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("waitlist")
      .select("id,business_id,preferred_date,preferred_time_from,preferred_time_to,status,notes,business:businesses(name,city)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setRows((data ?? []) as any);
    setLoading(false);
  };

  useEffect(() => { if (!auth) void load(); }, [auth, user]);

  const remove = async (id: string) => {
    if (!confirm("Hiq nga lista?")) return;
    await supabase.from("waitlist").delete().eq("id", id);
    toast.success("U hoq");
    void load();
  };

  const STATUS: Record<string, { label: string; cls: string }> = {
    waiting: { label: "Në pritje", cls: "bg-amber-500/15 text-amber-700" },
    notified: { label: "U njoftove!", cls: "bg-sky-500/15 text-sky-700" },
    booked: { label: "U rezervua", cls: "bg-emerald-500/15 text-emerald-700" },
    cancelled: { label: "Anuluar", cls: "bg-zinc-500/15 text-zinc-700" },
  };

  return (
    <MobileShell>
      <header className="px-5 pb-3 flex items-center gap-3 app-safe-top">
        <Link to="/profile" className="p-1.5 -ml-1 rounded-full hover:bg-secondary press-scale"><ArrowLeft className="w-5 h-5" /></Link>
        <div>
          <h1 className="text-lg font-extrabold flex items-center gap-1.5"><Bell className="w-4 h-4 text-primary" /> Lista e pritjes</h1>
          <p className="text-[11px] text-muted-foreground">Do të njoftohesh sapo të lirohet një slot.</p>
        </div>
      </header>

      <div className="px-5 pb-12">
        {loading ? (
          <div className="py-16 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-12">S'je në asnjë listë pritjeje akoma.</p>
        ) : (
          <div className="space-y-2">
            {rows.map((r) => {
              const s = STATUS[r.status] ?? { label: r.status, cls: "bg-secondary" };
              return (
                <div key={r.id} className="bg-card border border-border rounded-2xl p-4 shadow-soft">
                  <div className="flex items-center justify-between gap-2">
                    <Link to="/business/$id" params={{ id: r.business_id }} className="font-extrabold text-sm truncate flex-1">
                      {r.business?.name ?? "Biznes"}
                    </Link>
                    <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${s.cls}`}>{s.label}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{r.business?.city}</p>
                  <p className="text-xs mt-1">
                    <span className="font-bold">{r.preferred_date}</span>
                    {r.preferred_time_from && r.preferred_time_to && (
                      <span className="text-muted-foreground"> · {r.preferred_time_from.slice(0,5)} – {r.preferred_time_to.slice(0,5)}</span>
                    )}
                  </p>
                  {r.notes && <p className="text-[11px] text-muted-foreground mt-1 italic">"{r.notes}"</p>}
                  <div className="flex gap-2 mt-2">
                    {r.status === "notified" && (
                      <Link to="/book/$id" params={{ id: r.business_id }} aria-label="Rezervo tani" className="flex-1 h-9 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold flex items-center justify-center press-scale">
                        Rezervo tani
                      </Link>
                    )}
                    <button onClick={() => remove(r.id)} className="h-9 px-3 rounded-xl bg-rose-500/10 text-rose-600 press-scale"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </MobileShell>
  );
}