import { describe, expect, it } from "vitest";
import { ensureBusinessImageFallback, DEFAULT_BUSINESS_AVATAR, DEFAULT_BUSINESS_COVER } from "../src/lib/business-avatar";

describe("business avatar fallback", () => {
  it("keeps existing profile and avatar images", () => {
    const business = ensureBusinessImageFallback({
      id: "b1",
      name: "Demo",
      profileImage: "/custom-profile.jpg",
      avatar: "/custom-avatar.jpg",
      logo_url: "/custom-logo.jpg",
    } as any);

    expect(business.profileImage).toBe("/custom-profile.jpg");
    expect(business.avatar).toBe("/custom-avatar.jpg");
    expect(business.logo_url).toBe("/custom-logo.jpg");
  });

  it("applies the default avatar when image fields are missing", () => {
    const business = ensureBusinessImageFallback({
      id: "b2",
      name: "Fallback Demo",
    } as any);

    expect(business.profileImage).toBe(DEFAULT_BUSINESS_AVATAR);
    expect(business.avatar).toBe(DEFAULT_BUSINESS_AVATAR);
    expect(business.logo_url).toBe(DEFAULT_BUSINESS_AVATAR);
  });

  it("does not reuse the cover image as the profile image", () => {
    const business = ensureBusinessImageFallback({
      id: "b3",
      name: "Cover Only Demo",
      coverImage: "/custom-cover.jpg",
    } as any);

    expect(business.profileImage).toBe(DEFAULT_BUSINESS_AVATAR);
    expect(business.coverImage).toBe("/custom-cover.jpg");
    expect(business.image).toBe(DEFAULT_BUSINESS_COVER);
  });
});
