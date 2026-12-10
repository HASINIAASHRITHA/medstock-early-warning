import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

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

      fireEvent.click(screen.getByRole("button", { name: /view matching transfer/i }));

      const transferCard = document.getElementById("transfer-X-B-A");
      expect(transferCard).not.toBeNull();
      expect(transferCard?.textContent).toContain("Transfer");
      expect(transferCard?.textContent).toContain("Medicine X");
    } finally {
      vi.useRealTimers();
    }
  });
});
