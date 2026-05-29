import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { ArrowLeft, Lock, ShieldCheck, LogOut, Loader2, KeyRound, Trash2, ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { MobileShell } from "@/components/upio/MobileShell";

export const Route = createFileRoute("/profile/security")({
  component: SecurityPage,
  head: () => ({ meta: [{ title: "Siguria — UPIO" }] }),
});

function SecurityPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyLogout, setBusyLogout] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  const validatePw = (pw: string): string | null => {
    if (pw.length < 8) return "Fjalëkalimi duhet të ketë të paktën 8 shenja.";
    if (!/[A-Za-z]/.test(pw)) return "Duhet të përmbajë të paktën një shkronjë.";
    if (!/[0-9]/.test(pw)) return "Duhet të përmbajë të paktën një numër.";
    return null;
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw !== confirmPw) { toast.error("Fjalëkalimet e reja nuk përputhen."); return; }
    const err = validatePw(newPw);
    if (err) { toast.error(err); return; }
    if (!user?.email) { toast.error("Sesioni nuk është i vlefshëm."); return; }

    setBusy(true);
    try {
      // Re-authenticate by re-signing in with the current password
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPw,
      });
      if (signInErr) { toast.error("Fjalëkalimi aktual është i pasaktë."); setBusy(false); return; }

      const { error } = await supabase.auth.updateUser({ password: newPw });
      if (error) throw error;
      toast.success("Fjalëkalimi u ndryshua me sukses ✅");
      setCurrentPw(""); setNewPw(""); setConfirmPw("");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Dështoi ndryshimi");
    } finally {
      setBusy(false);
    }
  };

  const logoutAll = async () => {
    setBusyLogout(true);
    try {
      const { error } = await supabase.auth.signOut({ scope: "global" });
      if (error) throw error;
      try { localStorage.removeItem("upio_remember"); } catch { /* ignore */ }
      toast.success("U çkyçët nga të gjitha pajisjet.");
      navigate({ to: "/auth" });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Dështoi");
    } finally {
      setBusyLogout(false);
    }
  };

  return (
    <MobileShell>
      <div className="px-5 app-safe-top-tight pb-8">
        <Link to="/profile" className="inline-flex items-center gap-1 text-sm font-bold text-muted-foreground press-scale mb-4">
          <ArrowLeft className="w-4 h-4" /> Profili
        </Link>

        <div className="mb-6">
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold tracking-widest uppercase bg-primary-soft text-primary px-2.5 py-1 rounded-full mb-2">
            <ShieldCheck className="w-3 h-3" /> Siguria
          </span>
          <h1 className="text-[26px] font-extrabold tracking-tight" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            Llogaria & siguria
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Menaxho fjalëkalimin dhe sesionet aktive.</p>
        </div>

        <section className="bg-card border rounded-2xl p-4 mb-5">
          <div className="flex items-center gap-2 mb-3">
            <KeyRound className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-extrabold">Ndrysho fjalëkalimin</h2>
          </div>
          <form onSubmit={changePassword} className="space-y-3">
            <PwField placeholder="Fjalëkalimi aktual" value={currentPw} onChange={setCurrentPw} />
            <PwField placeholder="Fjalëkalimi i ri (min 8, shkronja + numër)" value={newPw} onChange={setNewPw} />
            <PwField placeholder="Konfirmo fjalëkalimin e ri" value={confirmPw} onChange={setConfirmPw} />
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-2xl bg-gradient-primary text-primary-foreground font-extrabold shadow-glow active:scale-[0.98] transition disabled:opacity-60 flex items-center justify-center gap-2 text-[15px]"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              Ruaj fjalëkalimin e ri
            </button>
          </form>
        </section>

        <section className="bg-card border rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <LogOut className="w-4 h-4 text-rose-600" />
            <h2 className="text-sm font-extrabold">Sesionet</h2>
          </div>
          <p className="text-xs text-muted-foreground mb-3">
            Çkyçu nga të gjitha pajisjet ku ke hyrë me këtë llogari.
          </p>
          <button
            onClick={logoutAll}
            disabled={busyLogout}
            className="w-full py-3 rounded-xl border-2 border-rose-200 bg-rose-50 text-rose-700 font-extrabold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition disabled:opacity-60"
          >
            {busyLogout && <Loader2 className="w-4 h-4 animate-spin" />}
            Çkyçu nga të gjitha pajisjet
          </button>
        </section>

        <section className="bg-card border border-destructive/30 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Trash2 className="w-4 h-4 text-destructive" />
            <h2 className="text-sm font-extrabold text-destructive">Zonë e rrezikshme</h2>
          </div>
          <p className="text-xs text-muted-foreground mb-3">
            Fshij llogarinë time dhe të gjitha të dhënat. Ky veprim është i pakthyeshëm.
          </p>
          <Link
            to="/profile/delete"
            className="w-full py-3 rounded-xl bg-destructive/10 text-destructive font-extrabold text-sm flex items-center justify-between px-4 press-scale"
          >
            <span className="flex items-center gap-2"><Trash2 className="w-4 h-4" /> Fshi llogarinë</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </section>
      </div>
    </MobileShell>
  );
}

function PwField({ placeholder, value, onChange }: { placeholder: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center gap-3 h-12 px-4 rounded-2xl bg-background border focus-within:ring-2 focus-within:ring-primary/30">
      <Lock className="w-4 h-4 text-muted-foreground" />
      <input
        type="password"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required
        className="flex-1 bg-transparent outline-none text-sm font-medium placeholder:text-muted-foreground/70"
      />
    </label>
  );
}
