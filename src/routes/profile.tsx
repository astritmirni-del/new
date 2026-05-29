import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MobileShell } from "@/components/upio/MobileShell";
import { NotificationsBell } from "@/components/upio/NotificationsBell";
import { Crown, ChevronRight, Eye, Heart, Wallet, Bell, Shield, HelpCircle, LogOut, Building2, Globe, ShieldCheck, Sun, Moon, Check, Sparkles, MapPin, Gift, Calendar, Star, Award, Edit3 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/i18n/I18nProvider";
import VerifiedBadge from "@/components/upio/VerifiedBadge";
import { resolveVerification, VerifiedUsername } from "@/components/upio/VerifiedUsername";
import { getLocalVerificationOverride } from "@/lib/verification";
import { LANGS } from "@/i18n/translations";
import { toast } from "sonner";

export const Route = createFileRoute("/profile")({
  validateSearch: (s: Record<string, unknown>): { previewUserId?: string } => ({
    previewUserId: typeof s.previewUserId === "string" ? s.previewUserId : undefined,
  }),
  head: () => ({ meta: [{ title: "Profili — UPIO" }] }),
  component: Profile,
});

function Profile() {
  const { user, roles, signOut, loading, isBusiness } = useAuth();
  const { previewUserId } = Route.useSearch();
  const navigate = useNavigate();
  const { t, lang, setLang } = useI18n();
  const [fullName, setFullName] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [vipTier, setVipTier] = useState<string>("none");
  const [profileIsVerified, setProfileIsVerified] = useState<boolean>(false);
  const [profileVerifiedTier, setProfileVerifiedTier] = useState<string | null>(null);
  const [profileVerification, setProfileVerification] = useState<"blue_verified" | "gold_verified" | "none" | null>(null);
  const [stats, setStats] = useState({ bookings: 0, reviews: 0, favorites: 0, points: 0 });
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    (typeof window !== "undefined" && (localStorage.getItem("upio_theme") as "light" | "dark")) || "light"
  );
  const [showLang, setShowLang] = useState(false);

  const isPreview = Boolean(previewUserId && (roles.includes("admin") || roles.includes("moderator")));
  const targetUserId = isPreview ? previewUserId : user?.id;

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("upio_theme", theme);
    if (!isPreview && user) supabase.from("profiles").update({ theme }).eq("id", user.id).then(() => {});
  }, [theme, user, isPreview]);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  useEffect(() => {
    if (!targetUserId) return;
    (async () => {
      const [{ data: prof }, bk, rv, fv, ly] = await Promise.all([
        supabase.from("profiles").select("full_name, vip_tier, avatar_url, is_verified, verification_tier, verification").eq("id", targetUserId).maybeSingle(),
        supabase.from("bookings").select("id", { count: "exact", head: true }).eq("user_id", targetUserId),
        supabase.from("reviews").select("id", { count: "exact", head: true }).eq("user_id", targetUserId),
        supabase.from("user_favorites").select("id", { count: "exact", head: true }).eq("user_id", targetUserId),
        supabase.from("loyalty_accounts").select("points_balance").eq("user_id", targetUserId).maybeSingle(),
      ]);
      const override = targetUserId ? getLocalVerificationOverride("user", targetUserId) : null;
      const enrichedProfile = override ? { ...(prof ?? {}), ...(override as Record<string, unknown>) } : prof;

      setFullName((enrichedProfile as { full_name?: string } | null)?.full_name ?? "");
      setAvatarUrl((enrichedProfile as { avatar_url?: string } | null)?.avatar_url ?? null);
      setVipTier((enrichedProfile as { vip_tier?: string } | null)?.vip_tier ?? "none");
      setProfileIsVerified(Boolean((enrichedProfile as any)?.is_verified));
      setProfileVerifiedTier((enrichedProfile as any)?.verification_tier ?? (enrichedProfile as any)?.verified_tier ?? null);
      setProfileVerification(resolveVerification((enrichedProfile as any)?.verification, (enrichedProfile as any)?.verification_tier ?? (enrichedProfile as any)?.verified_tier, Boolean((enrichedProfile as any)?.is_verified), (enrichedProfile as any)?.badges ?? null));
      setStats({
        bookings: bk.count ?? 0,
        reviews: rv.count ?? 0,
        favorites: fv.count ?? 0,
        points: ly.data?.points_balance ?? 0,
      });
    })();
  }, [targetUserId]);

  const displayName = fullName || (isPreview ? "Preview" : user?.email?.split("@")[0]) || "Guest";
  const profileBadgeTier = profileVerification === "gold_verified" ? "gold" : profileVerification === "blue_verified" ? "blue" : "unverified";
  const initial = displayName.charAt(0).toUpperCase();
  const isVipRole = roles.includes("vip_user");
  const isVip = isVipRole || (vipTier && vipTier !== "none");
  const roleLabel = roles.includes("admin")
    ? "Administrator"
    : roles.includes("moderator")
    ? "Moderator"
    : roles.includes("business_owner")
    ? "Pronar Biznesi"
    : roles.includes("business_staff")
    ? "Staff Biznesi"
    : isVipRole
    ? "Përdorues VIP"
    : isVip ? `VIP ${vipTier.toUpperCase()}` : "Anëtar";

  const showAdmin = roles.includes("admin") || roles.includes("moderator");

  async function requestVip() {
    if (!user) return;
    const { error } = await supabase.from("support_tickets").insert({
      user_id: user.id,
      subject: "Kërkesë për VIP",
      message: "Dëshiroj të bëhem përdorues VIP. Ju lutem më shqyrtoni.",
      category: "vip_request",
      priority: "high",
    });
    if (error) toast.error("Nuk u dërgua kërkesa");
    else toast.success("Kërkesa u dërgua te administratori");
  }

  return (
    <MobileShell hideBell>
      {/* Premium header w/ gradient mesh */}
      <header className="relative px-5 pb-3 overflow-hidden app-safe-top">
        <div className="absolute -top-20 -right-16 w-72 h-72 rounded-full bg-gradient-primary opacity-20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-10 w-64 h-64 rounded-full bg-gradient-vip opacity-15 blur-3xl pointer-events-none" />
        <div className="relative flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.25em] text-muted-foreground">UPIO</p>
            <h1 className="text-3xl font-extrabold tracking-tight" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Profili</h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <NotificationsBell variant="inline" />
            {showAdmin && (
              <Link to="/admin" className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider px-2.5 h-8 rounded-full bg-foreground text-background press-scale">
                <ShieldCheck className="w-3 h-3" /> Admin
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* User card */}
      <div className="mx-5 p-5 rounded-3xl bg-gradient-hero text-primary-foreground shadow-glow relative overflow-hidden mb-5">
        <div className="absolute inset-0 bg-gradient-mesh opacity-40 pointer-events-none" />
        <div className="absolute -right-12 -bottom-12 w-44 h-44 rounded-full bg-white/10" />
        <div className="absolute -left-8 -top-8 w-28 h-28 rounded-full bg-white/5" />
        <div className="relative flex items-center gap-4">
          <div className="relative">
            <div className="rounded-full p-0.5 bg-gradient-to-r from-emerald-400 via-blue-500 to-purple-600">
              <div className="w-[92px] h-[92px] rounded-full bg-white/10 backdrop-blur flex items-center justify-center text-4xl font-extrabold border-2 border-white/30 shadow-pop overflow-hidden transition-transform duration-300">
                {avatarUrl ? <img loading="lazy" decoding="async" src={avatarUrl} alt="" className="w-full h-full object-cover" /> : initial}
              </div>
            </div>
            {isVip && (
              <span className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-gradient-vip flex items-center justify-center border-2 border-white shadow-soft">
                <Crown className="w-3.5 h-3.5 text-white" />
              </span>
            )}
            {profileIsVerified && (
              <span className="absolute -bottom-1 -left-3">
                <VerifiedBadge tier={profileBadgeTier} size={28} />
              </span>
            )}
            <button onClick={() => navigate({ to: "/profile/edit" })} aria-label="Ndrysho avatar" className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 bg-white/95 text-foreground p-1.5 rounded-full shadow-sm border border-border transition-opacity hover:opacity-95">
              <Edit3 className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-extrabold text-xl leading-tight truncate">
              <VerifiedUsername name={displayName} verification={profileVerification ?? "none"} className="max-w-full" />
            </p>
            <p className="text-xs opacity-90 truncate">{isPreview ? "Preview mode" : user?.email}</p>
            <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/20 backdrop-blur">
              {isVip && <Crown className="w-2.5 h-2.5" />} {roleLabel}
            </span>
          </div>
        </div>
        <div className="relative mt-4 flex gap-2">
          {!isPreview && (
            <Link to="/profile/edit" className="flex-1 bg-white/95 text-foreground text-xs font-extrabold py-2.5 rounded-full press-scale shadow-soft text-center">
              {t("edit_profile")}
            </Link>
          )}
          {!isPreview && !isVip && !isBusiness && (
            <button onClick={requestVip} className="flex-1 bg-gradient-vip text-white text-xs font-extrabold py-2.5 rounded-full flex items-center justify-center gap-1 shadow-soft press-scale">
              <Crown className="w-3.5 h-3.5" /> {t("become_vip")}
            </button>
          )}
          {isPreview && (
            <div className="flex-1 bg-primary/10 text-primary text-xs font-semibold py-2.5 rounded-full flex items-center justify-center gap-2 border border-primary/20">
              <Eye className="w-4 h-4" /> Preview si përdorues
            </div>
          )}
        </div>
      </div>

      {/* Stats — only personal accounts */}
      {!isBusiness && (
      <div className="mx-5 grid grid-cols-4 gap-2 mb-6">
        {[
          { l: "Rezervime", v: stats.bookings, icon: Calendar },
          { l: "Vlerësime", v: stats.reviews, icon: Star },
          { l: "Favorite", v: stats.favorites, icon: Heart },
          { l: "Pikë", v: stats.points, icon: Award, accent: true },
        ].map((s) => (
          <div key={s.l} className={`text-center rounded-2xl py-3 px-1 shadow-soft border ${s.accent ? "bg-primary/10 border-primary/30" : "bg-card border-border"}`}>
            <s.icon className={`w-3.5 h-3.5 mx-auto mb-1 ${s.accent ? "text-primary" : "text-muted-foreground"}`} />
            <p className="text-base font-extrabold leading-none">{s.v}</p>
            <p className="text-[10px] text-muted-foreground font-semibold mt-0.5">{s.l}</p>
          </div>
        ))}
      </div>
      )}

      {/* Menu */}
      {showAdmin && (
        <section className="px-5 mb-5">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2 px-1">Staff</h3>
          <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-soft">
            <Link to="/admin" className="flex items-center gap-3 px-4 py-3.5">
              <ShieldCheck className="w-4.5 h-4.5 text-primary" />
              <span className="flex-1 text-sm font-semibold">{t("admin_panel")}</span>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </Link>
          </div>
        </section>
      )}

      {/* Personal-only menu */}
      {!isBusiness && (
      <section className="px-5 mb-5">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2 px-1">{t("account")}</h3>
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-soft">
          <Link to="/favorites" className="flex items-center gap-3 px-4 py-3.5 border-b border-border">
            <Heart className="w-4.5 h-4.5 text-primary" /><span className="flex-1 text-sm font-semibold">{t("favorites")}</span><ChevronRight className="w-4 h-4 text-muted-foreground" />
          </Link>
          <Link to="/loyalty" className="flex items-center gap-3 px-4 py-3.5 border-b border-border">
            <Sparkles className="w-4.5 h-4.5 text-primary" /><span className="flex-1 text-sm font-semibold">Pikët e mia</span><ChevronRight className="w-4 h-4 text-muted-foreground" />
          </Link>
          <Link to="/map" className="flex items-center gap-3 px-4 py-3.5 border-b border-border">
            <MapPin className="w-4.5 h-4.5 text-primary" /><span className="flex-1 text-sm font-semibold">Hartë biznesesh</span><ChevronRight className="w-4 h-4 text-muted-foreground" />
          </Link>
          <Link to="/waitlist" className="flex items-center gap-3 px-4 py-3.5 border-b border-border">
            <Bell className="w-4.5 h-4.5 text-primary" /><span className="flex-1 text-sm font-semibold">Lista e pritjes</span><ChevronRight className="w-4 h-4 text-muted-foreground" />
          </Link>
          <Link to="/referrals" className="flex items-center gap-3 px-4 py-3.5 border-b border-border">
            <Gift className="w-4.5 h-4.5 text-primary" /><span className="flex-1 text-sm font-semibold">Fto miq & fito pikë</span><ChevronRight className="w-4 h-4 text-muted-foreground" />
          </Link>
          <Link to="/support" className="flex items-center gap-3 px-4 py-3.5 border-b border-border">
            <Wallet className="w-4.5 h-4.5 text-primary" /><span className="flex-1 text-sm font-semibold">Mbështetje</span><ChevronRight className="w-4 h-4 text-muted-foreground" />
          </Link>
          <div className="flex items-center gap-3 px-4 py-3.5 border-b border-border">
            <Wallet className="w-4.5 h-4.5 text-primary" /><span className="flex-1 text-sm font-semibold">{t("payments")}</span>
          </div>
          <Link to="/profile/notifications" className="flex items-center gap-3 px-4 py-3.5">
            <Bell className="w-4.5 h-4.5 text-primary" /><span className="flex-1 text-sm font-semibold">{t("notifications")}</span><ChevronRight className="w-4 h-4 text-muted-foreground" />
          </Link>
        </div>
      </section>
      )}

      {/* Business panel — only for business owners */}
      {isBusiness && (
      <section className="px-5 mb-5">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2 px-1">{t("for_business")}</h3>
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-soft">
          <Link to="/dashboard" className="flex items-center gap-3 px-4 py-3.5 border-b border-border">
            <Building2 className="w-4.5 h-4.5 text-primary" /><span className="flex-1 text-sm font-semibold">{t("business_panel")}</span><ChevronRight className="w-4 h-4 text-muted-foreground" />
          </Link>
          <Link to="/inbox" className="flex items-center gap-3 px-4 py-3.5 border-b border-border">
            <Bell className="w-4.5 h-4.5 text-primary" /><span className="flex-1 text-sm font-semibold">Mesazhet me klientët</span><ChevronRight className="w-4 h-4 text-muted-foreground" />
          </Link>
          <Link to="/support" className="flex items-center gap-3 px-4 py-3.5">
            <HelpCircle className="w-4.5 h-4.5 text-primary" /><span className="flex-1 text-sm font-semibold">Mbështetje për biznes</span><ChevronRight className="w-4 h-4 text-muted-foreground" />
          </Link>
        </div>
      </section>
      )}

      {/* Settings: language + theme */}
      <section className="px-5 mb-5">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2 px-1">{t("settings")}</h3>
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-soft">
          <button onClick={() => setShowLang((s) => !s)} className="w-full flex items-center gap-3 px-4 py-3.5 border-b border-border text-left">
            <Globe className="w-4.5 h-4.5 text-primary" />
            <span className="flex-1 text-sm font-semibold">{t("language")}</span>
            <span className="text-xs text-muted-foreground">{LANGS.find((l) => l.code === lang)?.flag} {LANGS.find((l) => l.code === lang)?.label}</span>
          </button>
          {showLang && (
            <div className="bg-muted/30 border-b border-border">
              {LANGS.map((l) => (
                <button
                  key={l.code}
                  onClick={() => { setLang(l.code); setShowLang(false); toast.success(t("saved")); }}
                  className="w-full flex items-center gap-3 px-6 py-2.5 text-sm hover:bg-muted/50"
                >
                  <span className="text-base">{l.flag}</span>
                  <span className="flex-1 text-left">{l.label}</span>
                  {lang === l.code && <Check className="w-4 h-4 text-primary" />}
                </button>
              ))}
            </div>
          )}
          <button
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            className="w-full flex items-center gap-3 px-4 py-3.5 border-b border-border text-left"
          >
            {theme === "light" ? <Sun className="w-4.5 h-4.5 text-primary" /> : <Moon className="w-4.5 h-4.5 text-primary" />}
            <span className="flex-1 text-sm font-semibold">{t("theme")}</span>
            <span className="text-xs text-muted-foreground">{theme === "light" ? t("light") : t("dark")}</span>
          </button>
          <Link to="/profile/security" className="flex items-center gap-3 px-4 py-3.5 border-b border-border">
            <ShieldCheck className="w-4.5 h-4.5 text-primary" /><span className="flex-1 text-sm font-semibold">Llogaria & siguria</span><ChevronRight className="w-4 h-4 text-muted-foreground" />
          </Link>
          <Link to="/legal/privacy" className="flex items-center gap-3 px-4 py-3.5 border-b border-border">
            <Shield className="w-4.5 h-4.5 text-primary" /><span className="flex-1 text-sm font-semibold">{t("privacy")}</span><ChevronRight className="w-4 h-4 text-muted-foreground" />
          </Link>
          <Link to="/legal/terms" className="flex items-center gap-3 px-4 py-3.5 border-b border-border">
            <ShieldCheck className="w-4.5 h-4.5 text-primary" /><span className="flex-1 text-sm font-semibold">Kushtet e përdorimit</span><ChevronRight className="w-4 h-4 text-muted-foreground" />
          </Link>
          <Link to="/support" className="flex items-center gap-3 px-4 py-3.5">
            <HelpCircle className="w-4.5 h-4.5 text-primary" /><span className="flex-1 text-sm font-semibold">{t("help_center")}</span><ChevronRight className="w-4 h-4 text-muted-foreground" />
          </Link>
        </div>
      </section>

      <div className="px-5 mb-4">
        <button
          onClick={async () => { await signOut(); navigate({ to: "/auth" }); }}
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-destructive font-bold text-sm border border-border bg-card press-scale"
        >
          <LogOut className="w-4 h-4" /> {t("logout")}
        </button>
      </div>
      <p className="text-center text-[10px] text-muted-foreground mb-4">UPIO v1.0 · Krijuar për rezervime, ndërtuar për jetën</p>
    </MobileShell>
  );
}
