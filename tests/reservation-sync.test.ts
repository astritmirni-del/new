import { beforeEach, describe, expect, it, vi } from "vitest";

const { insertMock, fromMock } = vi.hoisted(() => ({
  insertMock: vi.fn(),
  fromMock: vi.fn(),
}));

fromMock.mockImplementation(() => ({
  insert: insertMock,
}));

vi.mock("../src/integrations/supabase/client", () => ({
  supabase: { from: fromMock },
}));

import { getPendingReservations, queueReservation, syncPendingReservations } from "../src/lib/reservation-sync";

describe("reservation sync queue", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    insertMock.mockImplementation(() => ({
      select: vi.fn().mockReturnValue({
        maybeSingle: vi.fn().mockResolvedValue({ data: { id: "db-booking-1" }, error: null }),
      }),
    }));
  });

  it("queues a reservation and syncs it to the database when the connection is available", async () => {
    queueReservation({
      business_id: "business-1",
      user_id: "user-1",
      service_id: null,
      staff_id: null,
      booking_date: "2026-05-29",
      booking_time: "10:30:00",
      total_price: 50,
      notes: null,
      status: "pending",
    });

    expect(getPendingReservations()).toHaveLength(1);

    const synced = await syncPendingReservations();

    expect(synced).toBe(1);
    expect(getPendingReservations()).toHaveLength(0);
    expect(fromMock).toHaveBeenCalledWith("bookings");
  });
});
