import { createFileRoute } from "@tanstack/react-router";

import { MedSupplyApp } from "@/features/medsupply/app";

export { allocateFefo, calculateTransferQuantity, estimateStockoutDays } from "@/features/medsupply/model";
export type { Batch } from "@/features/medsupply/model";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Project MedSupply — Medicine supply intelligence" },
      {
        name: "description",
        content:
          "A simulated medicine supply intelligence dashboard for forecasting stockouts, expiry risk, transfers, and procurement.",
      },
      { property: "og:title", content: "Project MedSupply" },
      {
        property: "og:description",
        content: "Plan medicine supply decisions before a shortage happens.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MedSupplyApp,
});

