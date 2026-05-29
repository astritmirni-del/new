import { beforeEach, describe, expect, it } from "vitest";
import { addLocalBooking, getLocalBookings, saveLocalBookings } from "../src/lib/local-booking-store";

describe("local booking fallback", () => {
  beforeEach(() => {
    saveLocalBookings([]);
    window.localStorage.clear();
  });

  it("stores reservation data locally for non-DB businesses", () => {
    addLocalBooking({
      business_id: "b6",
      user_id: "user-1",
      booking_date: "2026-05-29",
      booking_time: "10:30:00",
      status: "pending",
      notes: null,
      total_price: null,
      service_id: null,
      staff_id: null,
    });

    expect(getLocalBookings().length).toBe(1);
    expect(getLocalBookings()[0].business_id).toBe("b6");
    expect(getLocalBookings()[0].status).toBe("pending");
  });
});
