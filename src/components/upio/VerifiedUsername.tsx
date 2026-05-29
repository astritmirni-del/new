import { Check } from "lucide-react";
import { normalizeVerificationTier } from "@/lib/verification";

export type UserVerification = "blue_verified" | "gold_verified" | "none" | null | undefined;

export function resolveVerification(
  verification?: string | null,
  fallbackTier?: string | null,
  fallbackVerified?: boolean,
  badges?: string[] | null,
): UserVerification {
  if (verification === "blue_verified" || verification === "gold_verified") return verification;
  if (verification === "none") return "none";

  const tier = normalizeVerificationTier(fallbackTier ?? (verification === "blue_verified" ? "blue" : verification === "gold_verified" ? "gold" : null));
  if (tier === "gold" || badges?.includes("verified_gold")) return "gold_verified";
  if (tier === "blue" || badges?.includes("verified_blue") || fallbackVerified) return "blue_verified";
  return "none";
}

export function VerifiedUsername({
  name,
  verification,
  className = "",
  size = 14,
}: {
  name: string;
  verification?: UserVerification;
  className?: string;
  size?: number;
}) {
  const badge = verification === "blue_verified" || verification === "gold_verified";

  return (
    <span className={`inline-flex min-w-0 max-w-full items-center gap-1 ${className}`.trim()}>
      <span className="truncate">{name}</span>
      {badge && (
        <span
          className={`inline-flex shrink-0 items-center justify-center rounded-full border shadow-sm ${
            verification === "gold_verified"
              ? "border-amber-300 bg-amber-400 text-white"
              : "border-sky-300 bg-sky-500 text-white"
          }`}
          style={{ width: size + 6, height: size + 6, verticalAlign: "middle" }}
          aria-label={verification === "gold_verified" ? "Gold verified" : "Blue verified"}
          title={verification === "gold_verified" ? "Gold verified" : "Blue verified"}
        >
          <Check className="block" style={{ width: size, height: size }} strokeWidth={3} />
        </span>
      )}
    </span>
  );
}

export default VerifiedUsername;
