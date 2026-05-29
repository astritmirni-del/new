import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, HelpCircle, Loader2, Send, MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { MobileShell } from "@/components/upio/MobileShell";
import { toast } from "sonner";

export const Route = createFileRoute("/support")({
  head: () => ({ meta: [{ title: "Mbështetja — UPIO" }] }),
  component: SupportPage,
});

type Ticket = {
  id: string; subject: string; message: string; status: string; priority: string;
  category: string; admin_response: string | null; created_at: string;
};

function SupportPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState("general");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate({ to: "/auth" }); return; }
    (async () => {
      const { data } = await supabase
        .from("support_tickets").select("*").eq("user_id", user.id)
        .order("created_at", { ascending: false });
      setTickets((data ?? []) as Ticket[]);
      setLoading(false);
    })();
  }, [user, authLoading, navigate]);

  const submit = async () => {
    if (!user || !subject.trim() || !message.trim()) return toast.error("Plotëso të gjitha fushat");
    setSubmitting(true);
    const { error, data } = await supabase.from("support_tickets").insert({
      user_id: user.id, subject: subject.trim(), message: message.trim(),
      category, priority: "normal", status: "open",
    }).select().single();
    setSubmitting(false);
    if (error) return toast.error(error.message);
    setTickets((prev) => [data as Ticket, ...prev]);
    setSubject(""); setMessage(""); setCategory("general"); setShowForm(false);
    toast.success("Tiketi u dërgua ✅");
  };

  if (authLoading || loading) {
    return <div className="min-h-[100svh] flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  return (
    <MobileShell>
      <div className="max-w-[480px] mx-auto">
        <header className="sticky top-0 z-20 bg-background/95 backdrop-blur-xl border-b border-border px-5 py-3 flex items-center gap-3 app-safe-top-tight">
          <Link to="/profile" className="p-1.5 -ml-1 rounded-full hover:bg-secondary"><ArrowLeft className="w-5 h-5" /></Link>
          <h1 className="flex-1 text-base font-extrabold flex items-center gap-1.5">
            <HelpCircle className="w-4 h-4 text-primary" /> Mbështetja
          </h1>
          <button onClick={() => setShowForm((v) => !v)} className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-primary text-primary-foreground press-scale">
            {showForm ? "Mbyll" : "Tiket i ri"}
          </button>
        </header>

        <div className="px-5 py-4 space-y-3">
          {showForm && (
            <div className="bg-card border border-border rounded-2xl p-4 space-y-3 pop-in">
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full bg-secondary rounded-xl px-3 py-2.5 text-sm font-semibold outline-none">
                <option value="general">E përgjithshme</option>
                <option value="bug">Defekt teknik</option>
                <option value="business">Pyetje për biznesin</option>
                <option value="payment">Pagesa</option>
                <option value="report">Raporto abuzim</option>
              </select>
              <input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={120}
                placeholder="Tema (p.sh. Nuk më hapet rezervimi)"
                className="w-full bg-secondary rounded-xl px-3 py-2.5 text-sm outline-none" />
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={1000} rows={5}
                placeholder="Përshkruaj problemin ose pyetjen tënde…"
                className="w-full bg-secondary rounded-xl px-3 py-2.5 text-sm outline-none resize-none" />
              <button onClick={submit} disabled={submitting}
                className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground font-bold py-2.5 rounded-xl press-scale disabled:opacity-50">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Dërgo
              </button>
            </div>
          )}

          {tickets.length === 0 && !showForm ? (
            <div className="text-center py-12 text-muted-foreground">
              <MessageCircle className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p className="text-sm">Nuk ke tiketa të hapura.</p>
            </div>
          ) : (
            tickets.map((t) => (
              <div key={t.id} className="bg-card border border-border rounded-2xl p-3.5 shadow-soft">
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <p className="font-bold text-sm">{t.subject}</p>
                  <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full shrink-0 ${
                    t.status === "resolved" ? "bg-emerald-100 text-emerald-700"
                    : t.status === "in_progress" ? "bg-amber-100 text-amber-700"
                    : "bg-secondary text-secondary-foreground"
                  }`}>{t.status}</span>
                </div>
                <p className="text-xs text-muted-foreground whitespace-pre-wrap">{t.message}</p>
                {t.admin_response && (
                  <div className="mt-2.5 bg-primary/5 border border-primary/20 rounded-xl px-3 py-2">
                    <p className="text-[10px] font-extrabold uppercase text-primary mb-1">Përgjigje nga ekipi</p>
                    <p className="text-xs whitespace-pre-wrap">{t.admin_response}</p>
                  </div>
                )}
                <p className="text-[10px] text-muted-foreground mt-2">{new Date(t.created_at).toLocaleString()}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </MobileShell>
  );
}