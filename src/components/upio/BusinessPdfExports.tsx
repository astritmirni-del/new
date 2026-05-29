import { useState } from "react";
import { FileText, Calendar, Loader2, Download, Eye, AlertCircle } from "lucide-react";
import { downloadBusinessPdf, type PdfReportRange } from "@/lib/pdf-download";
import {
  bookingsToCsv,
  downloadCsv,
  fetchBookingsReport,
  type BookingReportRow,
} from "@/lib/business-report-client";
import { toast } from "sonner";

const RANGES: { key: PdfReportRange; label: string }[] = [
  { key: "day", label: "Ditor" },
  { key: "week", label: "Javor" },
  { key: "month", label: "Mujor" },
];

export function BusinessPdfExports({
  businessId,
  businessName,
}: {
  businessId: string;
  businessName?: string;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [includeService, setIncludeService] = useState(true);
  const [preview, setPreview] = useState<{
    range: PdfReportRange;
    rows: BookingReportRow[];
    startDate: string;
    endDate: string;
    label: string;
  } | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const loadPreview = async (range: PdfReportRange) => {
    setBusy(`preview-${range}`);
    setPreviewError(null);
    try {
      const data = await fetchBookingsReport(businessId, range);
      setPreview({ range, ...data });
      if (data.rows.length === 0) {
        toast.message("Asnjë rezervim në këtë periudhë");
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Gabim në ngarkim";
      setPreviewError(msg);
      toast.error(msg);
    } finally {
      setBusy(null);
    }
  };

  const runPdf = async (kind: "bookings" | "summary", range: PdfReportRange) => {
    const key = `${kind}-${range}`;
    setBusy(key);
    const ok = await downloadBusinessPdf({ businessId, range, kind, includeService });
    if (!ok && !preview) await loadPreview(range);
    setBusy(null);
  };

  const runCsv = async (range: PdfReportRange) => {
    setBusy(`csv-${range}`);
    try {
      let rows = preview?.range === range ? preview.rows : null;
      let label = preview?.label ?? range;
      if (!rows) {
        const data = await fetchBookingsReport(businessId, range);
        rows = data.rows;
        label = data.label;
      }
      const csv = bookingsToCsv(rows, includeService);
      downloadCsv(csv, `upio_rezervime_${label}_${businessId.slice(0, 8)}.csv`);
      toast.success(`CSV u shkarkua (${rows.length} rreshta)`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gabim CSV");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-card hairline rounded-3xl p-5 shadow-soft">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-11 h-11 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="font-extrabold text-base">Raporte & eksporte</h3>
            <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
              {businessName ? `${businessName} · ` : ""}
              Shiko rezervimet më poshtë, pastaj shkarko PDF ose CSV.
            </p>
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold mb-4 cursor-pointer">
          <input
            type="checkbox"
            checked={includeService}
            onChange={(e) => setIncludeService(e.target.checked)}
            className="rounded accent-primary"
          />
          Përfshi kolonën e shërbimit
        </label>

        <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1">
          <Eye className="w-3 h-3" /> 1. Shiko rezervimet
        </p>
        <div className="grid grid-cols-3 gap-2 mb-5">
          {RANGES.map(({ key, label }) => (
            <button
              key={`p-${key}`}
              type="button"
              disabled={!!busy}
              onClick={() => void loadPreview(key)}
              className="h-11 rounded-2xl border border-border bg-background text-xs font-extrabold press-scale disabled:opacity-50 flex items-center justify-center gap-1"
            >
              {busy === `preview-${key}` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : label}
            </button>
          ))}
        </div>

        <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground mb-2">
          2. Lista rezervimesh (PDF)
        </p>
        <div className="grid grid-cols-3 gap-2 mb-5">
          {RANGES.map(({ key, label }) => (
            <button
              key={`b-${key}`}
              type="button"
              disabled={!!busy}
              onClick={() => void runPdf("bookings", key)}
              className="h-11 rounded-2xl bg-secondary hover:bg-secondary/80 text-xs font-extrabold press-scale disabled:opacity-50 flex items-center justify-center gap-1"
            >
              {busy === `bookings-${key}` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : label}
            </button>
          ))}
        </div>

        <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground mb-2">
          3. Raport analitik (PDF)
        </p>
        <div className="grid grid-cols-3 gap-2 mb-4">
          {RANGES.map(({ key, label }) => (
            <button
              key={`s-${key}`}
              type="button"
              disabled={!!busy}
              onClick={() => void runPdf("summary", key)}
              className="h-11 rounded-2xl bg-primary/10 text-primary border border-primary/20 text-xs font-extrabold press-scale disabled:opacity-50 flex items-center justify-center gap-1"
            >
              {busy === `summary-${key}` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : label}
            </button>
          ))}
        </div>

        <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1">
          <Download className="w-3 h-3" /> CSV (gjithmonë funksionon)
        </p>
        <div className="grid grid-cols-3 gap-2">
          {RANGES.map(({ key, label }) => (
            <button
              key={`c-${key}`}
              type="button"
              disabled={!!busy}
              onClick={() => void runCsv(key)}
              className="h-10 rounded-xl border border-dashed border-primary/40 text-primary text-[11px] font-bold press-scale disabled:opacity-50"
            >
              {busy === `csv-${key}` ? <Loader2 className="w-3 h-3 animate-spin mx-auto" /> : label}
            </button>
          ))}
        </div>
      </div>

      {previewError && (
        <div className="flex gap-2 p-3 rounded-2xl bg-destructive/10 text-destructive text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <p>{previewError}</p>
        </div>
      )}

      {preview && (
        <div className="bg-card hairline rounded-3xl p-4 shadow-soft">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-extrabold">
              {preview.label}: {preview.startDate} → {preview.endDate}
            </p>
            <span className="text-xs font-bold text-primary">{preview.rows.length} rez.</span>
          </div>
          {preview.rows.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-6">Asnjë rezervim në këtë periudhë.</p>
          ) : (
            <div className="max-h-64 overflow-y-auto space-y-2">
              {preview.rows.map((r) => (
                <div key={r.id} className="p-3 rounded-xl bg-secondary/60 text-xs">
                  <div className="flex justify-between gap-2 font-bold">
                    <span>{r.booking_date} · {r.booking_time}</span>
                    <span className="capitalize text-muted-foreground">{r.status}</span>
                  </div>
                  <p className="mt-1">{r.client_name}</p>
                  <p className="text-muted-foreground">{r.client_phone}</p>
                  {includeService && r.service_name && (
                    <p className="text-primary mt-0.5">{r.service_name}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex items-start gap-2 px-1 text-[10px] text-muted-foreground">
        <Calendar className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <p>
          Nëse PDF nuk shkarkohet, shto <code className="text-[9px] bg-muted px-1 rounded">SUPABASE_SERVICE_ROLE_KEY</code> në .env
          ose përdor CSV / pamjen e rezervimeve.
        </p>
      </div>
    </div>
  );
}
