import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import React from "react";
import { VerifiedBadge } from "../src/components/upio/VerifiedBadge";
import { normalizeVerificationTier, saveLocalVerificationOverride } from "../src/lib/verification";

describe("verification badge rendering", () => {
  it("normalizes legacy badge values to explicit tiers", () => {
    expect(normalizeVerificationTier("gold")).toBe("gold");
    expect(normalizeVerificationTier("gold_badge")).toBe("gold");
    expect(normalizeVerificationTier("gold_verified")).toBe("gold");
    expect(normalizeVerificationTier("blue")).toBe("blue");
    expect(normalizeVerificationTier("blue_badge")).toBe("blue");
    expect(normalizeVerificationTier("verified")).toBe("blue");
    expect(normalizeVerificationTier("premium")).toBe("gold");
    expect(normalizeVerificationTier("no_badge")).toBe("unverified");
    expect(normalizeVerificationTier("pending_verification")).toBe("unverified");
    expect(normalizeVerificationTier(true)).toBe("blue");
    expect(normalizeVerificationTier(null)).toBe("unverified");
  });

  it("renders gold and blue badges from the actual tier type", () => {
    render(<VerifiedBadge tier="gold" />);
    expect(screen.getByText("Gold Verified")).toBeTruthy();

    render(<VerifiedBadge tier="blue" />);
    expect(screen.getByText("Blue Verified")).toBeTruthy();

    const { rerender } = render(<VerifiedBadge tier="gold_badge" />);
    expect(screen.getAllByText("Gold Verified").length).toBeGreaterThan(0);
    rerender(<VerifiedBadge tier="blue_badge" />);
    expect(screen.getAllByText("Blue Verified").length).toBeGreaterThan(0);
  });

  it("persists the explicit gold tier locally without legacy placeholders", () => {
    const saved = saveLocalVerificationOverride("business", "biz_gold", "gold");

    expect(saved).toMatchObject({
      verified_tier: "gold",
      verified: true,
      verifiedBadge: "gold_badge",
      badges: ["verified_gold"],
      verification: "gold_badge",
    });
  });
});
