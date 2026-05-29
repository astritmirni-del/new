import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import splashPhoto from "@/assets/biz-salon.jpg";
import { loadImageAsync } from "@/lib/image-optimization";

export function Splash({ timeout = 2500 }: { timeout?: number }) {
  const [phase, setPhase] = useState<"in" | "out">("in");
  const [visible, setVisible] = useState(true);
  const [imageReady, setImageReady] = useState(false);

  useEffect(() => {
    // Ensure the splash image is fully loaded before showing it
    void loadImageAsync(splashPhoto).then(() => {
      setImageReady(true);
    });
  }, []);

  useEffect(() => {
    // Only start timeout after image is ready
    if (!imageReady) return;

    // Start fade-out at 60% of total timeout for snappier feel
    const fadeOutAt = Math.max(timeout - 400, timeout * 0.6);
    const t1 = window.setTimeout(() => setPhase("out"), fadeOutAt);
    const t2 = window.setTimeout(() => setVisible(false), timeout);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [timeout, imageReady]);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden transition-opacity duration-400 ease-out ${
        phase === "out" ? "opacity-0" : "opacity-100"
      }`}
      style={{
        backgroundImage: `linear-gradient(165deg, rgba(15, 23, 42, 0.85) 0%, rgba(118, 123, 255, 0.4) 45%, rgba(255, 255, 255, 0.2) 100%), url(${splashPhoto})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
      aria-hidden
    >
      <div className="absolute inset-0 opacity-20">
        <img
          src={splashPhoto}
          alt=""
          className="h-full w-full object-cover scale-110 blur-sm"
          loading="eager"
          decoding="sync"
        />
      </div>

      <div
        className={`relative z-10 flex flex-col items-center gap-8 px-8 transition-all duration-500 ease-out ${
          phase === "in"
            ? "scale-100 translate-y-0 opacity-100"
            : "scale-97 translate-y-1 opacity-0"
        }`}
      >
        <div className="rounded-[2rem] bg-white/15 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.18)] backdrop-blur-md border border-white/25">
          <Logo size={88} showWordmark={false} />
        </div>

        <div className="text-center">
          <h1 className="text-5xl font-black tracking-tight text-white drop-shadow-sm">UPIO</h1>
          <p className="mt-3 text-sm font-semibold text-white/90 max-w-[260px] leading-relaxed">
            Rezervo shërbime lokale në sekonda
          </p>
        </div>

        <div className="flex gap-1.5 mt-2">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-2 h-2 rounded-full bg-white/70 animate-pulse"
              style={{ animationDelay: `${i * 150}ms` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
