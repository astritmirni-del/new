export type ReportRange = "day" | "week" | "month";

export function reportDateRange(range: ReportRange, now = new Date()): { startDate: string; endDate: string; label: string } {
  if (range === "day") {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString().slice(0, 10);
    return { startDate: d, endDate: d, label: "Ditor" };
  }
  if (range === "week") {
    const d = new Date(now);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(d.setDate(diff));
    const startDate = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate()).toISOString().slice(0, 10);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const endDate = new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate()).toISOString().slice(0, 10);
    return { startDate, endDate, label: "Javor" };
  }
  const startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
  const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);
  return { startDate, endDate, label: "Mujor" };
}
