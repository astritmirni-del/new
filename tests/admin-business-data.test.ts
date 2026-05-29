import { beforeEach, describe, expect, it } from "vitest";
import {
  mergeAdminBusinessData,
  resolveAdminBookingData,
  resolveAdminBusinessData,
} from "../src/lib/admin-business-data";
import { saveLocalBusinesses } from "../src/lib/local-business-store";
import { saveLocalBookings } from "../src/lib/local-booking-store";

describe("resolveAdminBusinessData", () => {
  beforeEach(() => {
    saveLocalBusinesses([]);
    saveLocalBookings([]);
    window.localStorage.clear();
  });

  it("normalizes database businesses for the admin panel", () => {
    const result = resolveAdminBusinessData([
      { id: "550e8400-e29b-41d4-a716-446655440000", name: "DB Active", category: "Barber", city: "Skopje", status: "active", owner_id: "db-owner", created_at: new Date().toISOString(), rating: 4.5, reviews_count: 2, license_expires_at: null, verified_tier: null, verified: false, badges: [] },
    ]);

    expect(result.businesses.some((biz: any) => biz.id === "550e8400-e29b-41d4-a716-446655440000" && biz.status === "approved")).toBe(true);
    expect(result.dataStatus.businesses).toBe("loaded");
  });

  it("supplements DB businesses with the seeded app inventory", () => {
    const result = resolveAdminBusinessData([
      { id: "550e8400-e29b-41d4-a716-446655440000", name: "DB Approved", category: "Barber", city: "Skopje", status: "approved", owner_id: "db-owner", created_at: new Date().toISOString(), rating: 4.5, reviews_count: 2, license_expires_at: null, verified_tier: null, verified: false, badges: [] },
    ]);

    expect(result.businesses.some((biz: any) => biz.id === "550e8400-e29b-41d4-a716-446655440000")).toBe(true);
    expect(result.businesses.some((biz: any) => biz.name === "Glow Beauty Studio")).toBe(true);
    expect(result.usedSampleFallback).toBe(true);
  });

  it("keeps database bookings visible for the admin dashboard", () => {
    const result = resolveAdminBookingData([
      { id: "db-booking-1", business_id: "550e8400-e29b-41d4-a716-446655440000", user_id: "user-db", booking_date: "2026-05-29", booking_time: "09:00:00", status: "approved", total_price: 2500, notes: null },
    ]);

    const dbBooking = result.bookings.find((booking: any) => booking.id === "db-booking-1");

    expect(dbBooking).toBeDefined();
    expect(dbBooking?.status).toBe("approved");
  });

  it("provides fallback bookings for the super-admin dashboard when the DB is empty", () => {
    const result = resolveAdminBookingData([]);

    expect(result.bookings.length).toBeGreaterThan(0);
    expect(result.dataStatus.bookings).toBe("loaded");
  });

  it("adds reservation entries for seeded businesses even when the DB only has a subset", () => {
    const result = resolveAdminBookingData([
      { id: "db-booking-1", business_id: "550e8400-e29b-41d4-a716-446655440000", user_id: "user-db", booking_date: "2026-05-29", booking_time: "09:00:00", status: "approved", total_price: 2500, notes: null },
    ]);

    expect(result.bookings.some((booking: any) => booking.business_id === "00000000-0000-0000-0000-000000000201")).toBe(true);
    expect(result.bookings.some((booking: any) => booking.business_id === "00000000-0000-0000-0000-000000000202")).toBe(true);
  });

  it("merges local test businesses into the admin list when the database is empty", () => {
    const result = mergeAdminBusinessData([], [
      {
        id: "local-1",
        name: "Local Demo Business",
        category: "Barber",
        city: "Tirana",
        status: "pending",
        owner_id: "local-owner",
        created_at: new Date().toISOString(),
        rating: 0,
        reviews_count: 0,
        license_expires_at: null,
        verified_tier: null,
        verified: false,
        badges: [],
      },
    ]);

    expect(result.businesses.some((biz: any) => biz.id === "local-1")).toBe(true);
    expect(result.businesses.some((biz: any) => biz.name === "Glow Beauty Studio")).toBe(true);
    expect(result.dataStatus.businesses).toBe("loaded");
  });
});
