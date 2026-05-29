import { BadgeCheck, Crown, Shield } from "lucide-react";
import { normalizeVerificationTier } from "@/lib/verification";

export type VerificationTier = "unverified" | "blue" | "gold";

export function tierFromBusiness(biz: {
  verified_tier?: string | null;
  is_vip?: boolean;
  verified?: boolean;
  badges?: string[] | null;
  status?: string;
}): VerificationTier {
  const badges = biz.badges ?? [];
  const tier = normalizeVerificationTier(biz.verified_tier ?? (biz.verified ? "blue" : null));
  if (tier === "gold" || biz.is_vip || badges.includes("verified_gold")) return "gold";
  if (tier === "blue" || badges.includes("verified_blue") || biz.verified) return "blue";
  return "unverified";
}

export function tierFromUser(profile?: { vip_tier?: string | null } | null, emailConfirmed?: boolean | null): VerificationTier {
  const tier = normalizeVerificationTier(profile?.vip_tier ?? (emailConfirmed ? "blue" : null));
  if (tier === "gold") return "gold";
  if (tier === "blue") return "blue";
  return "unverified";
}

export function VerificationBadge({ tier, size = "sm" }: { tier: VerificationTier; size?: "sm" | "md" }) {
  if (tier === "unverified") return null;
  const cls = size === "md" ? "text-xs px-2.5 py-1" : "text-[10px] px-2 py-0.5";
  if (tier === "gold") {
    return (
      <span className={`inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-900 font-extrabold ${cls}`}>
        <Crown className="w-3 h-3" /> Gold
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-sky-500/15 text-sky-900 font-extrabold ${cls}`}>
      <BadgeCheck className="w-3 h-3" /> Blue
    </span>
  );
}

export function VerificationIcon({ tier }: { tier: VerificationTier }) {
  if (tier === "gold") return <Crown className="w-4 h-4 text-amber-600" />;
  if (tier === "blue") return <BadgeCheck className="w-4 h-4 text-sky-600" />;
  return <Shield className="w-4 h-4 text-muted-foreground opacity-40" />;
}
