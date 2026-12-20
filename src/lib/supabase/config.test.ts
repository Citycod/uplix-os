import { afterEach, describe, expect, it, vi } from "vitest";
import { getSupabasePublicConfig } from "./config";

describe("public Supabase configuration", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("requires browser-safe credentials when a client is created", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    expect(() => getSupabasePublicConfig()).toThrow(/Supabase URL and publishable key/);
  });

  it("never returns the server-only key", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "public-key");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "server-secret");
    expect(getSupabasePublicConfig()).toEqual({ url: "https://example.supabase.co", key: "public-key" });
  });
});
