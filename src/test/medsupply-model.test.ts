import { describe, expect, it } from "vitest";

import {
  allocateFefo,
  buildModels,
  calculateTransferQuantity,
  estimateStockoutDays,
  makeHistory,
  makeInventory,
  type Batch,
} from "@/features/medsupply/model";

const today = new Date("2026-12-10T00:00:00.000Z");

function getForecastModel(demandAdjustment = 0) {
  const model = buildModels(
    makeInventory(today),
    makeHistory(today),
    demandAdjustment,
    null,
    today,
  )["A-X"];

  if (!model) throw new Error("Expected a forecast model for A-X");
  return model;
}

describe("MedSupply model exports", () => {
  it("keeps fractional stockout timing", () => {
    expect(estimateStockoutDays(10, [2, 3, 10])).toBe(2.5);
  });

  it("does not suggest a transfer that arrives at stockout", () => {
    expect(
      calculateTransferQuantity({
        recipientStock: 0,
        recipientDailyDemand: 2,
        targetDays: 21,
        donorStock: 100,
        donorSafetyStock: 20,
        travelDays: 12,
        daysUntilStockout: 12,
      }),
    ).toBe(0);
  });

  it("allocates available lots in first-expiry-first-out order", () => {
    const batches: Batch[] = [
      { id: "later", lotCode: "L-2", quantity: 7, expiresOn: "2026-12-20" },
      { id: "expired", lotCode: "L-0", quantity: 5, expiresOn: "2026-12-09" },
      { id: "earlier", lotCode: "L-1", quantity: 4, expiresOn: "2026-12-15" },
    ];

    expect(allocateFefo(batches, 8, today)).toEqual([
      { batchId: "earlier", quantity: 4 },
      { batchId: "later", quantity: 4 },
    ]);
  });

  it("keeps the 365-day forecast range ordered and non-negative", () => {
    const model = getForecastModel();

    expect(model.forecastDaily).toHaveLength(365);
    expect(model.forecastLowDaily).toHaveLength(365);
    expect(model.forecastHighDaily).toHaveLength(365);
    expect(model.forecastRangePercent).toBeGreaterThanOrEqual(8);
    expect(model.forecastRangePercent).toBeLessThanOrEqual(35);

    for (let day = 0; day < model.forecastDaily.length; day += 1) {
      const expected = model.forecastDaily[day] ?? 0;
      const low = model.forecastLowDaily[day] ?? 0;
      const high = model.forecastHighDaily[day] ?? 0;

      expect(low).toBeGreaterThanOrEqual(0);
      expect(low).toBeLessThanOrEqual(expected);
      expect(expected).toBeLessThanOrEqual(high);
    }
  });

  it("scales expected demand and forecast bands with the demand adjustment", () => {
    const baseline = getForecastModel();
    const adjusted = getForecastModel(25);

    expect(adjusted.averageDemand).toBeCloseTo(baseline.averageDemand * 1.25);
    expect(adjusted.forecastDaily[0] ?? 0).toBeCloseTo(
      (baseline.forecastDaily[0] ?? 0) * 1.25,
    );
    expect(adjusted.forecastLowDaily[0] ?? 0).toBeCloseTo(
      (baseline.forecastLowDaily[0] ?? 0) * 1.25,
    );
    expect(adjusted.forecastHighDaily[0] ?? 0).toBeCloseTo(
      (baseline.forecastHighDaily[0] ?? 0) * 1.25,
    );
  });
});