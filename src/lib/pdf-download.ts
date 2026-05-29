import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type PdfReportKind = "bookings" | "summary";
export type PdfReportRange = "day" | "week" | "month";

const FRIENDLY_ERRORS: Record<string, string> = {
  Unauthorized: "Duhet të jesh i kyçur.",
  Forbidden: "Nuk ke leje për raportet e këtij biznesi.",
  "Server configuration missing": "Mungon SUPABASE_SERVICE_ROLE_KEY në server (.env). Përdor CSV ose pamjen më poshtë.",
  "Server dependency missing": "PDF nuk mbështetet në këtë server. Përdor CSV nga butoni më poshtë.",
};

function friendlyError(raw: string): string {
  for (const [key, msg] of Object.entries(FRIENDLY_ERRORS)) {
    if (raw.includes(key)) return msg;
  }
  return raw || "Gabim në shkarkim PDF";
}

export async function downloadBusinessPdf(opts: {
  businessId: string;
  range: PdfReportRange;
  kind?: PdfReportKind;
  includeService?: boolean;
}): Promise<boolean> {
  const { data: session } = await supabase.auth.getSession();
  const token = session.session?.access_token;
  if (!token) {
    toast.error("Duhet të jesh i kyçur për të shkarkuar PDF.");
    return false;
  }

  const params = new URLSearchParams({
    business_id: opts.businessId,
    range: opts.range,
    kind: opts.kind ?? "bookings",
    include_service: opts.includeService !== false ? "1" : "0",
  });

  const res = await fetch(`/api/reports?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/pdf",
    },
  });

  if (!res.ok) {
    const msg = friendlyError(await res.text().catch(() => ""));
    toast.error(msg);
    return false;
  }

  const blob = await res.blob();
  if (!blob.size) {
    toast.error("PDF bosh — provo CSV ose kontrollo rezervimet.");
    return false;
  }

  const url = URL.createObjectURL(blob);
  const label = opts.kind === "summary" ? "raport" : "rezervime";
  const filename = `upio_${label}_${opts.range}.pdf`;

  const isMobile = /iPhone|iPad|Android/i.test(navigator.userAgent);
  if (isMobile) {
    const opened = window.open(url, "_blank");
    if (!opened) {
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.target = "_blank";
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
    toast.success("PDF u hap — ruaje nga shfletuesi (Share → Save)");
  } else {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success("PDF u shkarkua");
  }

  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}
