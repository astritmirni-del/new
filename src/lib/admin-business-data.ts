import { businesses as sampleBusinesses } from "@/data/businesses";
import { getDemoBusinessSeedData } from "@/lib/demo-business-seed";
import { getPendingReservations } from "@/lib/reservation-sync";

function normalizeBusinessStatus(status?: string | null) {
  const normalized = String(status ?? "").trim().toLowerCase();

  if (normalized === "active" || normalized === "approved") return "approved";
  if (normalized === "revoked") return "suspended";
  if (normalized === "inactive") return "rejected";

  return ["pending", "approved", "suspended", "rejected"].includes(normalized)
    ? normalized
    : "approved";
}

function normalizeBusinessRecord(business: any) {
  return {
    ...business,
    id: String(business?.id ?? ""),
    status: normalizeBusinessStatus(business?.status),
    owner_id: business?.owner_id ?? business?.ownerId ?? "local-owner",
    name: business?.name ?? "Untitled Business",
    category: business?.category ?? "General",
    city: business?.city ?? "Tirana",
    rating: Number(business?.rating ?? 0),
    reviews_count: Number(business?.reviews_count ?? business?.reviews ?? 0),
    is_vip: Boolean(business?.is_vip ?? business?.vip ?? false),
    verified: Boolean(business?.verified ?? false),
    badges: Array.isArray(business?.badges) ? business.badges : [],
    created_at: business?.created_at ?? new Date().toISOString(),
    license_expires_at: business?.license_expires_at ?? null,
    verified_tier: business?.verified_tier ?? null,
  };
}

function normalizeBookingStatus(status?: string | null) {
  const normalized = String(status ?? "").trim().toLowerCase();

  if (normalized === "confirmed" || normalized === "accepted") return "approved";
  if (normalized === "declined") return "rejected";

  return ["pending", "approved", "completed", "cancelled", "rejected", "no_show"].includes(
    normalized,
  )
    ? normalized
    : "pending";
}

function normalizeBookingRecord(booking: any) {
  return {
    ...booking,
    id: String(booking?.id ?? ""),
    business_id: String(booking?.business_id ?? ""),
    user_id: String(booking?.user_id ?? ""),
    booking_date: booking?.booking_date ?? "",
    booking_time: booking?.booking_time ?? "",
    status: normalizeBookingStatus(booking?.status),
    total_price: booking?.total_price != null ? Number(booking.total_price) : null,
    notes: booking?.notes ?? null,
    service_id: booking?.service_id ?? null,
    staff_id: booking?.staff_id ?? null,
    created_at: booking?.created_at ?? new Date().toISOString(),
  };
}

function createSampleBookings() {
  const today = new Date();
  const fallbackBusinesses = [...getDemoBusinessSeedData(), ...sampleBusinesses];

  return fallbackBusinesses.flatMap((business, index) => [
    {
      id: `sample-booking-${business.id}-${index}-1`,
      business_id: business.id,
      user_id: `sample-user-${index}-1`,
      booking_date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - index).toISOString().slice(0, 10),
      booking_time: `${String(9 + index).padStart(2, "0")}:30:00`,
      status: index % 2 === 0 ? "pending" : "completed",
      total_price: (index + 1) * 1200,
      notes: `Sample reservation for ${business.name}`,
      service_id: null,
      staff_id: null,
      created_at: new Date().toISOString(),
    },
    {
      id: `sample-booking-${business.id}-${index}-2`,
      business_id: business.id,
      user_id: `sample-user-${index}-2`,
      booking_date: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1 + index).toISOString().slice(0, 10),
      booking_time: `${String(11 + index).padStart(2, "0")}:00:00`,
      status: index % 2 === 0 ? "approved" : "pending",
      total_price: (index + 2) * 900,
      notes: `Upcoming sample reservation for ${business.name}`,
      service_id: null,
      staff_id: null,
      created_at: new Date().toISOString(),
    },
  ]);
}

