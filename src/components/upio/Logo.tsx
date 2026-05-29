type Props = {
  size?: number;
  showWordmark?: boolean;
  variant?: "default" | "stacked";
};

export function Logo({ size = 36, showWordmark = true, variant = "default" }: Props) {
  const radius = Math.round(size * 0.32);
  return (
    <div className={`flex items-center ${variant === "stacked" ? "flex-col gap-1" : "gap-2.5"}`}>
      <div
        className="relative flex items-center justify-center bg-gradient-primary shadow-glow shrink-0"
        style={{ width: size, height: size, borderRadius: radius, minWidth: size, minHeight: size }}
      >
        <span
          className="text-white font-extrabold leading-none"
          style={{
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontSize: size * 0.58,
            letterSpacing: "-0.02em",
            transform: "translateY(0px)",
            textShadow: "0 1px 2px rgba(0,0,0,0.12)",
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          U
        </span>
        <span
          aria-hidden
          className="absolute inset-0 rounded-[inherit] pointer-events-none"
          style={{
            background:
              "radial-gradient(120% 80% at 30% 20%, rgba(255,255,255,0.45), transparent 60%)",
            borderRadius: radius,
          }}
        />
      </div>
      {showWordmark && (
        <span
          className="font-extrabold tracking-tight text-foreground shrink-0"
          style={{
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontSize: size * 0.5,
            letterSpacing: "-0.04em",
          }}
        >
          UPIO
        </span>
      )}
    </div>
  );
}