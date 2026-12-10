import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import axe from "axe-core";

import { MedSupplyApp } from "@/features/medsupply/app";

// The routing test only matches a path; it never renders anything, so a missing
// import (an undefined component) passed the suite while blanking the real page.
describe("App render", () => {
  it("renders the command center shell instead of throwing", () => {
    render(<MedSupplyApp />);

    expect(screen.getByRole("heading", { name: "Supply command center" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Redistribution/ })).toBeInTheDocument();
  });

  it("opens the transfer proposal matching Facility B's at-risk Medicine X batch", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-10T00:00:00.000Z"));

    try {
      render(<MedSupplyApp />);

      fireEvent.click(screen.getByRole("button", { name: "Expiry" }));
      expect(screen.getByText("B-X-LOT-1")).toBeInTheDocument();

      fireEvent.click(
        screen.getByRole("button", {
          name: "View matching transfer for B-X-LOT-1",
        }),
      );

      const transferCard = document.getElementById("transfer-X-B-A");
      expect(transferCard).not.toBeNull();
      expect(transferCard?.textContent).toContain("Transfer");
      expect(transferCard?.textContent).toContain("Medicine X");
    } finally {
      vi.useRealTimers();
    }
  });

  it("provides a skip link and resets what-if controls", () => {
    render(<MedSupplyApp />);

    expect(screen.getByRole("link", { name: "Skip to main content" })).toHaveAttribute(
      "href",
      "#main-content",
    );

    const demand = screen.getByRole("slider", { name: "Daily demand" });
    fireEvent.change(demand, { target: { value: "25" } });
    expect(screen.getByText("+25%")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reset what-if controls" }));
    expect(screen.getByText("0%")).toBeInTheDocument();
  });

  it("requires authorization before confirming a transfer approval", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-10T00:00:00.000Z"));

    try {
      render(<MedSupplyApp />);

      fireEvent.click(screen.getByRole("button", { name: /^Redistribution/ }));
      const [approveButton] = screen.getAllByRole("button", { name: "Approve transfer" });
      expect(approveButton).toBeDefined();
      fireEvent.click(approveButton!);

      const confirm = screen.getByRole("button", { name: "Confirm approval" });
      expect(confirm).toBeDisabled();

      fireEvent.click(
        screen.getByRole("checkbox", {
          name: "I confirm that I am authorised to make this decision.",
        }),
      );
      expect(confirm).toBeEnabled();

      fireEvent.click(confirm);
      expect(screen.getByText(/Inventory and forecasts updated/)).toBeInTheDocument();
      expect(screen.getByText("Recent decisions")).toBeInTheDocument();
      expect(screen.getByText(/simulated inventory updated/)).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("has no automatically detectable WCAG violations on the dashboard", async () => {
    const { container } = render(<MedSupplyApp />);
    const results = await axe.run(container);

    expect(
      results.violations.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        targets: violation.nodes.map((node) => node.target),
        help: violation.help,
      })),
    ).toEqual([]);
  });

  it("restores focus after closing the approval dialog with Escape", () => {
    render(<MedSupplyApp />);

    fireEvent.click(screen.getByRole("button", { name: /^Redistribution/ }));
    const [approveButton] = screen.getAllByRole("button", { name: "Approve transfer" });
    expect(approveButton).toBeDefined();
    approveButton!.focus();
    fireEvent.click(approveButton!);

    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(approveButton).toHaveFocus();
  });
});
