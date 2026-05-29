export const STAFF_PERMISSION_OPTIONS = [
  { key: "manage_bookings", label: "Rezervime" },
  { key: "manage_services", label: "Shërbime" },
  { key: "manage_staff", label: "Stafi" },
  { key: "manage_promotions", label: "Promocione" },
  { key: "view_reports", label: "Raporte PDF" },
  { key: "scan_coupons", label: "Kuponë" },
  { key: "manage_reviews", label: "Vlerësime" },
  { key: "view_analytics", label: "Analitika" },
] as const;

export type StaffPermissionKey = (typeof STAFF_PERMISSION_OPTIONS)[number]["key"];

export function parseStaffPermissions(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.filter((x) => typeof x === "string");
  return [];
}
