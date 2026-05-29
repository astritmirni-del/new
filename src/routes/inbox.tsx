import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, MessageCircle, Send, Search, Sparkles, MoreVertical, Phone } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MobileShell } from "@/components/upio/MobileShell";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { watchTable } from "@/lib/supabase-realtime";

export const Route = createFileRoute("/inbox")({
  validateSearch: (s: Record<string, unknown>): { c?: string } => ({ c: (s.c as string) || undefined }),
  head: () => ({ meta: [{ title: "Mesazhe — UPIO" }] }),
  component: Inbox,
});

function Inbox() {
  const { user, loading: authLoading } = useAuth();
  const { c: activeId } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [threads, setThreads] = useState<any[]>([]);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [previews, setPreviews] = useState<Record<string, { content: string; created_at: string; sender_id: string }>>({});
  const [q, setQ] = useState("");

  const loadThreads = async () => {
    if (!user) return;
    // fetch conversations where user is customer OR owns the business
    const { data: ownedBiz } = await supabase.from("businesses").select("id").eq("owner_id", user.id);
    const ownedIds = (ownedBiz || []).map((b) => b.id);
    let query = supabase.from("conversations").select("*, businesses(name,category,cover_url,owner_id)").order("last_message_at", { ascending: false });
    if (ownedIds.length > 0) {
      query = query.or(`customer_id.eq.${user.id},business_id.in.(${ownedIds.join(",")})`);
    } else {
      query = query.eq("customer_id", user.id);
    }
    const { data } = await query;
    setThreads(data || []);
    setLoadingThreads(false);
    const ids = (data || []).map((t: any) => t.id);
    if (ids.length) {
      const { data: msgs } = await supabase
        .from("messages")
        .select("conversation_id,content,created_at,sender_id")
        .in("conversation_id", ids)
        .order("created_at", { ascending: false });
      const map: Record<string, any> = {};
      (msgs || []).forEach((m: any) => { if (!map[m.conversation_id]) map[m.conversation_id] = m; });
      setPreviews(map);
    }
  };

  useEffect(() => { loadThreads(); /* eslint-disable-next-line */ }, [user]);

  useEffect(() => {
    if (!user) return;
    return watchTable({
      channelName: "inbox-threads",
      filter: { event: "*", schema: "public", table: "conversations" },
      onPayload: () => loadThreads(),
      onPoll: loadThreads,
      pollMs: 20_000,
    });
    // eslint-disable-next-line
  }, [user]);

  if (authLoading) return <MobileShell><div className="text-center text-muted-foreground" style={{ paddingTop: "calc(var(--app-safe-top, 1.25rem) + 1rem)", paddingLeft: "1.25rem", paddingRight: "1.25rem", paddingBottom: "2.5rem" }}>Duke u ngarkuar…</div></MobileShell>;
  if (!user) return <MobileShell><div className="text-center" style={{ paddingTop: "calc(var(--app-safe-top, 1.25rem) + 1rem)", paddingLeft: "1.25rem", paddingRight: "1.25rem", paddingBottom: "2.5rem" }}><p className="mb-3">Hyr për të parë mesazhet.</p><Link to="/auth" className="text-primary font-bold">Hyr</Link></div></MobileShell>;

  if (activeId) {
    const thread = threads.find((t) => t.id === activeId);
    if (loadingThreads && !thread) {
      return <MobileShell hideTabBar><div className="p-10 text-center text-muted-foreground">Duke u ngarkuar…</div></MobileShell>;
    }
    return <ChatView convId={activeId} thread={thread} onBack={() => navigate({ search: {} })} userId={user.id} />;
  }

  const filtered = threads.filter((t) =>
    !q || (t.businesses?.name || "").toLowerCase().includes(q.toLowerCase())
  );

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    const now = new Date();
    const sameDay = d.toDateString() === now.toDateString();
    if (sameDay) return d.toLocaleTimeString("sq-AL", { hour: "2-digit", minute: "2-digit" });
    const yest = new Date(now); yest.setDate(now.getDate() - 1);
    if (d.toDateString() === yest.toDateString()) return "Dje";
    return d.toLocaleDateString("sq-AL", { day: "numeric", month: "short" });
  };

  return (
    <MobileShell>
      <header className="relative px-5 pb-3 app-safe-top">
        <div className="absolute inset-0 bg-gradient-mesh opacity-60 pointer-events-none" aria-hidden />
        <div className="relative">
          <p className="text-[10px] font-extrabold tracking-widest uppercase text-primary mb-1">Inbox</p>
          <h1 className="text-[26px] font-extrabold tracking-tight">Mesazhet e tua</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Bisedo direkt me bizneset</p>
          <div className="mt-4 flex items-center gap-2 bg-card hairline rounded-2xl px-3.5 py-2.5 shadow-xs">
            <Search className="w-4 h-4 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kërko bisedë…" className="flex-1 bg-transparent outline-none text-sm placeholder:text-muted-foreground" />
          </div>
        </div>
      </header>
      <div className="px-3 pt-2 space-y-1">
        {loadingThreads ? (
          [0,1,2,3].map((i) => <div key={i} className="h-20 rounded-2xl bg-muted/60 animate-pulse mx-2" />)
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 px-6">
            <div className="w-20 h-20 mx-auto rounded-3xl bg-primary-soft text-primary flex items-center justify-center mb-4">
              <MessageCircle className="w-9 h-9" />
            </div>
            <p className="font-extrabold text-base mb-1">{q ? "Asnjë rezultat" : "Asnjë mesazh ende"}</p>
            <p className="text-xs text-muted-foreground">{q ? "Provo një emër tjetër." : "Hap një biznes dhe shtyp \"Bisedo\" për të nisur."}</p>
          </div>
        ) : filtered.map((t) => {
          const prev = previews[t.id];
          const mine = prev?.sender_id === user.id;
          return (
            <button key={t.id} onClick={() => navigate({ search: { c: t.id } })} className="w-full flex items-center gap-3 px-3 py-3 rounded-2xl hover:bg-secondary/60 transition-colors text-left press-scale">
              <div className="relative w-14 h-14 rounded-2xl overflow-hidden shrink-0 bg-gradient-primary text-primary-foreground font-extrabold flex items-center justify-center text-lg shadow-xs">
                {t.businesses?.cover_url ? (
                  <img src={t.businesses.cover_url} alt={t.businesses?.name} className="absolute inset-0 w-full h-full object-cover" />
                ) : (
                  <span>{t.businesses?.name?.[0] || "?"}</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-extrabold text-[15px] truncate tracking-tight">{t.businesses?.name}</p>
                  <span className="text-[10px] text-muted-foreground font-bold shrink-0">{formatTime(t.last_message_at)}</span>
                </div>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {prev ? (
                    <>
                      {mine && <span className="font-bold text-foreground/70">Ti: </span>}
                      {prev.content}
                    </>
                  ) : (
                    <span className="italic">Pa mesazhe ende</span>
                  )}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </MobileShell>
  );
}

function ChatView({ convId, thread, onBack, userId }: { convId: string; thread: any; onBack: () => void; userId: string }) {
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadMsgs = () => {
      supabase.from("messages").select("*").eq("conversation_id", convId).order("created_at").then(({ data }) => setMessages(data || []));
    };
    return watchTable({
      channelName: `inbox-conv-${convId}`,
      filter: {
        event: "INSERT" as any,
        schema: "public",
        table: "messages",
        filter: `conversation_id=eq.${convId}`,
      },
      onPayload: (payload) => setMessages((m) => [...m, payload.new]),
      onPoll: loadMsgs,
      pollMs: 8_000,
    });
  }, [convId]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const send = async () => {
    if (!text.trim()) return;
    setSending(true);
    await supabase.from("messages").insert({ conversation_id: convId, sender_id: userId, content: text.trim() });
    setText("");
    setSending(false);
  };

  return (
    <MobileShell hideTabBar>
      <header className="px-4 pb-3 flex items-center gap-3 sticky top-0 glass z-30 hairline app-safe-top-tight">
        <button onClick={onBack} className="w-10 h-10 rounded-2xl bg-card hairline flex items-center justify-center press-scale">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="relative w-11 h-11 rounded-2xl overflow-hidden shrink-0 bg-gradient-primary text-primary-foreground font-extrabold flex items-center justify-center">
          {thread?.businesses?.cover_url ? (
            <img src={thread.businesses.cover_url} alt={thread?.businesses?.name} className="absolute inset-0 w-full h-full object-cover" />
          ) : (
            <span>{thread?.businesses?.name?.[0] || "?"}</span>
          )}
          <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-background" />
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="font-extrabold text-[15px] leading-tight tracking-tight truncate">{thread?.businesses?.name || "Bisedë"}</h1>
          <p className="text-[11px] text-emerald-600 font-bold flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Online</p>
        </div>
        <button className="w-10 h-10 rounded-2xl bg-card hairline flex items-center justify-center press-scale" aria-label="Më shumë">
          <MoreVertical className="w-5 h-5" />
        </button>
      </header>

      <div className="px-4 py-4 space-y-2 min-h-[60svh] bg-gradient-mesh">
        {messages.length === 0 && (
          <div className="text-center py-10 px-6">
            <div className="w-16 h-16 mx-auto rounded-3xl bg-card hairline shadow-card flex items-center justify-center mb-3">
              <Sparkles className="w-7 h-7 text-primary" />
            </div>
            <p className="text-sm font-bold mb-1">Nis bisedën!</p>
            <p className="text-xs text-muted-foreground">Pyet për disponueshmëri, çmime ose detaje shërbimi.</p>
          </div>
        )}
        {messages.map((m, idx) => {
          const mine = m.sender_id === userId;
          const prev = messages[idx - 1];
          const grouped = prev && prev.sender_id === m.sender_id;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"} ${grouped ? "mt-0.5" : "mt-2"}`}>
              <div className={`max-w-[78%] px-3.5 py-2 text-sm shadow-xs ${mine ? "bg-gradient-primary text-primary-foreground" : "bg-card hairline text-foreground"} ${mine ? `rounded-2xl ${grouped ? "rounded-br-md" : "rounded-br-md"}` : `rounded-2xl ${grouped ? "rounded-bl-md" : "rounded-bl-md"}`}`}>
                <p className="leading-relaxed whitespace-pre-wrap">{m.content}</p>
                <div className={`text-[10px] mt-0.5 ${mine ? "text-primary-foreground/70" : "text-muted-foreground"} text-right`}>
                  {new Date(m.created_at).toLocaleTimeString("sq-AL", { hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] px-3 pb-3 pt-2 glass hairline safe-bottom">
        <div className="flex items-center gap-2 safe-bottom">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Shkruaj mesazh…"
            className="flex-1 bg-card hairline rounded-full px-4 py-3 text-sm outline-none shadow-xs focus:ring-2 focus:ring-primary/30"
          />
          <button onClick={send} disabled={!text.trim() || sending} className="w-12 h-12 rounded-full bg-gradient-primary text-primary-foreground flex items-center justify-center shadow-glow disabled:opacity-50 press-scale">
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </MobileShell>
  );
}
