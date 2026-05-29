const LOCAL_BOOKINGS_KEY = "upio_local_bookings";

export type LocalBookingRecord = {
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

function normalizeBooking(row: Record<string, unknown>): LocalBookingRecord {
  return {
    id: String(row.id ?? `local-booking-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
    business_id: String(row.business_id ?? ""),
    user_id: String(row.user_id ?? ""),
    service_id: row.service_id ? String(row.service_id) : null,
    staff_id: row.staff_id ? String(row.staff_id) : null,
    booking_date: String(row.booking_date ?? ""),
    booking_time: String(row.booking_time ?? ""),
    total_price: row.total_price != null ? Number(row.total_price) : null,
    notes: row.notes ? String(row.notes) : null,
    status: (row.status as LocalBookingRecord["status"]) ?? "pending",
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

export function getLocalBookings(): LocalBookingRecord[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(LOCAL_BOOKINGS_KEY);
    if (!raw) return [];
    return (JSON.parse(raw) as unknown[]).map((item) => normalizeBooking(item as Record<string, unknown>));
  } catch {
    return [];
  }
}

export function saveLocalBookings(bookings: LocalBookingRecord[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(bookings.map((item) => normalizeBooking(item))));
}

export function addLocalBooking(booking: Omit<LocalBookingRecord, "id" | "created_at">) {
  const next = [
    ...getLocalBookings(),
    normalizeBooking({ id: `local-booking-${Date.now()}`, created_at: new Date().toISOString(), ...booking }),
  ];
  saveLocalBookings(next);
  return next[next.length - 1];
}
