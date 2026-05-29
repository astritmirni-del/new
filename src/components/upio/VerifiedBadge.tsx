import React from "react";
import { Check } from "lucide-react";
import { normalizeVerificationTier } from "@/lib/verification";

export type VerifiedTier = "unverified" | "blue" | "gold" | "blue_badge" | "gold_badge" | "no_badge" | "pending_verification";

export function VerifiedBadge({ tier = "unverified", size = 18, compact = false }: { tier?: VerifiedTier | string; size?: number; compact?: boolean }) {
  const normalizedTier = normalizeVerificationTier(tier);

  if (normalizedTier === "unverified") return null;
  if (compact) {
    const compactClass = normalizedTier === "gold"
      ? "bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-500 text-amber-950 border-amber-200 shadow-[0_8px_18px_rgba(245,158,11,0.25)]"
      : "bg-gradient-to-br from-sky-400 to-blue-600 text-white border-sky-300 shadow-[0_8px_18px_rgba(59,130,246,0.25)]";

    return (
      <span
        className={`inline-flex items-center justify-center rounded-full border ${compactClass}`}
        style={{ width: size + 10, height: size + 10, verticalAlign: "middle" }}
        aria-hidden
      >
        <span className="flex items-center justify-center" style={{ width: size, height: size }}>
          <Check className="w-full h-full" />
        </span>
      </span>
    );
  }
  const base = "inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold text-[12px]";

  switch (normalizedTier) {
    case "blue":
      return (
        <span className={`${base} bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md border border-sky-300`} style={{ verticalAlign: "middle" }}>
          <span className="flex items-center justify-center rounded-full bg-white/15" style={{ width: size, height: size }}>
            <Check className="w-full h-full" />
          </span>
          <span>Blue Verified</span>
        </span>
      );
    case "gold":
      return (
        <span className={`${base} bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-amber-950 shadow-[0_0_0_1px_rgba(251,191,36,0.35),0_10px_30px_rgba(245,158,11,0.35)] border border-amber-200`} style={{ verticalAlign: "middle" }}>
          <span className="flex items-center justify-center rounded-full bg-white/35" style={{ width: size, height: size }}>
            <Check className="w-full h-full" />
          </span>
          <span>Gold Verified</span>
        </span>
      );
    default:
      return null;
  }
}

export default VerifiedBadge;
