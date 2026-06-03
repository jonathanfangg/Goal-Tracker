import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Lightbox } from "@/components/ui/lightbox";

afterEach(cleanup);

function renderLightbox() {
  return render(
    <Lightbox label="Example dialog" trigger="Open" triggerClassName="trigger">
      <p>Modal body</p>
    </Lightbox>
  );
}

describe("Lightbox", () => {
  it("is closed until the trigger is clicked", () => {
    renderLightbox();

    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Open" }));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Modal body")).toBeInTheDocument();
  });

  it("closes on Escape", () => {
    renderLightbox();
    fireEvent.click(screen.getByRole("button", { name: "Open" }));

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("closes when the backdrop is clicked but not the content", () => {
    renderLightbox();
    fireEvent.click(screen.getByRole("button", { name: "Open" }));

    fireEvent.click(screen.getByText("Modal body"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("dialog"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("closes with the Close button", () => {
    renderLightbox();
    fireEvent.click(screen.getByRole("button", { name: "Open" }));

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
