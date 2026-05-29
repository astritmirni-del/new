import { supabase } from "@/integrations/supabase/client";

const PENDING_RESERVATIONS_KEY = "upio_pending_reservations";

export type PendingReservation = {
  id: string;
  business_id: string;
  user_id: string;
  service_id: string | null;
  staff_id: string | null;
  booking_date: string;
  booking_time: string;
  total_price: number | null;
  notes: string | null;
  status: "pending" | "approved" | "rejected" | "cancelled";
  created_at?: string;
  [key: string]: unknown;
};

function normalizeReservation(row: Record<string, unknown>): PendingReservation {
  return {
    id: String(row.id ?? `pending-booking-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
    business_id: String(row.business_id ?? ""),
    user_id: String(row.user_id ?? ""),
    service_id: row.service_id ? String(row.service_id) : null,
    staff_id: row.staff_id ? String(row.staff_id) : null,
    booking_date: String(row.booking_date ?? ""),
    booking_time: String(row.booking_time ?? ""),
    total_price: row.total_price != null ? Number(row.total_price) : null,
    notes: row.notes ? String(row.notes) : null,
    status: (row.status as PendingReservation["status"]) ?? "pending",
    created_at: String(row.created_at ?? new Date().toISOString()),
    ...row,
  };
}

export function getPendingReservations(): PendingReservation[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(PENDING_RESERVATIONS_KEY);
    if (!raw) return [];
    return (JSON.parse(raw) as unknown[]).map((item) => normalizeReservation(item as Record<string, unknown>));
  } catch {
    return [];
  }
}

function savePendingReservations(items: PendingReservation[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PENDING_RESERVATIONS_KEY, JSON.stringify(items.map((item) => normalizeReservation(item))));
}

export function queueReservation(booking: Omit<PendingReservation, "id" | "created_at">) {
  const next = [
    ...getPendingReservations(),
    normalizeReservation({
      id: `pending-booking-${Date.now()}`,
      created_at: new Date().toISOString(),
      ...booking,
    }),
  ];
  savePendingReservations(next);
  return next[next.length - 1];
}

export function removePendingReservation(id: string) {
  const remaining = getPendingReservations().filter((item) => item.id !== id);
  savePendingReservations(remaining);
}

function buildInsertPayload(row: PendingReservation) {
  const payload = {
    ...row,
    id: undefined,
    created_at: undefined,
    business_id: row.business_id,
    user_id: row.user_id,
    service_id: row.service_id,
    staff_id: row.staff_id,
    booking_date: row.booking_date,
    booking_time: row.booking_time,
    total_price: row.total_price,
    notes: row.notes,
    status: row.status,
  } as Record<string, unknown>;

  delete payload.id;
  delete payload.created_at;
  return payload;
}

export async function insertReservation(booking: PendingReservation) {
  const payload = buildInsertPayload(booking);

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const { data, error } = await supabase.from("bookings").insert(payload).select("*").maybeSingle();

    if (!error) return { ok: true as const, data };

    const message = String(error.message || "").toLowerCase();
    const retryable = /deposit_|payment_status|deposit_paid|deposit_refundable|column|permission|network|failed to fetch|fetch failed/i.test(message);

    if (attempt === 0 && retryable) {
      const fallbackPayload = { ...payload };
      if (/payment_status/.test(message)) delete fallbackPayload.payment_status;
      delete fallbackPayload.deposit_amount;
      delete fallbackPayload.deposit_paid;
      delete fallbackPayload.deposit_refundable;

      const retry = await supabase.from("bookings").insert(fallbackPayload).select("*").maybeSingle();
      if (!retry.error) return { ok: true as const, data: retry.data };
      if (retry.error) {
        const retryMessage = String(retry.error.message || "").toLowerCase();
        if (!/deposit_|payment_status|deposit_paid|deposit_refundable|column|permission|network|failed to fetch|fetch failed/i.test(retryMessage)) {
          return { ok: false as const, error: retry.error };
        }
      }
    }

    if (!retryable) return { ok: false as const, error };
  }

  return { ok: false as const, error: new Error("Unable to save reservation to database") };
}

export async function syncPendingReservations() {
  const pending = getPendingReservations();
  if (!pending.length) return 0;

  const synced: string[] = [];
  for (const item of pending) {
    const result = await insertReservation(item);
    if (result.ok) {
      synced.push(item.id);
    }
  }

  if (synced.length) {
    const remaining = getPendingReservations().filter((item) => !synced.includes(item.id));
    savePendingReservations(remaining);
  }

  return synced.length;
}
