import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { ArrowLeft, Loader2, Mail, Lock, User as UserIcon, Phone, KeyRound, Building2, Sparkles, AtSign } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Logo } from "@/components/upio/Logo";
import { toast } from "sonner";
import { saveSignupPending } from "@/lib/signup-pending";

type Channel = "email" | "phone";
type Mode = "login" | "signup";
type AccountType = "personal" | "business";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { mode?: Mode } => ({
    mode: s.mode === "signup" ? "signup" : s.mode === "login" ? "login" : undefined,
  }),
  component: AuthPage,
  head: () => ({ meta: [{ title: "Hyr — UPIO" }] }),
});

function AuthPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const searchMode = Route.useSearch().mode;
  const [channel, setChannel] = useState<Channel>("email");
  const [mode, setMode] = useState<Mode>(searchMode ?? "login");
  const [accountType, setAccountType] = useState<AccountType>("personal");
  const [email, setEmail] = useState("");
  const [identifier, setIdentifier] = useState(""); // login: email OR username
  const [username, setUsername] = useState("");     // signup-only
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [remember, setRemember] = useState(true);

  useEffect(() => {
    if (searchMode) setMode(searchMode);
  }, [searchMode]);

  useEffect(() => {
    if (!loading && user) {
      if (!user.email_confirmed_at) {
        navigate({
          to: "/auth/verify-email",
          search: { email: user.email ?? "" },
          replace: true,
        });
        return;
      }
      navigate({ to: accountType === "business" ? "/dashboard" : "/" });
    }
  }, [user, loading, navigate, accountType]);

  // Capture ?ref=CODE for referral attribution
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    if (ref) localStorage.setItem("upio_ref_code", ref);
  }, []);

  const normalizePhone = (raw: string) => {
    const trimmed = raw.trim().replace(/\s|-/g, "");
    if (trimmed.startsWith("+")) return trimmed;
    if (trimmed.startsWith("00")) return "+" + trimmed.slice(2);
    if (trimmed.startsWith("0")) return "+355" + trimmed.slice(1); // default AL
    return "+" + trimmed;
  };

  const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

  const validatePassword = (pw: string): string | null => {
    if (pw.length < 8) return "Fjalëkalimi duhet të ketë të paktën 8 shenja.";
    if (!/[A-Za-z]/.test(pw)) return "Fjalëkalimi duhet të përmbajë të paktën një shkronjë.";
    if (!/[0-9]/.test(pw)) return "Fjalëkalimi duhet të përmbajë të paktën një numër.";
    return null;
  };

  const friendlyError = (raw: string): string => {
    const m = raw.toLowerCase();
    if (m.includes("invalid login")) return "Email/username ose fjalëkalimi është i pasaktë.";
    if (m.includes("email not confirmed")) return "Verifiko email-in — shko te faqja e konfirmimit.";
    if (m.includes("user already registered") || m.includes("already exists") || m.includes("email_exists"))
      return "Ky email është i regjistruar tashmë. Hyr në llogarinë tënde.";
    if (m.includes("rate limit") || m.includes("too many")) return "Shumë përpjekje. Prit pak dhe provo sërish.";
    if (m.includes("invalid email")) return "Email-i nuk është i vlefshëm.";
    if (m.includes("password should be")) return "Fjalëkalimi nuk i plotëson kërkesat e sigurisë.";
    if (m.includes("network")) return "Problem me internetin. Kontrollo lidhjen.";
    return raw;
  };

  /** Resolve identifier -> email (handles both "email" and "username" inputs) */
  const resolveEmail = async (id: string): Promise<string | null> => {
    const v = id.trim();
    if (!v) return null;
    if (isEmail(v)) return v.toLowerCase();
    // Treat as username -> lookup email via RPC
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase.rpc as any)("email_for_username", { _username: v });
    if (error || !data) return null;
    return String(data).toLowerCase();
  };

  const checkEmailExists = async (addr: string): Promise<boolean> => {
    const normalized = addr.trim().toLowerCase();
    const { data, error } = await supabase.rpc("auth_email_exists", { _email: normalized });
    if (error) {
      // Fallback: RPC mund të mos jetë migruar ende
      return false;
    }
    return Boolean(data);
  };

  const submitEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const pwErr = validatePassword(password);
        if (pwErr) { toast.error(pwErr); setBusy(false); return; }
        if (!isEmail(email)) { toast.error("Vendos një email të vlefshëm."); setBusy(false); return; }
        if (username && !/^[A-Za-z0-9_]{3,24}$/.test(username)) {
          toast.error("Username-i duhet 3–24 shenja: shkronja, numra, _");
          setBusy(false);
          return;
        }
        const normalizedEmail = email.trim().toLowerCase();
        if (await checkEmailExists(normalizedEmail)) {
          toast.error("Ky email ekziston tashmë. Hyr ose përdor një email tjetër.");
          setBusy(false);
          return;
        }
        const { data: signData, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/verify-email`,
            data: {
              full_name: fullName,
              phone: phone ? normalizePhone(phone) : "",
              account_type: accountType,
              username: username || null,
            },
          },
        });
        if (error) throw error;
        if (signData.user?.identities?.length === 0) {
          toast.error("Ky email ekziston tashmë. Hyr ose përdor një email tjetër.");
          setBusy(false);
          return;
        }
        saveSignupPending({
          email: normalizedEmail,
          accountType,
          username: username || null,
          fullName,
        });
        navigate({
          to: "/auth/verify-email",
          search: { email: normalizedEmail },
          replace: true,
        });
        return;
      } else {
        const resolved = await resolveEmail(identifier);
        if (!resolved) {
          toast.error("Nuk gjetëm llogari me këtë email/username.");
          setBusy(false);
          return;
        }
        // 'remember' toggles long-term persistence by storing a flag we read on next session boot.
        // (Supabase JS persists by default; we use this flag for explicit user opt-out logic.)
        try {
          if (remember) localStorage.setItem("upio_remember", "1");
          else localStorage.removeItem("upio_remember");
        } catch { /* ignore */ }
        const { data: signInData, error } = await supabase.auth.signInWithPassword({ email: resolved, password });
        if (error) {
          if (error.message.toLowerCase().includes("email not confirmed")) {
            saveSignupPending({ email: resolved, accountType: "personal" });
            navigate({ to: "/auth/verify-email", search: { email: resolved }, replace: true });
            return;
          }
          throw error;
        }
        if (signInData.user && !signInData.user.email_confirmed_at) {
          navigate({ to: "/auth/verify-email", search: { email: resolved }, replace: true });
          return;
        }
        toast.success("Mirë se erdhe!");
        // Route based on account type — business owners go straight to dashboard
        const { data: sess } = await supabase.auth.getUser();
        let dest: "/dashboard" | "/" = "/";
        if (sess.user) {
          const { data: prof } = await supabase
            .from("profiles")
            .select("account_type")
            .eq("id", sess.user.id)
            .maybeSingle();
          if ((prof as { account_type?: string } | null)?.account_type === "business") {
            dest = "/dashboard";
          }
        }
        navigate({ to: dest });
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? friendlyError(err.message) : "Ndodhi një gabim");
    } finally {
      setBusy(false);
    }
  };

  const sendResetEmail = async () => {
    // For reset, accept identifier (email or username)
    const target = identifier || email;
    if (!target) { toast.error("Vendos email-in ose username-in fillimisht"); return; }
    const resolved = await resolveEmail(target);
    if (!resolved) { toast.error("Nuk gjetëm llogari me këtë email/username."); return; }
    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(resolved, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      toast.success("Të dërguam një email për të rivendosur fjalëkalimin ✉️");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? friendlyError(err.message) : "Dërgimi dështoi");
    } finally {
      setBusy(false);
    }
  };

  const sendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const p = normalizePhone(phone);
      const { error } = await supabase.auth.signInWithOtp({
        phone: p,
        options: {
          shouldCreateUser: mode === "signup",
          data:
            mode === "signup"
              ? { full_name: fullName, phone: p, account_type: accountType }
              : undefined,
        },
      });
      if (error) throw error;
      setOtpSent(true);
      toast.success("Kodi u dërgua me SMS");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Dërgimi i kodit dështoi");
    } finally {
      setBusy(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        phone: normalizePhone(phone),
        token: otp,
        type: "sms",
      });
      if (error) throw error;
      toast.success("Mirë se erdhe!");
      const { data: sess } = await supabase.auth.getUser();
      let dest: "/dashboard" | "/" = "/";
      if (sess.user) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("account_type")
          .eq("id", sess.user.id)
          .maybeSingle();
        if ((prof as { account_type?: string } | null)?.account_type === "business") {
          dest = "/dashboard";
        }
      }
      navigate({ to: dest });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Kod i pavlefshëm");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-[100svh] bg-background overflow-hidden">
      {/* Decorative blobs */}
      <div className="absolute -top-32 -right-24 w-80 h-80 rounded-full bg-gradient-primary opacity-25 blur-3xl pointer-events-none" aria-hidden />
      <div className="absolute top-1/3 -left-20 w-72 h-72 rounded-full bg-[oklch(0.78_0.16_80)]/30 blur-3xl pointer-events-none" aria-hidden />
      <div className="absolute inset-0 bg-gradient-mesh opacity-50 pointer-events-none" aria-hidden />

      <div className="relative max-w-[480px] mx-auto px-5 pb-8 min-h-[100svh] flex flex-col" style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 1.25rem)" }}>
        <div className="flex items-center justify-between mb-6">
          <Link to="/" className="inline-flex items-center gap-1 text-sm font-bold text-muted-foreground press-scale">
            <ArrowLeft className="w-4 h-4" /> Kthehu
          </Link>
          <Logo size={40} showWordmark={true} />
        </div>

        <div className="mb-5">
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold tracking-widest uppercase bg-primary-soft text-primary px-2.5 py-1 rounded-full mb-3">
            ⚡ Rezervo në sekonda
          </span>
          <h1 className="text-[32px] font-extrabold tracking-tight leading-[1.05] text-balance" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            {mode === "login" ? "Mirë se erdhe sërish 👋" : "Krijo llogarinë tënde"}
          </h1>
          <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
            {mode === "login" ? "Hyr për të rezervuar dhe menaxhuar shërbimet." : "Bashkohu me UPIO dhe rezervo në sekonda."}
          </p>
        </div>

        {/* Channel switch */}
        <div className="grid grid-cols-2 gap-1 p-1 glass hairline rounded-2xl mb-4 shadow-xs">
          {(["email", "phone"] as const).map((c) => (
            <button
              key={c}
              onClick={() => { setChannel(c); setOtpSent(false); }}
              className={`flex items-center justify-center gap-2 h-11 rounded-xl text-sm font-extrabold transition-all ${
                channel === c ? "bg-foreground text-background shadow-glow" : "text-muted-foreground"
              }`}
            >
              {c === "email" ? <Mail className="w-4 h-4" /> : <Phone className="w-4 h-4" />}
              {c === "email" ? "Email" : "Telefon"}
            </button>
          ))}
        </div>

        {channel === "email" ? (
          <form onSubmit={submitEmail} className="space-y-3">
            {mode === "signup" && (
              <AccountTypeToggle value={accountType} onChange={setAccountType} />
            )}
            {mode === "signup" && (
              <Field icon={UserIcon} placeholder="Emri i plotë" value={fullName} onChange={setFullName} />
            )}
            {mode === "signup" ? (
              <>
                <Field icon={Mail} type="email" placeholder="Email" value={email} onChange={setEmail} required />
                <Field icon={AtSign} placeholder="Username (opsional)" value={username} onChange={setUsername} />
                <Field icon={Lock} type="password" placeholder="Fjalëkalimi (min 8, shkronja + numër)" value={password} onChange={setPassword} required />
              </>
            ) : (
              <>
                <Field icon={AtSign} placeholder="Email ose username" value={identifier} onChange={setIdentifier} required />
                <Field icon={Lock} type="password" placeholder="Fjalëkalimi" value={password} onChange={setPassword} required />
                <label className="flex items-center gap-2 text-xs font-semibold text-muted-foreground select-none px-1">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="w-4 h-4 accent-primary rounded"
                  />
                  Më mba të kyçur në këtë pajisje
                </label>
              </>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-13 py-3.5 rounded-2xl bg-gradient-primary text-primary-foreground font-extrabold tracking-tight shadow-glow active:scale-[0.98] transition disabled:opacity-60 flex items-center justify-center gap-2 text-[15px]"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === "login" ? "Hyr →" : "Krijo llogari →"}
            </button>
            {mode === "login" && (
              <button
                type="button"
                onClick={sendResetEmail}
                disabled={busy}
                className="w-full text-xs font-bold text-muted-foreground hover:text-primary transition py-1"
              >
                Harrove fjalëkalimin?
              </button>
            )}
          </form>
        ) : (
          <form onSubmit={otpSent ? verifyOtp : sendOtp} className="space-y-3">
            {mode === "signup" && !otpSent && (
              <AccountTypeToggle value={accountType} onChange={setAccountType} />
            )}
            {mode === "signup" && !otpSent && (
              <Field icon={UserIcon} placeholder="Emri i plotë" value={fullName} onChange={setFullName} />
            )}
            <Field
              icon={Phone}
              type="tel"
              placeholder="Telefoni (p.sh. +355691234567)"
              value={phone}
              onChange={setPhone}
              required
              disabled={otpSent}
            />
            {otpSent && (
              <Field icon={KeyRound} placeholder="Kodi 6-shifror" value={otp} onChange={setOtp} required />
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-2xl bg-gradient-primary text-primary-foreground font-extrabold tracking-tight shadow-glow active:scale-[0.98] transition disabled:opacity-60 flex items-center justify-center gap-2 text-[15px]"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              {otpSent ? "Verifiko kodin" : "Dërgo kodin SMS"}
            </button>

            {otpSent && (
              <button
                type="button"
                onClick={() => { setOtpSent(false); setOtp(""); }}
                className="w-full text-xs text-muted-foreground py-2"
              >
                Përdor një numër tjetër
              </button>
            )}
          </form>
        )}

        <div className="text-center mt-6 text-sm">
          {mode === "login" ? (
            <>
              I ri në UPIO?{" "}
              <button
                onClick={() => {
                  setMode("signup");
                  setOtpSent(false);
                  navigate({ to: "/auth", search: { mode: "signup" } });
                }}
                className="font-bold text-primary"
              >
                Krijo llogari
              </button>
            </>
          ) : (
            <>
              Ke tashmë llogari?{" "}
              <button
                onClick={() => {
                  setMode("login");
                  setOtpSent(false);
                  navigate({ to: "/auth", search: { mode: "login" } });
                }}
                className="font-bold text-primary"
              >
                Hyr
              </button>
            </>
          )}
        </div>

        <div className="mt-auto pt-10">
          <p className="text-[11px] text-muted-foreground text-center leading-relaxed">
            Duke vazhduar pranon Kushtet e Përdorimit dhe<br />Politikën e Privatësisë së UPIO.
          </p>
        </div>
      </div>
    </div>
  );
}

function Field({
  icon: Icon,
  type = "text",
  ...rest
}: {
  icon: React.ComponentType<{ className?: string }>;
  type?: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  disabled?: boolean;
}) {
  return (
    <label className={`flex items-center gap-3 h-13 py-3.5 px-4 rounded-2xl bg-card hairline shadow-xs focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary transition ${rest.disabled ? "opacity-60" : ""}`}>
      <Icon className="w-4 h-4 text-muted-foreground shrink-0" />
      <input
        type={type}
        value={rest.value}
        onChange={(e) => rest.onChange(e.target.value)}
        placeholder={rest.placeholder}
        required={rest.required}
        disabled={rest.disabled}
        className="flex-1 bg-transparent outline-none text-sm font-medium placeholder:text-muted-foreground/70"
      />
    </label>
  );
}

function AccountTypeToggle({
  value,
  onChange,
}: {
  value: AccountType;
  onChange: (v: AccountType) => void;
}) {
  const opts: { id: AccountType; label: string; sub: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "personal", label: "Personale", sub: "Rezervo & ndiq", icon: UserIcon },
    { id: "business", label: "Biznes", sub: "Pranoj klientë", icon: Building2 },
  ];
  return (
    <div className="grid grid-cols-2 gap-2">
      {opts.map((o) => {
        const active = value === o.id;
        const Icon = o.icon;
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => onChange(o.id)}
            className={`relative flex flex-col items-start gap-1 p-3 rounded-2xl border-2 transition-all text-left press-scale ${
              active
                ? "border-primary bg-primary-soft shadow-glow"
                : "border-border bg-card hover:border-primary/30"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className={`w-8 h-8 rounded-xl flex items-center justify-center ${active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                <Icon className="w-4 h-4" />
              </span>
              <span className="text-[13px] font-extrabold tracking-tight">{o.label}</span>
              {active && <Sparkles className="w-3 h-3 text-primary ml-auto" />}
            </div>
            <span className="text-[10.5px] font-semibold text-muted-foreground">{o.sub}</span>
          </button>
        );
      })}
    </div>
  );
}