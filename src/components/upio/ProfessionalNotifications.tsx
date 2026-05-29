import { useEffect, useState } from "react";
import {
  Bell, X, Check, CheckCheck, Archive, Trash2, Filter, Settings,
  Calendar, MessageSquare, AlertCircle, CheckCircle2, Info, ShoppingCart,
  TrendingUp, Award, Heart, Clock
} from "lucide-react";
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
  metadata?: Record<string, any>;
  created_at: string;
};

type NotificationCategory = "all" | "bookings" | "messages" | "business" | "system" | "promotions";

const NOTIFICATION_CONFIG: Record<
  string,
  { icon: React.ReactNode; color: string; category: NotificationCategory }
> = {
  booking_confirmed: { icon: <CheckCircle2 className="w-4 h-4" />, color: "bg-green-100 text-green-800", category: "bookings" },
  booking_cancelled: { icon: <AlertCircle className="w-4 h-4" />, color: "bg-red-100 text-red-800", category: "bookings" },
  booking_pending: { icon: <Clock className="w-4 h-4" />, color: "bg-yellow-100 text-yellow-800", category: "bookings" },
  booking_completed: { icon: <CheckCircle2 className="w-4 h-4" />, color: "bg-green-100 text-green-800", category: "bookings" },
  
  message_received: { icon: <MessageSquare className="w-4 h-4" />, color: "bg-blue-100 text-blue-800", category: "messages" },
  reply_received: { icon: <MessageSquare className="w-4 h-4" />, color: "bg-blue-100 text-blue-800", category: "messages" },
  
  business_pending: { icon: <AlertCircle className="w-4 h-4" />, color: "bg-yellow-100 text-yellow-800", category: "business" },
  business_approved: { icon: <CheckCircle2 className="w-4 h-4" />, color: "bg-green-100 text-green-800", category: "business" },
  business_suspended: { icon: <AlertCircle className="w-4 h-4" />, color: "bg-red-100 text-red-800", category: "business" },
  
  promotion_available: { icon: <TrendingUp className="w-4 h-4" />, color: "bg-purple-100 text-purple-800", category: "promotions" },
  loyalty_points: { icon: <Award className="w-4 h-4" />, color: "bg-amber-100 text-amber-800", category: "promotions" },
  
  review_received: { icon: <Heart className="w-4 h-4" />, color: "bg-pink-100 text-pink-800", category: "system" },
  system_alert: { icon: <AlertCircle className="w-4 h-4" />, color: "bg-red-100 text-red-800", category: "system" },
  info: { icon: <Info className="w-4 h-4" />, color: "bg-blue-100 text-blue-800", category: "system" },
};

