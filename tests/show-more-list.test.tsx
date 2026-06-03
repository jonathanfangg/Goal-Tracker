import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ShowMoreList } from "@/components/ui/show-more-list";

afterEach(cleanup);

describe("ShowMoreList", () => {
  it("shows only the initial count and reveals the rest on click", () => {
    render(
      <ShowMoreList initialCount={2} label="activities">
        <p key="a">first</p>
        <p key="b">second</p>
        <p key="c">third</p>
      </ShowMoreList>
    );

    expect(screen.getByText("first")).toBeInTheDocument();
    expect(screen.getByText("second")).toBeInTheDocument();
    expect(screen.queryByText("third")).toBeNull();

    fireEvent.click(
      screen.getByRole("button", { name: /show 1 more activities/i })
    );

    expect(screen.getByText("third")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /show/i })).toBeNull();
  });

  it("shows no control when items fit within the initial count", () => {
    render(
      <ShowMoreList initialCount={5}>
        <p key="a">only</p>
      </ShowMoreList>
    );

    expect(screen.queryByRole("button")).toBeNull();
  });
});
