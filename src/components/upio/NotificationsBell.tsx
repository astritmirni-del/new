import { useEffect, useState } from "react";
import { Bell, X, Check, CheckCheck } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { watchTable } from "@/lib/supabase-realtime";
import { useAuth } from "@/hooks/useAuth";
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

type BellProps = { variant?: "fixed" | "inline" };

export function NotificationsBell({ variant = "fixed" }: BellProps) {
  const { user } = useAuth();
  const [items, setItems] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [overlayTop, setOverlayTop] = useState<number | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      setOverlayTop(null);
      return;
    }
    // Try to position the overlay just below any sticky header used on pages
    const hdr = document.querySelector("header.app-safe-top-tight") as HTMLElement | null;
    if (hdr) {
      const rect = hdr.getBoundingClientRect();
      // add small gap
      setOverlayTop(Math.ceil(rect.bottom + 8));
    } else {
      // fallback to a reasonable top offset (64px)
      setOverlayTop(64);
    }
  }, [open]);

  useEffect(() => {
    if (!user) {
      setItems([]);
      return;
    }

    const load = async () => {
      const { data } = await supabase
        .from("notifications")
        .select("id,type,title,message,link,read,created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(30);
      setItems((data ?? []) as Notification[]);
    };

    return watchTable({
      channelName: `notifications-bell-${user.id}`,
      filter: {
        event: "*",
        schema: "public",
        table: "notifications",
        filter: `user_id=eq.${user.id}`,
      },
        onPayload: (payload) => {
        if (payload.eventType === "INSERT") {
          const n = payload.new as unknown as Notification;
          toast(n.title, { description: n.message });
        }
        void load();
      },
      onPoll: load,
      pollMs: 25_000,
    });
  }, [user]);

  if (!user || !mounted) return null;
  const unread = items.filter((n) => !n.read).length;

  const markRead = async (id: string) => {
    await supabase.from("notifications").update({ read: true }).eq("id", id);
  };
  const markAllRead = async () => {
    await supabase.from("notifications").update({ read: true }).eq("user_id", user.id).eq("read", false);
  };

  const btnClass =
    variant === "inline"
      ? "relative z-50 w-10 h-10 rounded-2xl bg-card hairline shadow-card flex items-center justify-center press-scale shrink-0"
      : "fixed z-[55] w-10 h-10 rounded-full bg-card/95 backdrop-blur-xl border border-border/70 shadow-soft flex items-center justify-center press-scale";

  const btnStyle =
    variant === "fixed"
      ? { top: "max(var(--app-safe-top, 1.4rem), 1.4rem)", right: "max(calc((100vw - 480px) / 2 + 0.75rem), 0.75rem)" }
      : undefined;

  return (
    <>
      {variant === "inline" ? (
        <Link to="/notifications" aria-label="Njoftimet" className={btnClass} style={btnStyle}>
          <Bell className="w-4 h-4" />
          {unread > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-extrabold flex items-center justify-center shadow-glow">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Link>
      ) : (
        <button
          onClick={() => setOpen(true)}
          aria-label="Njoftimet"
          className={btnClass}
          style={btnStyle}
        >
          <Bell className="w-4 h-4" />
          {unread > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-extrabold flex items-center justify-center shadow-glow">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Njoftimet"
          className="fixed inset-0 z-[90] bg-black/40 backdrop-blur-sm flex items-start justify-center px-3"
          style={overlayTop ? { paddingTop: `${overlayTop}px` } : undefined}
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-[460px] bg-background border border-border rounded-[2rem] shadow-pop overflow-hidden pop-in"
            style={{ maxHeight: "calc(100svh - 8rem - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px))", marginTop: "0.5rem" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-border/60 flex items-center gap-3">
              <h2 className="text-xl font-black flex-1">Njoftimet</h2>
              {unread > 0 && (
                <button onClick={markAllRead} className="text-xs font-bold text-primary flex items-center gap-1 press-scale">
                  <CheckCheck className="w-4 h-4" /> Lexo të gjitha
                </button>
              )}
              <Link
                to="/notifications"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpen(false);
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-700"
              >
                Shiko të gjitha
              </Link>
              <button onClick={() => setOpen(false)} className="p-1.5 rounded-full hover:bg-secondary/60 press-scale">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div
              className="overflow-y-auto divide-y divide-border/40"
              style={{ maxHeight: "calc(100svh - 10rem - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px))" }}
            >
              {items.length === 0 ? (
                <div className="py-16 text-center px-6">
                  <div className="text-6xl mb-4 opacity-60">😴</div>
                  <p className="text-base font-black mb-2">Asnjë njoftim</p>
                  <p className="text-xs text-muted-foreground">Njoftimet e reja shfaqen këtu.</p>
                </div>
              ) : (
                items.map((n) => {
                  const Item = (
                    <div className={`px-4 py-3 transition ${n.read ? "" : "bg-primary/5"}`}>
                      <div className="flex items-start gap-3">
                        <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${n.read ? "bg-transparent" : "bg-primary"}`} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                              n.type === "booking" ? "bg-blue-500/10 text-blue-700" :
                              n.type === "review" ? "bg-amber-500/10 text-amber-700" :
                              n.type === "promotion" ? "bg-emerald-500/10 text-emerald-700" :
                              n.type === "team_invite" ? "bg-purple-500/10 text-purple-700" :
                              "bg-secondary text-secondary-foreground"
                            }`}>
                              {n.type}
                            </span>
                            <p className="text-[10px] text-muted-foreground/70">{timeAgo(n.created_at)}</p>
                          </div>
                          <p className="text-sm font-bold leading-tight">{n.title}</p>
                          <p className="text-xs text-muted-foreground mt-1 leading-snug">{n.message}</p>
                        </div>
                        {!n.read && (
                          <button
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); void markRead(n.id); }}
                            className="p-1.5 rounded-full hover:bg-secondary press-scale shrink-0"
                            aria-label="Shëno si të lexuar"
                          >
                            <Check className="w-4 h-4 text-muted-foreground" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                  return n.link ? (
                    <Link key={n.id} to={n.link} onClick={() => { void markRead(n.id); setOpen(false); }} className="block press-scale">
                      {Item}
                    </Link>
                  ) : (
                    <div key={n.id} onClick={() => void markRead(n.id)} className="cursor-pointer">
                      {Item}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function timeAgo(iso: string): string {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "tani";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min më parë`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} orë më parë`;
  const d = Math.floor(h / 24);
  return `${d} ditë më parë`;
}
