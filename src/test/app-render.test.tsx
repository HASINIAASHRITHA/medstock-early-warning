import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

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
});
