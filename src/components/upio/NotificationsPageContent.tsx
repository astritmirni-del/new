import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Bell, CheckCheck, Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { watchTable } from "@/lib/supabase-realtime";
import { toast } from "sonner";

type Notification = {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  read: boolean;
  created_at: string;
};

function fmtTime(iso: string) {
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "Sapo";
  if (m < 60) return `${m} min më parë`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} orë më parë`;
  return d.toLocaleDateString("sq-AL", { day: "numeric", month: "short" });
}

export function NotificationsPageContent() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    const load = async () => {
      const { data } = await supabase
        .from("notifications")
        .select("id,type,title,message,link,read,created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(80);
      setItems((data ?? []) as Notification[]);
      setLoading(false);
    };
    void load();
    return watchTable({
      channelName: `notif-page-${user.id}`,
      filter: {
        event: "*",
        schema: "public",
        table: "notifications",
        filter: `user_id=eq.${user.id}`,
      },
      onPayload: () => void load(),
      onPoll: load,
      pollMs: 25_000,
    });
  }, [user]);

  const markRead = async (id: string) => {
    await supabase.from("notifications").update({ read: true }).eq("id", id);
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllRead = async () => {
    if (!user) return;
    await supabase.from("notifications").update({ read: true }).eq("user_id", user.id).eq("read", false);
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    toast.success("Të gjitha u shënuan si të lexuara");
  };

  if (!user) {
    return (
      <div className="min-h-[100dvh] flex flex-col" style={{ paddingTop: "calc(var(--app-safe-top) + 0.05rem)" }}>
        <PageHeader onBack={() => navigate({ to: "/" })} />
        <div className="flex-1 flex flex-col items-center justify-center px-8 text-center">
          <Bell className="w-12 h-12 text-muted-foreground mb-4" />
          <h2 className="text-lg font-extrabold">Hyr për njoftime</h2>
          <p className="text-sm text-muted-foreground mt-2">Rezervimet dhe përditësimet shfaqen këtu pas hyrjes.</p>
          <Link to="/auth" search={{ mode: "login" } as never} className="mt-6 px-6 py-3 rounded-full bg-foreground text-background font-extrabold text-sm">
            Hyr
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] flex flex-col pb-28" style={{ paddingTop: "calc(var(--app-safe-top) + 0.05rem)" }}>
      <PageHeader
        onBack={() => navigate({ to: "/" })}
        extra={
          items.some((n) => !n.read) ? (
            <button
              type="button"
              onClick={() => void markAllRead()}
              className="text-xs font-extrabold text-primary flex items-center gap-1 press-scale"
            >
              <CheckCheck className="w-4 h-4" /> Lexo të gjitha
            </button>
          ) : null
        }
      />

      {loading ? (
        <div className="flex-1 flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center px-8 text-center pop-in">
          <div className="w-56 h-40 rounded-3xl bg-gradient-mesh flex items-center justify-center mb-6 shadow-glow">
            <Bell className="w-16 h-16 text-primary/80" />
          </div>
          <h2 className="text-xl font-extrabold tracking-tight">Nuk ka përditësime tani</h2>
          <p className="text-sm text-muted-foreground mt-2 max-w-xs leading-relaxed">
            Rishiko më vonë për rezervime, oferta dhe lajme nga bizneset që ndjek.
          </p>
          <Link to="/browse" search={{ list: "popular" }} className="mt-8 px-5 py-3 rounded-full bg-primary text-primary-foreground font-extrabold text-sm press-scale">
            Shfleto bizneset
          </Link>
        </div>
      ) : (
        <ul className="px-4 space-y-2 pt-2">
          {items.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => {
                  void markRead(n.id);
                  if (!n.link) return;
                  if (n.link.startsWith("/")) {
                    navigate({ to: n.link as any });
                    return;
                  }
                  window.location.href = n.link;
                }}
                className={`w-full text-left p-4 rounded-2xl border transition press-scale ${
                  n.read ? "bg-card border-border/60" : "bg-primary-soft border-primary/30 shadow-soft"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-extrabold text-sm">{n.title}</p>
                  <span className="text-[10px] text-muted-foreground shrink-0">{fmtTime(n.created_at)}</span>
                </div>
                <p className="text-sm text-muted-foreground mt-1 leading-snug">{n.message}</p>
                {!n.read && <span className="inline-block mt-2 w-2 h-2 rounded-full bg-primary" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function PageHeader({ onBack, extra }: { onBack: () => void; extra?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-xl border-b border-border/50">
      <div className="px-4 py-3 flex items-center gap-3 app-safe-top-tight">
        <button
          type="button"
          onClick={onBack}
          className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center press-scale"
          aria-label="Mbrapa"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="flex-1 text-2xl font-black tracking-tight">Njoftimet</h1>
        {extra ?? (
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center press-scale"
            aria-label="Mbyll"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>
    </header>
  );
}
