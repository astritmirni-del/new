import { beforeEach, describe, expect, it } from "vitest";
import { getLocalBusinesses } from "../src/lib/local-business-store";
import { mergeLocalVerificationOverride, saveLocalVerificationOverride } from "../src/lib/verification";

describe("local verification overrides", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("stores a user tier locally without email_confirmed_at", () => {
    const result = saveLocalVerificationOverride("user", "user_1", "gold");

    expect(result).toMatchObject({
      vip_tier: "gold",
      verification_tier: "gold",
      is_verified: true,
    });

    expect(result).not.toHaveProperty("email_confirmed_at");
  });

  it("merges the override into cards and profile records immediately", () => {
    saveLocalVerificationOverride("business", "biz_1", "blue");

    const enriched = mergeLocalVerificationOverride("business", "biz_1", { id: "biz_1", name: "Demo" });

    expect(enriched).toMatchObject({
      id: "biz_1",
      name: "Demo",
      verified_tier: "blue",
      verified: true,
      badges: ["verified_blue"],
    });
  });

  it("preserves media aliases in local business data for rendering", () => {
    window.localStorage.setItem(
      "upio_local_businesses",
      JSON.stringify([
        {
          id: "biz_media",
          name: "Media Business",
          category: "Salon",
          city: "Tirana",
          coverImage: "/cover.jpg",
          backgroundImage: "/bg.jpg",
          profileImage: "/avatar.jpg",
          avatar: "/avatar.jpg",
          gallery: ["/g1.jpg", "/g2.jpg"],
          images: ["/g1.jpg", "/g2.jpg"],
          photos: ["/g1.jpg", "/g2.jpg"],
        },
      ]),
    );

    const [business] = getLocalBusinesses();

    expect(business).toMatchObject({
      id: "biz_media",
      coverImage: "/cover.jpg",
      backgroundImage: "/bg.jpg",
      profileImage: "/avatar.jpg",
      avatar: "/avatar.jpg",
      gallery: ["/g1.jpg", "/g2.jpg"],
      images: ["/g1.jpg", "/g2.jpg"],
      photos: ["/g1.jpg", "/g2.jpg"],
    });
  });
});
