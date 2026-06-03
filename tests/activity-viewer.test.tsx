import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ActivityViewer } from "@/components/activity/activity-viewer";
import type { DashboardActivity } from "@/server/dashboard";

afterEach(cleanup);

function buildActivity(
  overrides: Partial<DashboardActivity> = {}
): DashboardActivity {
  return {
    amount: 5,
    displayUnit: "pages",
    durationMinutes: 225,
    goalCategory: "Reading",
    goalId: "goal-1",
    goalTitle: "Read every night",
    id: "activity-1",
    note: "Finished a chapter",
    ownerName: "Alex",
    proofPhotoUrl: "https://example.com/p.jpg",
    timestamp: "2026-06-02T09:00:00.000Z",
    userId: "member-a",
    ...overrides
  };
}

describe("ActivityViewer", () => {
  it("opens the proof photo and details when the trigger is clicked", () => {
    render(
      <ActivityViewer activity={buildActivity()} triggerClassName="trigger">
        open activity
      </ActivityViewer>
    );

    fireEvent.click(screen.getByRole("button", { name: /open activity/i }));

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Reading")).toBeInTheDocument();
    expect(
      within(dialog).getByText(/Alex · 5 pages/)
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText("toward Read every night")
    ).toBeInTheDocument();
    expect(within(dialog).getByText(/3 hrs 45 min/)).toBeInTheDocument();
    expect(
      within(dialog).getByText("Finished a chapter")
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("img", { name: "Proof for Read every night" })
    ).toHaveAttribute("src", "https://example.com/p.jpg");
  });

  it("shows a fallback in the box when the photo is unavailable", () => {
    render(
      <ActivityViewer
        activity={buildActivity({ proofPhotoUrl: null })}
        triggerClassName="trigger"
      >
        open activity
      </ActivityViewer>
    );

    fireEvent.click(screen.getByRole("button", { name: /open activity/i }));

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Proof unavailable")).toBeInTheDocument();
    expect(within(dialog).queryByRole("img")).toBeNull();
  });
});
