import { describe, expect, it } from "vitest";
import { ensureBusinessImageFallback } from "../src/lib/business-avatar";

describe("business cover fallback", () => {
  it("keeps existing custom cover images", () => {
    const business = ensureBusinessImageFallback({
      id: "c1",
      name: "Cover Demo",
      coverImage: "/custom-cover.jpg",
      backgroundImage: "/custom-bg.jpg",
    } as any);

    expect(business.coverImage).toBe("/custom-cover.jpg");
    expect(business.backgroundImage).toBe("/custom-bg.jpg");
  });

  it("assigns the default cover image when cover fields are missing", () => {
    const business = ensureBusinessImageFallback({
      id: "c2",
      name: "Missing Cover Demo",
    } as any);

    expect(business.coverImage).toBe("/images/default-business-cover.svg");
    expect(business.backgroundImage).toBe("/images/default-business-cover.svg");
  });

  it("does not reuse the profile image as the cover image", () => {
    const business = ensureBusinessImageFallback({
      id: "c3",
      name: "Profile Only Demo",
      profileImage: "/custom-profile.jpg",
    } as any);

    expect(business.coverImage).toBe("/images/default-business-cover.svg");
    expect(business.profileImage).toBe("/custom-profile.jpg");
  });
});
