import { describe, expect, it } from "vitest";

import { formatDateTime } from "@/lib/format";

describe("formatDateTime", () => {
  it("renders stored UTC timestamps in the app timezone", () => {
    expect(formatDateTime("2026-06-04T01:56:00.000Z")).toContain("9:56 PM");
  });
});
