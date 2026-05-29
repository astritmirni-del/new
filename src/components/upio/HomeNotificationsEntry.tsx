import { Link } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { watchTable } from "@/lib/supabase-realtime";

export function HomeNotificationsEntry() {
  const { user } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) {
      setUnread(0);
      return;
    }
    const load = async () => {
      const { count } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("read", false);
      setUnread(count ?? 0);
    };
    return watchTable({
      channelName: `home-notif-${user.id}`,
      filter: {
        event: "*",
        schema: "public",
        table: "notifications",
        filter: `user_id=eq.${user.id}`,
      },
      onPayload: () => void load(),
      onPoll: load,
      pollMs: 20_000,
    });
  }, [user]);

  return (
    <Link
      to="/notifications"
      className="relative w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center press-scale shadow-soft shrink-0"
      aria-label="Njoftimet"
    >
      <Bell className="w-5 h-5 text-foreground" />
      {unread > 0 && (
        <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-extrabold flex items-center justify-center">
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </Link>
  );
}
