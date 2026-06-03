import type { User } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import { resolveProfileDisplayName } from "@/server/profiles";

function buildUser(overrides: Partial<User>): User {
  return {
    app_metadata: {},
    aud: "authenticated",
    created_at: new Date(0).toISOString(),
    id: "00000000-0000-0000-0000-000000000000",
    user_metadata: {},
    ...overrides
  } as User;
}

describe("resolveProfileDisplayName", () => {
  it("uses trimmed signup metadata when present", () => {
    const user = buildUser({
      email: "jonathan@example.com",
      user_metadata: {
        display_name: " Jonathan "
      }
    });

    expect(resolveProfileDisplayName(user)).toBe("Jonathan");
  });

  it("falls back to the email local part", () => {
    const user = buildUser({
      email: "jonathan@example.com"
    });

    expect(resolveProfileDisplayName(user)).toBe("jonathan");
  });

  it("falls back to a nonblank default name", () => {
    const user = buildUser({});

    expect(resolveProfileDisplayName(user)).toBe("Account member");
  });
});
