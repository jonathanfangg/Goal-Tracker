import { describe, expect, it } from "vitest";

import {
  parseLoginFormData,
  parseSignUpFormData
} from "@/lib/auth/validation";

function buildFormData(values: Record<string, string>) {
  const formData = new FormData();

  Object.entries(values).forEach(([key, value]) => {
    formData.set(key, value);
  });

  return formData;
}

describe("auth form validation", () => {
  it("normalizes valid login fields", () => {
    const result = parseLoginFormData(
      buildFormData({
        email: " USER@Example.COM ",
        password: "password123"
      })
    );

    expect(result).toEqual({
      fields: {
        email: "user@example.com",
        password: "password123"
      },
      ok: true
    });
  });

  it("rejects invalid login fields", () => {
    expect(
      parseLoginFormData(
        buildFormData({
          email: "not-an-email",
          password: "password123"
        })
      )
    ).toEqual({
      error: "Enter a valid email address.",
      ok: false
    });

    expect(
      parseLoginFormData(
        buildFormData({
          email: "user@example.com",
          password: "short"
        })
      )
    ).toEqual({
      error: "Password must be at least 8 characters.",
      ok: false
    });
  });

  it("requires a display name for sign up", () => {
    expect(
      parseSignUpFormData(
        buildFormData({
          displayName: "",
          email: "user@example.com",
          password: "password123"
        })
      )
    ).toEqual({
      error: "Enter your display name.",
      ok: false
    });
  });

  it("returns valid sign-up fields", () => {
    expect(
      parseSignUpFormData(
        buildFormData({
          displayName: "Jonathan",
          email: "user@example.com",
          password: "password123"
        })
      )
    ).toEqual({
      fields: {
        displayName: "Jonathan",
        email: "user@example.com",
        password: "password123"
      },
      ok: true
    });
  });
});
