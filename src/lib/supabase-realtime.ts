import { supabase } from "@/integrations/supabase/client";
import type {
  RealtimeChannel,
  RealtimePostgresChangesFilter,
  RealtimePostgresChangesPayload,
} from "@supabase/supabase-js";

/**
 * Realtime është OFF si default — shumë projekte Supabase nuk e kanë aktivizuar
 * ose shkaktojnë crash ("cannot add postgres_changes callbacks after subscribe").
 * Vendos VITE_ENABLE_REALTIME=true në .env kur ta konfigurosh Realtime në Supabase.
 */
export const realtimeEnabled =
  typeof window !== "undefined" && import.meta.env.VITE_ENABLE_REALTIME === "true";

let channelSeq = 0;

export function cleanupChannel(channel: RealtimeChannel | null | undefined) {
  if (!channel) return;
  try {
    void supabase.removeChannel(channel);
  } catch {
    // ignore
  }
}

type WatchOptions = {
  /** Emër logjik (shtohet suffix unik për të shmangur channel të ri-përdorur) */
  channelName: string;
  filter: RealtimePostgresChangesFilter<any>;
  onPayload: (payload: any) => void;
  /** Kur realtime është off ose dështon */
  pollMs?: number;
  onPoll: () => void;
};

/**
 * Përpiqet realtime; nëse jo i aktivizuar ose dështon → polling i sigurt.
 */
export function watchTable(opts: WatchOptions): () => void {
  const { channelName, filter, onPayload, onPoll, pollMs = 30_000 } = opts;

  if (typeof window === "undefined") {
    return () => {};
  }

  const pollId = pollMs > 0 ? window.setInterval(() => void onPoll(), pollMs) : null;

  if (!realtimeEnabled) {
    return () => {
      if (pollId) window.clearInterval(pollId);
    };
  }

  let channel: RealtimeChannel | null = null;
  let stopped = false;

  try {
    const uniqueName = `${channelName}:${++channelSeq}`;
    channel = supabase.channel(uniqueName);
    channel.on("postgres_changes", filter, (payload) => {
      if (!stopped) onPayload(payload as any);
    });
    channel.subscribe((status, err) => {
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        console.warn("[UPIO realtime]", uniqueName, status, err?.message ?? err);
      }
    });
  } catch (e) {
    console.warn("[UPIO realtime] setup failed, using poll only:", e);
    cleanupChannel(channel);
    channel = null;
  }

  return () => {
    stopped = true;
    if (pollId) window.clearInterval(pollId);
    cleanupChannel(channel);
  };
}

/** @deprecated përdor watchTable */
export function subscribeSafe(channel: RealtimeChannel): () => void {
  if (!realtimeEnabled) return () => {};
  channel.subscribe((status, err) => {
    if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
      console.warn("[UPIO realtime]", status, err?.message ?? err);
    }
  });
  return () => cleanupChannel(channel);
}
