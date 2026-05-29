import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Loader2, Mail, KeyRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Logo } from "@/components/upio/Logo";
import { toast } from "sonner";
import { clearSignupPending, loadSignupPending } from "@/lib/signup-pending";

export const Route = createFileRoute("/auth/verify-email")({
  validateSearch: (s: Record<string, unknown>): { email?: string } => ({
    email: typeof s.email === "string" ? s.email : undefined,
  }),
  component: VerifyEmailPage,
  head: () => ({ meta: [{ title: "Verifiko email-in — UPIO" }] }),
});

function VerifyEmailPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const { email: emailFromUrl } = Route.useSearch();
  const pending = loadSignupPending();

  const email = (emailFromUrl || pending?.email || "").trim().toLowerCase();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (!loading && user?.email_confirmed_at) {
      clearSignupPending();
      const dest = pending?.accountType === "business" ? "/dashboard" : "/";
      navigate({ to: dest, replace: true });
    }
  }, [user, loading, navigate, pending?.accountType]);

  useEffect(() => {
    if (!email) {
      navigate({ to: "/auth", search: { mode: "signup" } as never, replace: true });
    }
  }, [email, navigate]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setInterval(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [resendCooldown]);

  const applyUsernameIfNeeded = async () => {
    const username = pending?.username?.trim();
    if (!username) return;
    const { data: sess } = await supabase.auth.getUser();
    if (!sess.user) return;
    await supabase.from("profiles").update({ username }).eq("id", sess.user.id);
  };

  const verifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = code.replace(/\s/g, "");
    if (token.length < 6) {
      toast.error("Vendos kodin 6-shifror nga email-i.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email,
        token,
        type: "signup",
      });
      if (error) {
        const alt = await supabase.auth.verifyOtp({ email, token, type: "email" });
        if (alt.error) throw error;
      }
      await applyUsernameIfNeeded();
      clearSignupPending();
      toast.success("Email-i u verifikua! Mirë se erdhe në UPIO.");
      const dest = pending?.accountType === "business" ? "/dashboard" : "/";
      navigate({ to: dest, replace: true });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Kod i pavlefshëm";
      if (msg.toLowerCase().includes("expired")) {
        toast.error("Kodi ka skaduar. Dërgo një kod të ri.");
      } else {
        toast.error("Kodi nuk është i saktë. Kontrollo email-in dhe provo sërish.");
      }
    } finally {
      setBusy(false);
    }
  };

  const resendCode = async () => {
    if (resendCooldown > 0) return;
    setBusy(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: `${window.location.origin}/` },
      });
      if (error) {
        const { error: otpErr } = await supabase.auth.signInWithOtp({
          email,
          options: { shouldCreateUser: false },
        });
        if (otpErr) throw error;
      }
      toast.success("Kodi u ridërgua — kontrollo email-in (edhe spam).");
      setResendCooldown(60);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Ridërgimi dështoi");
    } finally {
      setBusy(false);
    }
  };

  if (!email) {
    return (
      <div className="min-h-[100svh] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="relative min-h-[100svh] bg-background overflow-hidden">
      <div className="absolute -top-32 -right-24 w-80 h-80 rounded-full bg-gradient-primary opacity-25 blur-3xl pointer-events-none" aria-hidden />
      <div className="relative max-w-[480px] mx-auto px-5 pb-8 min-h-[100svh] flex flex-col" style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 1.25rem)" }}>
        <div className="flex items-center justify-between mb-6">
          <Link to="/auth" search={{ mode: "login" } as never} className="inline-flex items-center gap-1 text-sm font-bold text-muted-foreground press-scale">
            <ArrowLeft className="w-4 h-4" /> Hyr
          </Link>
          <Logo size={32} showWordmark={false} />
        </div>

        <div className="mb-6">
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold tracking-widest uppercase bg-primary-soft text-primary px-2.5 py-1 rounded-full mb-3">
            <Mail className="w-3 h-3" /> Hapi 2 / 2
          </span>
          <h1 className="text-[28px] font-extrabold tracking-tight leading-[1.05]" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            Verifiko email-in
          </h1>
          <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
            Dërguam një kod 6-shifror te <b className="text-foreground">{email}</b>. Vendose më poshtë për të aktivizuar llogarinë.
          </p>
        </div>

        <form onSubmit={verifyCode} className="space-y-4">
          <label className="flex items-center gap-3 h-13 py-3.5 px-4 rounded-2xl bg-card hairline shadow-xs focus-within:ring-2 focus-within:ring-primary/30">
            <KeyRound className="w-4 h-4 text-muted-foreground shrink-0" />
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={8}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="Kodi 6-shifror"
              className="flex-1 bg-transparent outline-none text-sm font-medium tracking-[0.35em] text-center"
              required
            />
          </label>

          <button
            type="submit"
            disabled={busy || code.length < 6}
            className="w-full py-3.5 rounded-2xl bg-gradient-primary text-primary-foreground font-extrabold shadow-glow disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            Konfirmo llogarinë
          </button>
        </form>

        <button
          type="button"
          disabled={busy || resendCooldown > 0}
          onClick={() => void resendCode()}
          className="mt-4 w-full text-sm font-bold text-primary disabled:text-muted-foreground"
        >
          {resendCooldown > 0 ? `Ridërgo kodin (${resendCooldown}s)` : "Nuk morëve kodin? Ridërgo"}
        </button>

        <p className="mt-8 text-center text-xs text-muted-foreground">
          Email i gabuar?{" "}
          <Link to="/auth" search={{ mode: "signup" } as never} className="font-bold text-primary" onClick={() => clearSignupPending()}>
            Kthehu te regjistrimi
          </Link>
        </p>
      </div>
    </div>
  );
}