export function ProfessionalNotifications() {
  const { user } = useAuth();
  const [items, setItems] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [filter, setFilter] = useState<NotificationCategory>("all");
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!user) { setItems([]); return; }
    return watchTable({
      channelName: `notifications-pro-${user.id}`,
      filter: {
        event: "*",
        schema: "public",
        table: "notifications",
        filter: `user_id=eq.${user.id}`,
      },
      onPayload: (payload) => {
        if (payload.eventType === "INSERT" && Notification.permission === "granted") {
          new Notification("UPIO", { body: "Ke një njoftim të ri!" });
        }
        loadNotifications();
      },
      onPoll: loadNotifications,
      pollMs: 25_000,
    });
  }, [user]);

  const loadNotifications = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);
    setItems((data ?? []) as Notification[]);
  };

  if (!user || !mounted) return null;

  const unread = items.filter((n) => !n.read).length;
  const filteredItems = filter === "all" ? items : items.filter((n) => NOTIFICATION_CONFIG[n.type]?.category === filter);

  const markRead = async (id: string) => {
    await supabase.from("notifications").update({ read: true }).eq("id", id);
    await loadNotifications();
  };

  const markAllRead = async () => {
    const unreadIds = items.filter((n) => !n.read).map((n) => n.id);
    for (const id of unreadIds) {
      await supabase.from("notifications").update({ read: true }).eq("id", id);
    }
    await loadNotifications();
    toast.success("Të gjithë njoftimet u shënuan si të lexuar");
  };

  const deleteNotification = async (id: string) => {
    await supabase.from("notifications").delete().eq("id", id);
    await loadNotifications();
  };

  const getNotificationConfig = (type: string) => {
    return NOTIFICATION_CONFIG[type] || {
      icon: <Bell className="w-4 h-4" />,
      color: "bg-gray-100 text-gray-800",
      category: "system" as NotificationCategory,
    };
  };

  return (
    <>
      {/* Bell Button */}
      <button
        onClick={() => setOpen(true)}
        aria-label="Njoftimet"
        className="fixed z-[55] w-10 h-10 rounded-full bg-card/95 backdrop-blur-xl border border-border/70 shadow-soft flex items-center justify-center press-scale hover:shadow-md transition"
        style={{ top: "max(var(--app-safe-top, 1.4rem), 1.4rem)", right: "max(calc((100vw - 480px) / 2 + 0.75rem), 0.75rem)" }}
      >
        <Bell className="w-4 h-4" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[20px] h-[20px] px-1.5 rounded-full bg-red-500 text-white text-[11px] font-extrabold flex items-center justify-center shadow-lg">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {/* Modal */}
      {open && (
        <div
          className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm flex items-start justify-center px-3 py-4"
          style={{ paddingTop: "var(--app-safe-top-tight)" }}
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-[500px] bg-card border border-border rounded-2xl shadow-lg overflow-hidden pop-in"
            style={{ maxHeight: "calc(100svh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px) - 2rem)" }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-5 border-b border-border bg-gradient-to-r from-blue-50 to-indigo-50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-600 rounded-lg">
                  <Bell className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-gray-900">Njoftimet</h2>
                  {unread > 0 && <p className="text-sm text-gray-600">{unread} të pa lexuara</p>}
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1 hover:bg-white/50 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Toolbar */}
            <div className="p-3 border-b border-border flex items-center gap-2 flex-wrap bg-gray-50">
              {(["all", "bookings", "messages", "business", "promotions", "system"] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFilter(cat)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                    filter === cat
                      ? "bg-blue-600 text-white"
                      : "bg-white border border-border text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  {cat === "all"
                    ? "Të Gjithë"
                    : cat === "bookings"
                    ? "Rezervime"
                    : cat === "messages"
                    ? "Mesazhe"
                    : cat === "business"
                    ? "Biznesi"
                    : cat === "promotions"
                    ? "Promocione"
                    : "Sistemi"}
                </button>
              ))}
            </div>

            {/* Toolbar 2 */}
            {unread > 0 && (
              <div className="px-4 py-2 border-b border-border flex items-center justify-between text-sm">
                <button
                  onClick={markAllRead}
                  className="text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                >
                  <CheckCheck className="w-4 h-4" />
                  Shëno të gjithë si të lexuar
                </button>
              </div>
            )}

            {/* Notifications List */}
            <div className="overflow-y-auto" style={{ maxHeight: "calc(100svh - 280px)" }}>
              {filteredItems.length === 0 ? (
                <div className="p-12 text-center text-gray-500">
                  <Bell className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p>Nuk ka njoftimet</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {filteredItems.map((n) => {
                    const config = getNotificationConfig(n.type);
                    return (
                      <div
                        key={n.id}
                        className={`p-4 hover:bg-gray-50 transition cursor-pointer border-l-4 ${
                          !n.read ? "border-l-blue-600 bg-blue-50/30" : "border-l-transparent"
                        }`}
                        onClick={() => !n.read && markRead(n.id)}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`p-2 rounded-lg flex-shrink-0 ${config.color}`}>{config.icon}</div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-gray-900 text-sm">{n.title}</p>
                            <p className="text-sm text-gray-600 mt-1 line-clamp-2">{n.message}</p>
                            <time className="text-xs text-gray-500 mt-2 block">
                              {new Date(n.created_at).toLocaleString()}
                            </time>
                          </div>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            {!n.read && <div className="w-2 h-2 rounded-full bg-blue-600" />}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteNotification(n.id);
                              }}
                              className="p-1 hover:bg-red-100 rounded transition"
                            >
                              <X className="w-4 h-4 text-gray-400" />
                            </button>
                          </div>
                        </div>
                        {n.link && (
                          <Link
                            to={n.link}
                            onClick={() => setOpen(false)}
                            className="mt-2 text-sm text-blue-600 hover:text-blue-700 font-medium"
                          >
                            Shiko më shumë →
                          </Link>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
