import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Gift, Copy, Share2, Check, Users, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { MobileShell } from "@/components/upio/MobileShell";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/referrals")({
  component: ReferralsPage,
  head: () => ({ meta: [{ title: "Fto miq — UPIO" }] }),
});

type Ref = {
  id: string;
  referred_id: string;
  reward_points: number;
  status: string;
  created_at: string;
};

function ReferralsPage() {
  const { user, loading: authLoading } = useAuth();
  const [code, setCode] = useState<string>("");
  const [refs, setRefs] = useState<Ref[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: prof }, { data: list }] = await Promise.all([
        supabase.from("profiles").select("referral_code").eq("id", user.id).maybeSingle(),
        supabase.from("referrals").select("*").eq("referrer_id", user.id).order("created_at", { ascending: false }),
      ]);
      setCode(prof?.referral_code || "");
      setRefs((list as Ref[]) || []);
      setLoading(false);
    })();
  }, [user]);

  if (authLoading) return null;
  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Link to="/auth" className="rounded-lg bg-primary px-4 py-2 text-primary-foreground">Hyr</Link>
      </div>
    );
  }

  const link = typeof window !== "undefined" ? `${window.location.origin}/auth?ref=${code}` : "";
  const totalEarned = refs.filter((r) => r.status === "completed").reduce((s, r) => s + r.reward_points, 0);

  const copy = async () => {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    toast.success("Linku u kopjua!");
    setTimeout(() => setCopied(false), 2000);
  };

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "UPIO — Rezervime në sekonda",
          text: `Bashkohu me UPIO me kodin tim ${code} dhe fito 100 pikë bonus!`,
          url: link,
        });
      } catch {}
    } else {
      copy();
    }
  };

  return (
    <MobileShell>
      <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-border bg-background/95 px-4 py-3 backdrop-blur app-safe-top-tight">
        <Link to="/profile" className="rounded-full p-2 hover:bg-muted">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-base font-bold">Fto miq</h1>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 p-4">
        {/* Hero */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/90 via-primary to-primary/70 p-6 text-primary-foreground shadow-soft">
          <div className="absolute -right-6 -top-6 h-32 w-32 rounded-full bg-white/15 blur-2xl" />
          <Gift className="h-10 w-10" />
          <h2 className="mt-3 text-2xl font-extrabold leading-tight">Fito 100 pikë për çdo mik</h2>
          <p className="mt-1 text-sm opacity-90">Sa herë që një mik regjistrohet me kodin tënd dhe bën rezervimin e parë, fitoni të dy pikë cashback.</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-border bg-card p-4 shadow-soft">
            <div className="flex items-center gap-2 text-muted-foreground"><Users className="h-4 w-4" /><span className="text-xs font-semibold">Të ftuar</span></div>
            <p className="mt-1 text-2xl font-extrabold">{refs.length}</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4 shadow-soft">
            <div className="flex items-center gap-2 text-muted-foreground"><Sparkles className="h-4 w-4" /><span className="text-xs font-semibold">Pikë të fituara</span></div>
            <p className="mt-1 text-2xl font-extrabold text-primary">{totalEarned}</p>
          </div>
        </div>

        {/* Code */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Kodi yt</p>
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="font-mono text-3xl font-extrabold tracking-widest text-foreground">{code || "----"}</span>
            <button onClick={copy} className="rounded-lg p-2 hover:bg-muted" aria-label="Kopjo">
              {copied ? <Check className="h-5 w-5 text-primary" /> : <Copy className="h-5 w-5" />}
            </button>
          </div>
          <div className="mt-3 truncate rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">{link}</div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button onClick={copy} variant="outline" size="sm"><Copy className="mr-2 h-4 w-4" />Kopjo</Button>
            <Button onClick={share} size="sm"><Share2 className="mr-2 h-4 w-4" />Shpërndaj</Button>
          </div>
        </div>

        {/* History */}
        <div>
          <h3 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Historiku</h3>
          {loading ? (
            <p className="text-center text-sm text-muted-foreground">Po ngarkohet…</p>
          ) : refs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-6 text-center">
              <p className="text-sm text-muted-foreground">Ende pa ftesa. Shpërndaje kodin tënd!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {refs.map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold">Mik i ftuar</p>
                    <p className="text-[11px] text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-primary">+{r.reward_points} pikë</p>
                    <p className="text-[11px] capitalize text-muted-foreground">{r.status}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </MobileShell>
  );
}