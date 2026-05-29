import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Lock, Loader2, ArrowLeft, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/upio/Logo";
import { toast } from "sonner";

export const Route = createFileRoute("/reset-password")({
  component: ResetPasswordPage,
  head: () => ({ meta: [{ title: "Rivendos fjalëkalimin — UPIO" }] }),
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Supabase puts ?type=recovery&access_token=... in the URL hash
    const hash = window.location.hash;
    if (hash.includes("type=recovery") || hash.includes("access_token")) {
      setReady(true);
    } else {
      // Also check current session — Supabase may have already exchanged the token
      supabase.auth.getSession().then(({ data }) => {
        if (data.session) setReady(true);
      });
    }
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) return toast.error("Fjalëkalimi duhet të jetë min. 6 shenja");
    if (password !== confirm) return toast.error("Fjalëkalimet nuk përputhen");
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      toast.success("Fjalëkalimi u rivendos ✅");
      navigate({ to: "/" });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Diçka shkoi keq");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-[100svh] bg-background overflow-hidden">
      <div className="absolute -top-32 -right-24 w-80 h-80 rounded-full bg-gradient-primary opacity-25 blur-3xl pointer-events-none" aria-hidden />
      <div className="absolute inset-0 bg-gradient-mesh opacity-50 pointer-events-none" aria-hidden />

      <div className="relative max-w-[480px] mx-auto px-5 pt-10 pb-10 min-h-[100svh] flex flex-col">
        <div className="flex items-center justify-between mb-10">
          <Link to="/auth" className="inline-flex items-center gap-1 text-sm font-bold text-muted-foreground press-scale">
            <ArrowLeft className="w-4 h-4" /> Kthehu
          </Link>
          <Logo size={32} showWordmark={false} />
        </div>

        <div className="mb-7">
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold tracking-widest uppercase bg-primary-soft text-primary px-2.5 py-1 rounded-full mb-3">
            <ShieldCheck className="w-3 h-3" /> I sigurt
          </span>
          <h1 className="text-[32px] font-extrabold tracking-tight leading-[1.05]" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            Vendos fjalëkalim të ri
          </h1>
          <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
            Zgjidh një fjalëkalim të fortë që nuk e ke përdorur më parë.
          </p>
        </div>

        {!ready ? (
          <div className="bg-card hairline rounded-2xl p-5 text-center text-sm">
            <p className="font-bold mb-1">Lidhja nuk është e vlefshme</p>
            <p className="text-muted-foreground text-xs">Hap lidhjen që morët në email për të rivendosur fjalëkalimin.</p>
            <Link to="/auth" className="mt-4 inline-block text-primary font-bold text-xs">Kthehu te login</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <label className="flex items-center gap-3 h-13 py-3.5 px-4 rounded-2xl bg-card hairline shadow-xs focus-within:ring-2 focus-within:ring-primary/30">
              <Lock className="w-4 h-4 text-muted-foreground" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Fjalëkalim i ri (min 6)"
                required
                className="flex-1 bg-transparent outline-none text-sm font-medium placeholder:text-muted-foreground/70"
              />
            </label>
            <label className="flex items-center gap-3 h-13 py-3.5 px-4 rounded-2xl bg-card hairline shadow-xs focus-within:ring-2 focus-within:ring-primary/30">
              <Lock className="w-4 h-4 text-muted-foreground" />
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Konfirmo fjalëkalimin"
                required
                className="flex-1 bg-transparent outline-none text-sm font-medium placeholder:text-muted-foreground/70"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-2xl bg-gradient-primary text-primary-foreground font-extrabold shadow-glow active:scale-[0.98] transition disabled:opacity-60 flex items-center justify-center gap-2 text-[15px]"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              Rivendos fjalëkalimin
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
