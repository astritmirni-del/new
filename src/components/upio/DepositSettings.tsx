import { useEffect, useState } from "react";
import { Wallet, Save, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { formatMKD } from "@/lib/currency";

export type DepositBizFields = {
  id: string;
  deposit_enabled?: boolean;
  deposit_type?: string | null;
  deposit_amount?: number | null;
  deposit_percent?: number | null;
  deposit_refundable?: boolean;
};

export function DepositSettings({ biz, onSaved }: { biz: DepositBizFields; onSaved: () => void }) {
  const [enabled, setEnabled] = useState(Boolean(biz.deposit_enabled));
  const [type, setType] = useState<"fixed" | "percent">(
    biz.deposit_type === "percent" ? "percent" : "fixed",
  );
  const [amount, setAmount] = useState(
    biz.deposit_amount != null ? String(biz.deposit_amount) : "",
  );
  const [percent, setPercent] = useState(
    biz.deposit_percent != null ? String(biz.deposit_percent) : "20",
  );
  const [refundable, setRefundable] = useState(biz.deposit_refundable !== false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setEnabled(Boolean(biz.deposit_enabled));
    setType(biz.deposit_type === "percent" ? "percent" : "fixed");
    setAmount(biz.deposit_amount != null ? String(biz.deposit_amount) : "");
    setPercent(biz.deposit_percent != null ? String(biz.deposit_percent) : "20");
    setRefundable(biz.deposit_refundable !== false);
  }, [biz.id, biz.deposit_enabled, biz.deposit_type, biz.deposit_amount, biz.deposit_percent, biz.deposit_refundable]);

  const save = async () => {
    if (enabled) {
      if (type === "fixed" && (!amount.trim() || Number(amount) <= 0)) {
        return toast.error("Vendos një shumë depozite fikse (MKD)");
      }
      if (type === "percent" && (!percent.trim() || Number(percent) <= 0 || Number(percent) > 100)) {
        return toast.error("Përqindja duhet të jetë 1–100");
      }
    }
    setBusy(true);
    const payload: Record<string, unknown> = {
      deposit_enabled: enabled,
      deposit_type: type,
      deposit_amount: type === "fixed" && amount.trim() ? Number(amount) : null,
      deposit_percent: type === "percent" && percent.trim() ? Number(percent) : null,
      deposit_refundable: refundable,
    };
    let { error } = await supabase.from("businesses").update(payload).eq("id", biz.id);
    if (error && String(error.message).toLowerCase().includes("deposit_refundable")) {
      const { deposit_refundable: _, ...rest } = payload;
      ({ error } = await supabase.from("businesses").update(rest).eq("id", biz.id));
    }
    setBusy(false);
    if (error) {
      const m = error.message.toLowerCase();
      if (m.includes("deposit_") || m.includes("column")) {
        return toast.error("Ekzekuto migrimin production_enhancements në Supabase.");
      }
      return toast.error(error.message);
    }
    toast.success("Rregullat e depozitës u ruajtën");
    onSaved();
  };

  const preview =
    type === "fixed" && amount.trim()
      ? formatMKD(Number(amount))
      : type === "percent" && percent.trim()
        ? `${percent}% e çmimit`
        : "—";

  return (
    <div className="bg-card rounded-2xl border border-border p-5 space-y-4 shadow-soft">
      <div className="flex items-center gap-2">
        <Wallet className="w-5 h-5 text-primary" />
        <div>
          <h3 className="font-extrabold text-base">Depozitë për rezervime</h3>
          <p className="text-xs text-muted-foreground">Klienti e sheh në konfirmim; pagesa në vend / transfer.</p>
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm font-bold cursor-pointer">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
          className="w-4 h-4 accent-primary"
        />
        Kërko depozitë për rezervime të reja
      </label>

      {enabled && (
        <>
          <div className="flex gap-2">
            {(["fixed", "percent"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`flex-1 py-2.5 rounded-xl text-xs font-extrabold border transition ${
                  type === t ? "border-primary bg-primary-soft text-primary" : "border-border"
                }`}
              >
                {t === "fixed" ? "Shumë fikse (MKD)" : "Përqindje %"}
              </button>
            ))}
          </div>
          {type === "fixed" ? (
            <input
              type="number"
              min={0}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="P.sh. 500"
              className="w-full h-11 px-3 rounded-xl border border-border bg-background text-sm"
            />
          ) : (
            <input
              type="number"
              min={1}
              max={100}
              value={percent}
              onChange={(e) => setPercent(e.target.value)}
              placeholder="P.sh. 20"
              className="w-full h-11 px-3 rounded-xl border border-border bg-background text-sm"
            />
          )}
          <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={refundable}
              onChange={(e) => setRefundable(e.target.checked)}
              className="w-4 h-4 accent-primary"
            />
            Depozita e rimbursueshme (në rast anulimi sipas politikës)
          </label>
          <p className="text-xs text-muted-foreground rounded-xl bg-secondary/60 p-3">
            Shembull për klientin: <b>{preview}</b>
            {refundable ? " · e rimbursueshme" : " · jo e rimbursueshme"}
          </p>
        </>
      )}

      <button
        type="button"
        onClick={() => void save()}
        disabled={busy}
        className="w-full h-11 rounded-xl bg-foreground text-background font-extrabold text-sm flex items-center justify-center gap-2 disabled:opacity-60 press-scale"
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        Ruaj depozitën
      </button>
    </div>
  );
}

export function calcBookingDeposit(
  biz: {
    deposit_enabled?: boolean;
    deposit_type?: string | null;
    deposit_amount?: number | null;
    deposit_percent?: number | null;
  },
  totalPrice: number | null,
): number | null {
  if (!biz.deposit_enabled) return null;
  if (biz.deposit_type === "percent" && biz.deposit_percent != null && totalPrice != null && totalPrice > 0) {
    return Math.round((totalPrice * Number(biz.deposit_percent)) / 100);
  }
  if (biz.deposit_amount != null && Number(biz.deposit_amount) > 0) {
    return Number(biz.deposit_amount);
  }
  return null;
}
