import { describe, expect, it, vi } from "vitest";
import { canUseDatabaseBusinessId, fetchBusinessByRef } from "../src/lib/fetch-business";

vi.mock("../src/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(),
  },
}));

describe("fetchBusinessByRef", () => {
  it("falls back to the public demo business dataset when Supabase returns no match", async () => {
    const { supabase } = await import("../src/integrations/supabase/client");
    const fromMock = vi.mocked(supabase.from);

    fromMock.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
    } as any);

    const result = await fetchBusinessByRef("glow-beauty-studio");

    expect(result.error).toBeNull();
    expect(result.data).not.toBeNull();
    expect(result.data?.name).toBe("Glow Beauty Studio");
    expect(result.data?.slug).toBe("glow-beauty-studio");
  });
});

describe("canUseDatabaseBusinessId", () => {
  it("returns false for local/demo business ids such as b6", () => {
    expect(canUseDatabaseBusinessId("b6")).toBe(false);
  });

  it("returns true for real UUID business ids", () => {
    expect(canUseDatabaseBusinessId("550e8400-e29b-41d4-a716-446655440000")).toBe(true);
  });
});
