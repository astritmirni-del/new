import { useState } from "react";
import { QrCode, Scan, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

type Coupon = {
  id: string;
  code: string;
  title: string | null;
  description: string | null;
  coupon_type: "percentage" | "fixed";
  value: number;
  max_uses: number;
  used_count: number;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  business_id: string;
};

type ScanResult = {
  valid: boolean;
  coupon?: Coupon;
  message: string;
};

export function CouponScanner({ businessId }: { businessId: string }) {
  const { user, session } = useAuth();
  const [scanCode, setScanCode] = useState("");
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);

  const handleScan = async () => {
    if (!scanCode.trim()) {
      toast.error("Vendos kodin e kuponit");
      return;
    }
    if (!session?.access_token) {
      toast.error("Duhet të jeni të kyçur");
      return;
    }

    setScanning(true);
    setResult(null);

    try {
      const response = await fetch("/api/coupons", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          action: "redeem",
          coupon_code: scanCode.trim().toUpperCase(),
          business_id: businessId,
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        setResult({
          valid: false,
          message: payload?.error || payload?.message || "Kuponi nuk është i vlefshëm",
        });
        toast.error("Kuponi nuk është i vlefshëm");
      } else {
        setResult({
          valid: true,
          coupon: payload.coupon,
          message: "Kuponi është i vlefshëm dhe u aplikua me sukses!",
        });
        toast.success("Kuponi u aplikua me sukses!");
        setScanCode("");
      }
    } catch (error) {
      setResult({
        valid: false,
        message: (error as Error).message || "Gabim gjatë skanimit",
      });
      toast.error("Gabim gjatë skanimit");
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="bg-card hairline rounded-3xl p-5 shadow-soft">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center">
          <Scan className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-extrabold text-sm">Skanoni Kuponin</h3>
          <p className="text-[10px] text-muted-foreground">Vendos kodin për të verifikuar</p>
        </div>
      </div>

      <div className="flex gap-2 mb-4">
        <div className="flex-1 flex items-center gap-2 h-11 px-3 rounded-2xl bg-secondary">
          <QrCode className="w-4 h-4 text-muted-foreground" />
          <input
            value={scanCode}
            onChange={(e) => setScanCode(e.target.value.toUpperCase())}
            placeholder="KODI KUPONIT"
            className="flex-1 bg-transparent outline-none text-sm font-bold uppercase"
            onKeyPress={(e) => e.key === "Enter" && handleScan()}
          />
        </div>
        <button
          onClick={handleScan}
          disabled={scanning}
          className="px-4 rounded-2xl bg-primary text-primary-foreground text-xs font-extrabold disabled:opacity-50 press-scale"
        >
          {scanning ? <Loader2 className="w-4 h-4 animate-spin" /> : "Skano"}
        </button>
      </div>

      {result && (
        <div
          className={`p-4 rounded-2xl flex items-start gap-3 ${
            result.valid
              ? "bg-emerald-500/10 border border-emerald-500/20"
              : "bg-destructive/10 border border-destructive/20"
          }`}
        >
          {result.valid ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <XCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
          )}
          <div className="flex-1">
            <p className={`font-extrabold text-sm ${result.valid ? "text-emerald-700" : "text-destructive"}`}>
              {result.valid ? "Kupon i Vlefshëm" : "Kupon i Pavlefshëm"}
            </p>
            <p className="text-xs text-muted-foreground mt-1">{result.message}</p>
            {result.coupon && (
              <div className="mt-2 p-2 bg-background rounded-lg">
                <p className="text-[10px] font-bold text-muted-foreground">
                  {result.coupon.title || "Kupon"}
                </p>
                <p className="text-xs font-extrabold">
                  {result.coupon.coupon_type === "percentage"
                    ? `-${result.coupon.value}%`
                    : `-${result.coupon.value} MKD`}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
