import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ProofPhoto } from "@/components/activity/proof-photo";

afterEach(cleanup);

describe("ProofPhoto", () => {
  it("opens an enlarged dialog when the thumbnail is clicked", () => {
    render(<ProofPhoto alt="Proof for Read" url="https://example.com/p.jpg" />);

    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /enlarge photo/i }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Close" })
    ).toBeInTheDocument();
  });

  it("closes the enlarged dialog on Escape", () => {
    render(<ProofPhoto alt="Proof for Read" url="https://example.com/p.jpg" />);
    fireEvent.click(screen.getByRole("button", { name: /enlarge photo/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows a fallback and no button when the photo is unavailable", () => {
    render(<ProofPhoto alt="Proof for Read" url={null} />);

    expect(screen.getByText("Proof unavailable")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
