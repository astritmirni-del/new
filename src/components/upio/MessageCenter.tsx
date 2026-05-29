import { useState, useEffect, useCallback } from "react";
import { MessageSquare, Send, Search, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

type ConversationRow = {
  id: string;
  business_id: string;
  customer_id: string;
  last_message_at: string;
};

type ChatMessage = {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  read_at: string | null;
  created_at: string;
};

type LegacyMessage = {
  id: string;
  business_id: string;
  user_id: string;
  message_type: string;
  subject: string | null;
  body: string;
  read_at: string | null;
  created_at: string;
  is_from_business: boolean;
};

export function MessageCenter({ businessId, userId }: { businessId?: string; userId?: string }) {
  const { user } = useAuth();
  const [mode, setMode] = useState<"chat" | "legacy" | "empty">("chat");
  const [conversations, setConversations] = useState<ConversationRow[]>([]);
  const [customerNames, setCustomerNames] = useState<Record<string, string>>({});
  const [selectedConvoId, setSelectedConvoId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [legacyMessages, setLegacyMessages] = useState<LegacyMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [body, setBody] = useState("");

  const loadConversations = useCallback(async () => {
    let query = supabase
      .from("conversations")
      .select("id, business_id, customer_id, last_message_at")
      .order("last_message_at", { ascending: false })
      .limit(100);

    if (businessId) query = query.eq("business_id", businessId);
    if (userId) query = query.eq("customer_id", userId);

    const { data, error } = await query;
    if (error) return { error, convos: null as ConversationRow[] | null };

    const convos = (data ?? []) as ConversationRow[];
    const ids = [...new Set(convos.map((c) => c.customer_id))];
    if (ids.length) {
      const { data: profs } = await supabase.from("profiles").select("id, full_name, email").in("id", ids);
      const map: Record<string, string> = {};
      (profs ?? []).forEach((p) => {
        map[p.id] = p.full_name || p.email || `Klient ${p.id.slice(0, 8)}`;
      });
      setCustomerNames(map);
    } else {
      setCustomerNames({});
    }
    return { error: null, convos };
  }, [businessId, userId]);

  const loadLegacy = useCallback(async () => {
    let query = supabase.from("message_history").select("*").order("created_at", { ascending: false }).limit(200);
    if (businessId) query = query.eq("business_id", businessId);
    if (userId) query = query.eq("user_id", userId);
    const { data, error } = await query;
    if (error) return { error, rows: null as LegacyMessage[] | null };
    return { error: null, rows: (data ?? []) as LegacyMessage[] };
  }, [businessId, userId]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const convRes = await loadConversations();
      if (!convRes.error && convRes.convos) {
        setMode("chat");
        setConversations(convRes.convos);
        if (convRes.convos.length && !selectedConvoId) {
          setSelectedConvoId(convRes.convos[0].id);
        }
        setLegacyMessages([]);
        setLoading(false);
        return;
      }

      const legRes = await loadLegacy();
      if (!legRes.error && legRes.rows) {
        setMode("legacy");
        setLegacyMessages(legRes.rows);
        setConversations([]);
        setLoading(false);
        return;
      }

      const err = convRes.error || legRes.error;
      console.error("MessageCenter load", err);
      const code = (err as { code?: string })?.code ?? "";
      if (code === "42P01" || code === "PGRST205" || (err as Error)?.message?.includes("message_history")) {
        setMode("empty");
        setConversations([]);
        setLegacyMessages([]);
      } else {
        toast.error("Gabim në ngarkim të mesazheve");
      }
    } finally {
      setLoading(false);
    }
  }, [loadConversations, loadLegacy, selectedConvoId]);

  useEffect(() => {
    void loadAll();
  }, [businessId, userId]);

  useEffect(() => {
    if (mode !== "chat" || !selectedConvoId) {
      setChatMessages([]);
      return;
    }
    void (async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("id, conversation_id, sender_id, content, read_at, created_at")
        .eq("conversation_id", selectedConvoId)
        .order("created_at", { ascending: true })
        .limit(300);
      if (error) {
        toast.error(error.message);
        return;
      }
      setChatMessages((data ?? []) as ChatMessage[]);
    })();
  }, [selectedConvoId, mode]);

  const sendChatMessage = async () => {
    const trimmed = body.trim();
    if (!trimmed || !user?.id) return toast.error("Shkruani mesazhin");
    if (!selectedConvoId) return toast.error("Zgjidhni një bisedë");

    const { error } = await supabase.from("messages").insert({
      conversation_id: selectedConvoId,
      sender_id: user.id,
      content: trimmed,
    });
    if (error) return toast.error(error.message);

    setBody("");
    toast.success("Mesazhi u dërgua");
    const { data } = await supabase
      .from("messages")
      .select("id, conversation_id, sender_id, content, read_at, created_at")
      .eq("conversation_id", selectedConvoId)
      .order("created_at", { ascending: true });
    setChatMessages((data ?? []) as ChatMessage[]);
    void loadConversations().then((r) => {
      if (r.convos) setConversations(r.convos);
    });
  };

  const filteredConvos = conversations.filter((c) => {
    if (!searchQuery) return true;
    const name = customerNames[c.customer_id]?.toLowerCase() ?? "";
    return name.includes(searchQuery.toLowerCase());
  });

  const selectedConvo = conversations.find((c) => c.id === selectedConvoId);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-blue-600" />
          <h2 className="text-sm font-extrabold text-slate-900">Mesazhet</h2>
          {mode === "chat" && (
            <span className="text-[10px] font-bold uppercase text-slate-500">{conversations.length} biseda</span>
          )}
        </div>
        <button
          type="button"
          onClick={() => void loadAll()}
          className="text-xs font-bold text-blue-600 hover:underline"
        >
          Rifresko
        </button>
      </div>

      {loading ? (
        <p className="p-8 text-center text-sm text-slate-500">Duke ngarkuar…</p>
      ) : mode === "empty" ? (
        <p className="p-8 text-center text-sm text-slate-500">
          Nuk ka biseda ende. Klientët fillojnë chat nga faqja e biznesit ose inbox.
        </p>
      ) : mode === "legacy" ? (
        <div className="p-4 max-h-[50vh] overflow-y-auto space-y-2">
          {legacyMessages.length === 0 ? (
            <p className="text-sm text-slate-500 text-center">Nuk ka mesazhe në historik.</p>
          ) : (
            legacyMessages.map((m) => (
              <div key={m.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-sm">
                <p className="font-bold text-slate-800">{m.subject || "Mesazh"}</p>
                <p className="text-slate-600 mt-1">{m.body}</p>
                <p className="text-[10px] text-slate-400 mt-2">{new Date(m.created_at).toLocaleString()}</p>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="flex flex-col md:flex-row min-h-[320px]">
          <div className="md:w-1/3 border-b md:border-b-0 md:border-r border-slate-100 max-h-[280px] overflow-y-auto">
            <div className="p-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Kërko klient…"
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>
            {filteredConvos.length === 0 ? (
              <p className="p-4 text-xs text-slate-500 text-center">Nuk ka biseda</p>
            ) : (
              filteredConvos.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedConvoId(c.id)}
                  className={`w-full text-left px-3 py-3 border-b border-slate-50 transition ${
                    selectedConvoId === c.id ? "bg-blue-50" : "hover:bg-slate-50"
                  }`}
                >
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {customerNames[c.customer_id] ?? "Klient"}
                  </p>
                  <p className="text-[10px] text-slate-500">{new Date(c.last_message_at).toLocaleString()}</p>
                </button>
              ))
            )}
          </div>

          <div className="flex-1 flex flex-col min-h-[280px]">
            {selectedConvo ? (
              <>
                <div className="flex-1 overflow-y-auto p-4 space-y-2 bg-slate-50/50">
                  {chatMessages.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-8">Nuk ka mesazhe në këtë bisedë</p>
                  ) : (
                    chatMessages.map((m) => {
                      const isMine = m.sender_id === user?.id;
                      return (
                        <div
                          key={m.id}
                          className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                            isMine
                              ? "ml-auto bg-blue-600 text-white"
                              : "mr-auto bg-white border border-slate-200 text-slate-800"
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{m.content}</p>
                          <p className={`text-[10px] mt-1 ${isMine ? "text-blue-100" : "text-slate-400"}`}>
                            {new Date(m.created_at).toLocaleString()}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>
                <div className="p-3 border-t border-slate-100 flex gap-2">
                  <textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    rows={2}
                    placeholder="Shkruaj mesazh…"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm resize-none"
                  />
                  <button
                    type="button"
                    onClick={() => void sendChatMessage()}
                    disabled={!body.trim()}
                    className="h-10 w-10 shrink-0 rounded-xl bg-blue-600 text-white flex items-center justify-center disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <p className="flex-1 flex items-center justify-center text-sm text-slate-500">Zgjidh një bisedë</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
