import { useState, useEffect } from "react";
import { Plus, QrCode, Trash2, Edit3, Loader2, CheckCircle2, XCircle, Calendar, Percent, DollarSign } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

type Coupon = {
  id: string;
  business_id: string;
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
  barcode_data: string | null;
  created_at: string;
};

type Biz = { id: string; name: string };

export function CouponManager({ businesses }: { businesses: Biz[] }) {
  const { user, session } = useAuth();
  const [bizId, setBizId] = useState<string>(businesses[0]?.id ?? "");
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [showQr, setShowQr] = useState<Coupon | null>(null);

  const [newCoupon, setNewCoupon] = useState({
    title: "",
    description: "",
    coupon_type: "percentage" as "percentage" | "fixed",
    value: 10,
    max_uses: 1,
    starts_at: "",
    ends_at: "",
  });

  useEffect(() => {
    if (!bizId && businesses.length) setBizId(businesses[0].id);
  }, [businesses, bizId]);

  const loadCoupons = async () => {
    if (!bizId || !session?.access_token) return;
    setLoading(true);
    try {
      const response = await fetch(
        `/api/coupons?business_id=${bizId}`,
        {
          headers: { Authorization: `Bearer ${session.access_token}` },
        }
      );
      if (response.ok) {
        const data = await response.json();
        setCoupons(data);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadCoupons(); }, [bizId]);

  const handleCreate = async () => {
    if (!session?.access_token) return;
    if (!newCoupon.value || !newCoupon.coupon_type) {
      toast.error("Plotësoni fushat e kërkuara");
      return;
    }

    try {
      const response = await fetch("/api/coupons", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          action: "create",
          business_id: bizId,
          title: newCoupon.title || null,
          description: newCoupon.description || null,
          coupon_type: newCoupon.coupon_type,
          value: newCoupon.value,
          max_uses: newCoupon.max_uses,
          starts_at: newCoupon.starts_at || null,
          ends_at: newCoupon.ends_at || null,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error?.error || error?.message || "Dështoi krijimi");
      }

      toast.success("Kuponi u krijua");
      setShowCreate(false);
      setNewCoupon({
        title: "",
        description: "",
        coupon_type: "percentage",
        value: 10,
        max_uses: 1,
        starts_at: "",
        ends_at: "",
      });
      void loadCoupons();
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  const handleToggle = async (coupon: Coupon) => {
    if (!session?.access_token) return;
    try {
      const response = await fetch("/api/coupons", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          coupon_id: coupon.id,
          is_active: !coupon.is_active,
        }),
      });

      if (response.ok) {
        toast.success("Statusi u përditësua");
        void loadCoupons();
      }
    } catch (error) {
      toast.error("Dështoi përditësimi");
    }
  };

  const handleDelete = async (couponId: string) => {
    if (!confirm("A jeni të sigurt që doni të fshini këtë kupon?")) return;
    if (!session?.access_token) return;

    try {
      const response = await fetch(`/api/coupons?id=${couponId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (response.ok) {
        toast.success("Kuponi u fshi");
        void loadCoupons();
      }
    } catch (error) {
      toast.error("Dështoi fshirja");
    }
  };

  if (!businesses.length) {
    return (
      <div className="p-8 text-center text-sm text-muted-foreground">
        Krijo një biznes së pari për të menaxhuar kuponat.
      </div>
    );
  }

  return (
    <div className="px-5 pt-5 space-y-4 pop-in">
      {businesses.length > 1 && (
        <select
          value={bizId}
          onChange={(e) => setBizId(e.target.value)}
          className="w-full h-11 px-3 rounded-2xl bg-card hairline text-sm font-bold"
        >
          {businesses.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">Kuponat e Biznesit</h2>
          <p className="text-xs text-muted-foreground">Krijo dhe menaxho kuponat me kod QR.</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="px-3 h-9 rounded-full bg-primary text-primary-foreground text-xs font-extrabold inline-flex items-center gap-1.5 press-scale shadow-glow"
        >
          <Plus className="w-3.5 h-3.5" /> Krijo
        </button>
      </div>

      {loading ? (
        <div className="py-10 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
      ) : coupons.length === 0 ? (
        <div className="bg-card border border-dashed border-border rounded-2xl p-6 text-center">
          <QrCode className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
          <p className="font-bold text-sm">Asnjë kupon</p>
          <p className="text-xs text-muted-foreground mt-1">Krijo kuponin e parë për të ofruar zbritje.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {coupons.map((c) => (
            <div key={c.id} className="bg-card hairline rounded-2xl p-4 shadow-soft">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-extrabold text-sm">{c.title || "Kupon"}</p>
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${c.is_active ? "bg-emerald-500/10 text-emerald-700" : "bg-muted text-muted-foreground"}`}>
                      {c.is_active ? "Aktiv" : "Jo aktiv"}
                    </span>
                  </div>
                  <p className="text-[10px] font-mono bg-secondary px-2 py-1 rounded inline-block">{c.code}</p>
                  {c.description && <p className="text-xs text-muted-foreground mt-1">{c.description}</p>}
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => setShowQr(c)}
                    className="p-2 rounded-lg bg-secondary hover:bg-secondary/70 press-scale"
                    title="Shfaq QR"
                  >
                    <QrCode className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleToggle(c)}
                    className="p-2 rounded-lg bg-secondary hover:bg-secondary/70 press-scale"
                    title={c.is_active ? "Çaktivizo" : "Aktivizo"}
                  >
                    {c.is_active ? <XCircle className="w-4 h-4 text-destructive" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  </button>
                  <button
                    onClick={() => handleDelete(c.id)}
                    className="p-2 rounded-lg bg-secondary hover:bg-destructive/10 press-scale"
                    title="Fshi"
                  >
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2 text-[10px]">
                <div className="bg-secondary rounded-lg p-2 text-center">
                  <p className="font-extrabold text-lg">{c.coupon_type === "percentage" ? `${c.value}%` : `${c.value} MKD`}</p>
                  <p className="text-muted-foreground">Vlera</p>
                </div>
                <div className="bg-secondary rounded-lg p-2 text-center">
                  <p className="font-extrabold text-lg">{c.used_count}/{c.max_uses}</p>
                  <p className="text-muted-foreground">Përdorime</p>
                </div>
                <div className="bg-secondary rounded-lg p-2 text-center">
                  <p className="font-extrabold text-lg truncate">{c.starts_at ? new Date(c.starts_at).toLocaleDateString("sq-AL") : "-"}</p>
                  <p className="text-muted-foreground">Fillon</p>
                </div>
                <div className="bg-secondary rounded-lg p-2 text-center">
                  <p className="font-extrabold text-lg truncate">{c.ends_at ? new Date(c.ends_at).toLocaleDateString("sq-AL") : "-"}</p>
                  <p className="text-muted-foreground">Skadon</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-foreground/30 backdrop-blur-sm flex items-end sm:items-center justify-center p-4" onClick={() => setShowCreate(false)}>
          <div className="bg-card rounded-3xl w-full max-w-md p-5 shadow-pop" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-extrabold tracking-tight mb-4">Krijo Kupon të Ri</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-muted-foreground mb-1 block">Titulli (opsional)</label>
                <input
                  value={newCoupon.title}
                  onChange={(e) => setNewCoupon({ ...newCoupon, title: e.target.value })}
                  placeholder="p.sh. Zbritje Verore"
                  className="w-full h-11 px-3 rounded-2xl bg-secondary text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground mb-1 block">Përshkrimi (opsional)</label>
                <input
                  value={newCoupon.description}
                  onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })}
                  placeholder="Detaje rreth kuponit"
                  className="w-full h-11 px-3 rounded-2xl bg-secondary text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-muted-foreground mb-1 block">Lloji</label>
                  <select
                    value={newCoupon.coupon_type}
                    onChange={(e) => setNewCoupon({ ...newCoupon, coupon_type: e.target.value as "percentage" | "fixed" })}
                    className="w-full h-11 px-3 rounded-2xl bg-secondary text-sm"
                  >
                    <option value="percentage">Përqindje %</option>
                    <option value="fixed">Shuma fikse</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground mb-1 block">Vlera</label>
                  <input
                    type="number"
                    value={newCoupon.value}
                    onChange={(e) => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })}
                    className="w-full h-11 px-3 rounded-2xl bg-secondary text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground mb-1 block">Përdorime maksimale</label>
                <input
                  type="number"
                  value={newCoupon.max_uses}
                  onChange={(e) => setNewCoupon({ ...newCoupon, max_uses: Number(e.target.value) })}
                  className="w-full h-11 px-3 rounded-2xl bg-secondary text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-muted-foreground mb-1 block">Fillon më</label>
                  <input
                    type="date"
                    value={newCoupon.starts_at}
                    onChange={(e) => setNewCoupon({ ...newCoupon, starts_at: e.target.value })}
                    className="w-full h-11 px-3 rounded-2xl bg-secondary text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground mb-1 block">Skadon më</label>
                  <input
                    type="date"
                    value={newCoupon.ends_at}
                    onChange={(e) => setNewCoupon({ ...newCoupon, ends_at: e.target.value })}
                    className="w-full h-11 px-3 rounded-2xl bg-secondary text-sm"
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={() => setShowCreate(false)} className="flex-1 h-11 rounded-2xl bg-secondary text-secondary-foreground font-bold text-sm">
                Anulo
              </button>
              <button onClick={handleCreate} className="flex-1 h-11 rounded-2xl bg-primary text-primary-foreground font-bold text-sm">
                Krijo
              </button>
            </div>
          </div>
        </div>
      )}

      {showQr && (
        <div className="fixed inset-0 z-50 bg-foreground/30 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowQr(null)}>
          <div className="bg-card rounded-3xl w-full max-w-sm p-6 shadow-pop text-center" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-extrabold tracking-tight mb-2">Kodi QR</h3>
            <p className="text-xs text-muted-foreground mb-4">{showQr.code}</p>
            <div className="bg-white p-4 rounded-2xl inline-block mb-4">
              <QrCode className="w-32 h-32 text-foreground" />
            </div>
            <p className="text-[10px] text-muted-foreground">Klientët mund të skanojnë këtë kod për të aplikuar zbritjen.</p>
            <button onClick={() => setShowQr(null)} className="w-full mt-4 h-11 rounded-2xl bg-secondary text-secondary-foreground font-bold text-sm">
              Mbyll
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