export function resolveAdminBookingData(bookingsFromDb: unknown[]) {
  const bookingsFromDbNormalized = Array.isArray(bookingsFromDb)
    ? (bookingsFromDb as any[]).map(normalizeBookingRecord)
    : [];
  const pendingBookings = getPendingReservations().map(normalizeBookingRecord);
  const localBookings = typeof window !== "undefined" ? (window.localStorage.getItem("upio_local_bookings") ? JSON.parse(window.localStorage.getItem("upio_local_bookings") ?? "[]") : []) : [];
  const localBookingRecords = Array.isArray(localBookings) ? localBookings.map(normalizeBookingRecord) : [];

  const merged = new Map<string, any>();
  const allBookings = [...bookingsFromDbNormalized, ...pendingBookings, ...localBookingRecords];

  allBookings.forEach((booking) => {
    if (!booking?.id) return;
    merged.set(String(booking.id), booking);
  });

  const coveredBusinessIds = new Set(
    allBookings
      .map((booking) => String(booking?.business_id ?? "").trim())
      .filter(Boolean),
  );

  const fallbackBusinesses = [...getDemoBusinessSeedData(), ...sampleBusinesses];
  fallbackBusinesses.forEach((business, index) => {
    const businessId = String(business?.id ?? "").trim();
    if (!businessId || coveredBusinessIds.has(businessId)) return;

    const sampleBooking = {
      id: `fallback-booking-${businessId}-${index}`,
      business_id: businessId,
      user_id: `fallback-user-${index}`,
      booking_date: new Date(Date.now() + (index + 1) * 86400000).toISOString().slice(0, 10),
      booking_time: `${String(10 + (index % 3)).padStart(2, "0")}:00:00`,
      status: index % 2 === 0 ? "pending" : "approved",
      total_price: (index + 1) * 1500,
      notes: `Upcoming reservation for ${business.name}`,
      service_id: null,
      staff_id: null,
      created_at: new Date().toISOString(),
    };

    merged.set(String(sampleBooking.id), normalizeBookingRecord(sampleBooking));
  });

  if (merged.size === 0) {
    createSampleBookings().forEach((booking) => merged.set(String(booking.id), normalizeBookingRecord(booking)));
  }

  const bookings = Array.from(merged.values()).sort((a, b) => {
    const aTime = new Date(a.booking_date || a.created_at || 0).getTime();
    const bTime = new Date(b.booking_date || b.created_at || 0).getTime();
    return bTime - aTime;
  });

  return {
    bookings,
    dataStatus: {
      bookings: bookings.length > 0 ? "loaded" : "empty",
    },
  };
}

export function mergeAdminBusinessData(bizFromDb: unknown[], localBusinesses: unknown[] = []) {
  const businessesFromDb = Array.isArray(bizFromDb) ? (bizFromDb as any[]).map(normalizeBusinessRecord) : [];
  const businessesFromLocalStorage = Array.isArray(localBusinesses)
    ? (localBusinesses as any[]).map(normalizeBusinessRecord)
    : [];

  const merged = new Map<string, any>();

  [...businessesFromDb, ...businessesFromLocalStorage].forEach((business) => {
    if (!business?.id) return;
    merged.set(String(business.id), business);
  });

  const fallbackBusinesses = [...getDemoBusinessSeedData(), ...sampleBusinesses];
  let usedSampleFallback = false;

  fallbackBusinesses.forEach((business) => {
    const normalized = normalizeBusinessRecord(business);
    if (!normalized?.id) return;

    if (!merged.has(String(normalized.id))) {
      merged.set(String(normalized.id), normalized);
      usedSampleFallback = true;
    }
  });

  const businesses = Array.from(merged.values()).sort((a, b) => {
    const aTime = new Date(a.created_at || 0).getTime();
    const bTime = new Date(b.created_at || 0).getTime();
    return bTime - aTime;
  });

  return {
    businesses,
    usedSampleFallback,
    dataStatus: {
      businesses: businesses.length > 0 ? "loaded" : "empty",
    },
  };
}

export function resolveAdminBusinessData(bizFromDb: unknown[]) {
  return mergeAdminBusinessData(bizFromDb, []);
}

export function resolveAdminBusinessDataWithSampleFallback(bizFromDb: unknown[], localBusinesses: unknown[] = []) {
  const { businesses, usedSampleFallback } = mergeAdminBusinessData(bizFromDb, localBusinesses);

  return {
    businesses,
    usedSampleFallback,
    dataStatus: {
      businesses: businesses.length > 0 ? 'loaded' : 'empty',
    },
  };
}
