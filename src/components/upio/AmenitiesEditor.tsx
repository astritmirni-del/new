import { useState } from "react";
import { Save, Loader2, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { AMENITY_DEFS, normalizeAmenities, type AmenityKey } from "@/lib/amenities";

type Props = {
  businessId: string;
  initial: Record<string, boolean> | null | undefined;
  onSaved?: () => void;
  compact?: boolean;
};

export function AmenitiesEditor({ businessId, initial, onSaved, compact }: Props) {
  const [state, setState] = useState(() => normalizeAmenities(initial));
  const [busy, setBusy] = useState(false);

  const toggle = (key: AmenityKey) => {
    setState((s) => ({ ...s, [key]: !s[key] }));
  };

  const save = async () => {
    if (!businessId) return toast.error("Mungon ID e biznesit");
    setBusy(true);
    const { error } = await supabase
      .from("businesses")
      .update({ amenities: state })
      .eq("id", businessId);
    setBusy(false);
    if (error) {
      toast.error(error.message || "Gabim në ruajtjen e ameniteteve");
      return;
    }
    toast.success("Amenitetet u ruajtën");
    onSaved?.();
  };

  const activeCount = AMENITY_DEFS.filter((a) => state[a.key]).length;

  return (
    <div className={compact ? "space-y-3" : "bg-card border border-border rounded-2xl p-4 space-y-4"}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-extrabold text-sm">Amenitete</h3>
          <p className="text-[11px] text-muted-foreground">
            {activeCount} të aktivizuara · shfaqen te profili publik
          </p>
        </div>
        <button
          type="button"
          onClick={() => void save()}
          disabled={busy}
          className="shrink-0 h-9 px-3 rounded-xl bg-foreground text-background text-xs font-extrabold flex items-center gap-1.5 disabled:opacity-60 press-scale"
        >
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          Ruaj
        </button>
      </div>
      <div className={`grid gap-2 ${compact ? "grid-cols-1" : "grid-cols-2"}`}>
        {AMENITY_DEFS.map((a) => {
          const Icon = a.icon;
          const on = state[a.key];
          return (
            <button
              key={a.key}
              type="button"
              onClick={() => toggle(a.key)}
              className={`flex items-center gap-3 p-3 rounded-xl border-2 text-left transition press-scale ${
                on ? "border-primary bg-primary-soft" : "border-border bg-background"
              }`}
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${on ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>
                <Icon className="w-4 h-4" />
              </div>
              <span className="flex-1 text-xs font-bold">{a.label}</span>
              {on && <Check className="w-4 h-4 text-primary shrink-0" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
