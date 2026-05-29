import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MobileShell } from "@/components/upio/MobileShell";
import { ArrowLeft, AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/profile/delete")({
  head: () => ({ meta: [{ title: "Fshi llogarinë — UPIO" }] }),
  component: DeleteAccountPage,
});

function DeleteAccountPage() {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const [confirmText, setConfirmText] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  const canDelete = confirmText === "FSHIJ" && acknowledged && !busy;

  const onDelete = async () => {
    if (!canDelete) return;
    setBusy(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) throw new Error("Sesioni skadoi. Hyni përsëri.");

      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ confirm: "DELETE" }),
      });
      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || "Fshirja dështoi");
      }
      toast.success("Llogaria u fshi. Mirupafshim 👋");
      await signOut();
      navigate({ to: "/" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gabim");
      setBusy(false);
    }
  };

  return (
    <MobileShell>
      <div className="px-5 pt-4 pb-6 pb-safe-bottom" style={{ paddingTop: "var(--app-safe-top)" }}>
        <div className="flex items-center gap-3 mb-6">
          <Link to="/profile/security" className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center press-scale">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">Fshi llogarinë</h1>
            <p className="text-[11px] text-muted-foreground">Veprim i pakthyeshëm</p>
          </div>
        </div>

        <div className="bg-destructive/10 border border-destructive/30 rounded-2xl p-4 mb-5 flex gap-3">
          <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
          <div className="text-xs text-foreground/80 leading-relaxed">
            <p className="font-extrabold text-destructive mb-1">Kjo do të fshijë përgjithmonë:</p>
            <ul className="list-disc pl-5 space-y-0.5">
              <li>Profilin, të preferuarat dhe pikët e besnikërisë</li>
              <li>Historinë e rezervimeve dhe vlerësimet</li>
              <li>Bisedat me bizneset dhe njoftimet</li>
              <li>Të gjitha preferencat dhe pajisjet e lidhura</li>
            </ul>
            <p className="mt-2">Të dhënat nuk mund të rikthehen. Nëse keni rezervime aktive, anuloni ato më parë.</p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl p-4 mb-4 shadow-soft">
          <label className="flex items-start gap-2 mb-4 cursor-pointer">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-border accent-destructive"
            />
            <span className="text-xs text-foreground/80">
              E kuptoj që fshirja është e pakthyeshme dhe të gjitha të dhënat e mia do të humbasin.
            </span>
          </label>

          <label className="block text-xs font-bold mb-1.5">
            Për të vazhduar, shkruani <span className="text-destructive">FSHIJ</span>
          </label>
          <input
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value.toUpperCase())}
            placeholder="FSHIJ"
            className="w-full px-3 py-2.5 rounded-xl bg-background border border-border text-sm font-mono"
            autoComplete="off"
          />
        </div>

        <button
          onClick={onDelete}
          disabled={!canDelete}
          className="w-full h-12 rounded-2xl bg-destructive text-destructive-foreground font-extrabold text-sm flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed press-scale"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
          Fshi llogarinë time përgjithmonë
        </button>

        <Link
          to="/profile"
          className="block text-center mt-3 text-xs font-bold text-muted-foreground press-scale"
        >
          Anulo dhe kthehu te Profili
        </Link>
      </div>
    </MobileShell>
  );
}
