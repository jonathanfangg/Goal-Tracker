import { afterEach, describe, expect, it } from "vitest";

import { getPublicSupabaseEnv } from "@/lib/env";

const originalEnv = process.env;

function setEnv(values: Partial<NodeJS.ProcessEnv>) {
  process.env = {
    ...originalEnv,
    ...values
  };
}

afterEach(() => {
  process.env = originalEnv;
});

describe("getPublicSupabaseEnv", () => {
  it("returns the required public Supabase settings", () => {
    setEnv({
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co"
    });

    expect(getPublicSupabaseEnv()).toEqual({
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co"
    });
  });

  it("throws when required public Supabase settings are missing", () => {
    setEnv({
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
      NEXT_PUBLIC_SUPABASE_URL: ""
    });

    expect(() => getPublicSupabaseEnv()).toThrow(
      "Missing required Supabase environment variables: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY"
    );
  });
});
