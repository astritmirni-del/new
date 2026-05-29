import { useEffect, useState } from "react";
import { usePWA } from "@/hooks/usePWA";
import { Button } from "@/components/ui/button";
import { Download, X } from "lucide-react";

const KEY = "upio-install-dismissed";

export function InstallPrompt() {
  const { canInstall, install } = usePWA();
  const [dismissed, setDismissed] = useState(true);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    setDismissed(localStorage.getItem(KEY) === "1");
    if (typeof window !== "undefined") {
      const ua = window.navigator.userAgent || "";
      setIsIos(/iP(ad|hone|od)/.test(ua));
    }
  }, []);

  if (dismissed) return null;

  const showInstallButton = canInstall;
  const showManualInstructions = !canInstall || isIos;

  return (
    <div
      className="fixed left-3 right-3 z-50 mx-auto max-w-md rounded-2xl border border-border bg-card/95 p-4 shadow-2xl backdrop-blur-md"
      style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 1rem)" }}
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <Download className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-foreground">Instalo UPIO</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Akses i shpejtë, offline-ready, dhe njoftime në kohë reale.
          </p>
          {showInstallButton ? (
            <div className="mt-3 flex gap-2">
              <Button size="sm" onClick={() => install()}>Instalo</Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  localStorage.setItem(KEY, "1");
                  setDismissed(true);
                }}
              >
                Më vonë
              </Button>
            </div>
          ) : null}
          {showManualInstructions ? (
            <div className="mt-3 text-xs text-muted-foreground">
              <p className="mb-2">Për të shtuar UPIO në ekranin kryesor:</p>
              <ol className="list-decimal ml-5 space-y-1">
                <li>Hapni menuën e shfletuesit.</li>
                <li>Zgjidhni "Add to Home Screen" / "Shto në ekranin kryesor".</li>
                <li>Konfirmoni dhe do të krijohet shkurtesa.</li>
              </ol>
            </div>
          ) : null}
        </div>
        <button
          onClick={() => {
            localStorage.setItem(KEY, "1");
            setDismissed(true);
          }}
          className="text-muted-foreground hover:text-foreground"
          aria-label="Mbyll"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}