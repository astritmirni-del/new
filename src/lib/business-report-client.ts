import { supabase } from "@/integrations/supabase/client";
import { reportDateRange, type ReportRange } from "@/lib/business-report-range";

export type BookingReportRow = {
  id: string;
  booking_date: string;
  booking_time: string;
  status: string;
  total_price: number | null;
  notes: string | null;
  service_name: string | null;
  client_name: string;
  client_phone: string;
};

function splitName(full: string | null | undefined) {
  const parts = String(full ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return { first: "—", last: "—" };
  if (parts.length === 1) return { first: parts[0], last: "—" };
  return { first: parts[0], last: parts.slice(1).join(" ") };
}

export async function fetchBookingsReport(
  businessId: string,
  range: ReportRange,
): Promise<{ rows: BookingReportRow[]; startDate: string; endDate: string; label: string }> {
  const { startDate, endDate, label } = reportDateRange(range);

  const { data: bookings, error } = await supabase
    .from("bookings")
    .select("id,booking_date,booking_time,status,total_price,service_id,user_id,notes")
    .eq("business_id", businessId)
    .gte("booking_date", startDate)
    .lte("booking_date", endDate)
    .order("booking_date", { ascending: true })
    .order("booking_time", { ascending: true });

  if (error) throw new Error(error.message);

  const list = bookings ?? [];
  const userIds = Array.from(new Set(list.map((b) => b.user_id).filter(Boolean))) as string[];
  const serviceIds = Array.from(new Set(list.map((b) => b.service_id).filter(Boolean))) as string[];

  let profiles: { id: string; full_name: string | null; phone: string | null }[] = [];
  if (userIds.length) {
    const { data: p } = await supabase.from("profiles").select("id,full_name,phone").in("id", userIds);
    profiles = (p ?? []) as typeof profiles;
  }

  const serviceMap = new Map<string, string>();
  if (serviceIds.length) {
    const { data: s } = await supabase.from("services").select("id,name").in("id", serviceIds);
    for (const row of s ?? []) serviceMap.set(row.id, row.name);
  }

  const rows: BookingReportRow[] = list.map((b) => {
    const profile = profiles.find((p) => p.id === b.user_id);
    const { first, last } = splitName(profile?.full_name);
    return {
      id: b.id,
      booking_date: b.booking_date,
      booking_time: String(b.booking_time).slice(0, 5),
      status: b.status,
      total_price: b.total_price,
      notes: b.notes,
      service_name: b.service_id ? serviceMap.get(b.service_id) ?? null : null,
      client_name: `${first} ${last}`.trim(),
      client_phone: profile?.phone ?? "—",
    };
  });

  return { rows, startDate, endDate, label };
}

export function bookingsToCsv(rows: BookingReportRow[], includeService: boolean): string {
  const headers = includeService
    ? ["Data", "Ora", "Emri", "Telefon", "Status", "Shërbimi", "Çmimi", "Shënime"]
    : ["Data", "Ora", "Emri", "Telefon", "Status", "Çmimi", "Shënime"];
  const lines = [headers.join(",")];
  for (const r of rows) {
    const cells = [
      r.booking_date,
      r.booking_time,
      `"${r.client_name.replace(/"/g, '""')}"`,
      `"${String(r.client_phone).replace(/"/g, '""')}"`,
      r.status,
    ];
    if (includeService) cells.push(`"${(r.service_name ?? "—").replace(/"/g, '""')}"`);
    cells.push(String(r.total_price ?? ""));
    cells.push(`"${(r.notes ?? "").replace(/"/g, '""')}"`);
    lines.push(cells.join(","));
  }
  return lines.join("\n");
}

export function downloadCsv(content: string, filename: string) {
  const blob = new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
