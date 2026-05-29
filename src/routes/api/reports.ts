import { createFileRoute } from "@tanstack/react-router";
import { tryCreateServiceClient, createUserClient } from "@/lib/supabase-admin";
import { requireBusinessPermission } from "@/lib/admin-api-auth";

function splitName(full: string | null | undefined): { first: string; last: string } {
  const parts = String(full ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return { first: "—", last: "—" };
  if (parts.length === 1) return { first: parts[0], last: "—" };
  return { first: parts[0], last: parts.slice(1).join(" ") };
}

export const Route = createFileRoute("/api/reports")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const businessId = url.searchParams.get("business_id");
        const range = url.searchParams.get("range") || "day";
        const start = url.searchParams.get("start");
        const end = url.searchParams.get("end");
        const kind = url.searchParams.get("kind") || "bookings";
        const includeService = url.searchParams.get("include_service") !== "0";

        const auth = request.headers.get("authorization") || request.headers.get("Authorization");
        const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
        if (!token) return new Response("Unauthorized", { status: 401 });

        const client = createUserClient(token);
        const { data: authUser, error: authErr } = await client.auth.getUser();
        if (authErr || !authUser?.user) return new Response("Unauthorized", { status: 401 });

        if (!businessId) return new Response("business_id required", { status: 400 });

        const guard = await requireBusinessPermission(request, businessId, "view_reports");
        if (!guard.ok) return guard.res;

        const admin = tryCreateServiceClient();
        const db = admin ?? client;

        const now = new Date();
        let startDate: string | null = null;
        let endDate: string | null = null;
        if (range === "day") {
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString().slice(0, 10);
          endDate = startDate;
        } else if (range === "week") {
          const d = new Date();
          const day = d.getDay();
          const diff = d.getDate() - day + (day === 0 ? -6 : 1);
          const monday = new Date(d.setDate(diff));
          startDate = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate()).toISOString().slice(0, 10);
          const sunday = new Date(monday);
          sunday.setDate(monday.getDate() + 6);
          endDate = new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate()).toISOString().slice(0, 10);
        } else if (range === "month") {
          startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
          endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);
        } else if (range === "year") {
          startDate = `${now.getFullYear()}-01-01`;
          endDate = `${now.getFullYear()}-12-31`;
        } else if (range === "custom" && start && end) {
          startDate = start;
          endDate = end;
        } else {
          return new Response("Invalid range", { status: 400 });
        }

        try {
          const { data: biz } = await db.from("businesses").select("name,city").eq("id", businessId).maybeSingle();
          const businessName = (biz as { name?: string; city?: string } | null)?.name ?? "Biznes";
          const businessCity = (biz as { city?: string } | null)?.city ?? "";

          const { data: bookings, error } = await db
            .from("bookings")
            .select("id,booking_date,booking_time,status,total_price,service_id,user_id,notes")
            .eq("business_id", businessId)
            .gte("booking_date", startDate)
            .lte("booking_date", endDate)
            .order("booking_date", { ascending: true })
            .order("booking_time", { ascending: true });
          if (error) throw error;

          const userIds = Array.from(new Set((bookings || []).map((b: { user_id: string | null }) => b.user_id).filter(Boolean)));
          let profiles: { id: string; full_name: string | null; phone: string | null }[] = [];
          if (userIds.length) {
            const { data: p } = await db.from("profiles").select("id,full_name,phone").in("id", userIds);
            profiles = (p ?? []) as typeof profiles;
          }

          const serviceIds = Array.from(new Set((bookings || []).map((b: { service_id: string | null }) => b.service_id).filter(Boolean)));
          const serviceMap = new Map<string, string>();
          if (serviceIds.length) {
            const { data: s } = await db.from("services").select("id,name").in("id", serviceIds);
            for (const row of s ?? []) serviceMap.set((row as { id: string; name: string }).id, (row as { name: string }).name);
          }

          let PDFDocument: typeof import("pdfkit").default;
          let getStream: { buffer: (s: NodeJS.ReadableStream) => Promise<Buffer> };
          try {
            const pdfMod = await import("pdfkit");
            PDFDocument = pdfMod.default ?? pdfMod;
            const gs = await import("get-stream");
            getStream = (gs.default ?? gs) as typeof getStream;
          } catch (e) {
            console.error("PDF deps missing", e);
            return new Response("Server dependency missing", { status: 500 });
          }

          const rangeLabel = range === "day" ? "Ditor" : range === "week" ? "Javor" : range === "month" ? "Mujor" : "Custom";
          const doc = new PDFDocument({ size: "A4", margin: 40, bufferPages: true });

          doc.fontSize(20).fillColor("#0f172a").text("UPIO", { align: "left" });
          doc.fontSize(11).fillColor("#64748b").text(businessName + (businessCity ? ` · ${businessCity}` : ""), { align: "left" });
          doc.moveDown(0.5);
          doc.fontSize(16).fillColor("#0f172a").text(
            kind === "summary" ? `Raport analitik — ${rangeLabel}` : `Lista e rezervimeve — ${rangeLabel}`,
            { align: "left" },
          );
          doc.fontSize(10).fillColor("#64748b").text(`${startDate} → ${endDate}`, { align: "left" });
          doc.moveDown(1);

          const list = bookings ?? [];
          const totalRevenue = list.reduce((s: number, b: { total_price?: number | null }) => s + Number(b.total_price ?? 0), 0);
          const byStatus: Record<string, number> = {};
          for (const b of list) {
            const st = String((b as { status?: string }).status ?? "unknown");
            byStatus[st] = (byStatus[st] ?? 0) + 1;
          }

          if (kind === "summary") {
            doc.fontSize(12).fillColor("#0f172a").text("Përmbledhje", { underline: true });
            doc.moveDown(0.4);
            doc.fontSize(10).fillColor("#334155");
            doc.text(`Rezervime totale: ${list.length}`);
            doc.text(`Të ardhura (total_price): ${totalRevenue.toFixed(2)} MKD`);
            doc.moveDown(0.3);
            doc.text("Sipas statusit:");
            for (const [st, n] of Object.entries(byStatus)) {
              doc.text(`  · ${st}: ${n}`);
            }
            doc.moveDown(1);
            doc.fontSize(11).text("Top 10 rezervimet e fundit", { underline: true });
            doc.moveDown(0.4);
            const tail = list.slice(-10);
            for (const b of tail) {
              const profile = profiles.find((p) => p.id === (b as { user_id: string }).user_id);
              const { first, last } = splitName(profile?.full_name);
              const svc = (b as { service_id: string | null }).service_id
                ? serviceMap.get((b as { service_id: string }).service_id) ?? "—"
                : "—";
              doc.fontSize(9).text(
                `${(b as { booking_date: string }).booking_date} ${String((b as { booking_time: string }).booking_time).slice(0, 5)} · ${first} ${last} · ${profile?.phone ?? "—"}${includeService ? ` · ${svc}` : ""}`,
              );
            }
          } else {
            const cols = includeService
              ? [70, 70, 85, 95, 55, 55, 55]
              : [75, 75, 95, 100, 60, 60];
            const headers = includeService
              ? ["Data", "Ora", "Emri", "Mbiemri", "Tel", "Status", "Shërbimi"]
              : ["Data", "Ora", "Emri", "Mbiemri", "Tel", "Status"];
            const tableTop = doc.y;
            let x = 40;
            doc.fontSize(9).fillColor("#0f172a");
            for (let i = 0; i < headers.length; i++) {
              doc.text(headers[i], x, tableTop, { width: cols[i] });
              x += cols[i];
            }
            doc.moveDown(0.6);
            doc.strokeColor("#e2e8f0").moveTo(40, doc.y).lineTo(555, doc.y).stroke();
            doc.moveDown(0.3);

            for (const b of list) {
              const profile = profiles.find((p) => p.id === (b as { user_id: string }).user_id);
              const { first, last } = splitName(profile?.full_name);
              const y = doc.y;
              x = 40;
              const cells = [
                (b as { booking_date: string }).booking_date,
                String((b as { booking_time: string }).booking_time).slice(0, 5),
                first,
                last,
                profile?.phone ?? "—",
                String((b as { status?: string }).status ?? "—"),
              ];
              if (includeService) {
                const sid = (b as { service_id: string | null }).service_id;
                cells.push(sid ? serviceMap.get(sid) ?? "—" : "—");
              }
              doc.fontSize(8).fillColor("#334155");
              for (let i = 0; i < cells.length; i++) {
                doc.text(cells[i], x, y, { width: cols[i] });
                x += cols[i];
              }
              doc.moveDown(0.75);
              if (doc.y > 720) doc.addPage();
            }

            if (list.length === 0) {
              doc.fontSize(10).fillColor("#64748b").text("Asnjë rezervim në këtë periudhë.");
            }
          }

          doc.moveDown(1);
          doc.fontSize(8).fillColor("#94a3b8").text(`Gjeneruar nga UPIO · ${new Date().toLocaleString("sq-AL")}`, { align: "center" });

          doc.end();
          const buffer = await getStream.buffer(doc as unknown as NodeJS.ReadableStream);
          const filePrefix = kind === "summary" ? "raport" : "rezervime";
          return new Response(new Uint8Array(buffer as any).buffer, {
            status: 200,
            headers: {
              "Content-Type": "application/pdf",
              "Content-Disposition": `attachment; filename="upio_${filePrefix}_${businessId}_${startDate}_${endDate}.pdf"`,
            },
          });
        } catch (err: unknown) {
          console.error(err);
          const msg = err instanceof Error ? err.message : "Server error";
          return new Response(msg, { status: 500 });
        }
      },
    },
  },
});
