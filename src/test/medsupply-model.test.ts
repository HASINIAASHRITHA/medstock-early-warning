import { describe, expect, it } from "vitest";

import {
  allocateFefo,
  buildBatchExpiryProjections,
  buildModels,
  buildTransferPlan,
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
    expect(adjusted.forecastDaily[0] ?? 0).toBeCloseTo((baseline.forecastDaily[0] ?? 0) * 1.25);
    expect(adjusted.forecastLowDaily[0] ?? 0).toBeCloseTo(
      (baseline.forecastLowDaily[0] ?? 0) * 1.25,
    );
    expect(adjusted.forecastHighDaily[0] ?? 0).toBeCloseTo(
      (baseline.forecastHighDaily[0] ?? 0) * 1.25,
    );
  });

  it("orders batch projections in global FEFO expiry-date order", () => {
    const inventory = makeInventory(today);
    const models = buildModels(inventory, makeHistory(today), 0, null, today);
    const projections = buildBatchExpiryProjections(inventory, models, today);

    expect(projections.length).toBeGreaterThan(1);
    for (let index = 1; index < projections.length; index += 1) {
      const previous = projections[index - 1];
      const current = projections[index];
      if (!previous || !current) continue;
      expect(previous.batch.expiresOn <= current.batch.expiresOn).toBe(true);
    }
  });

  it("flags Facility B Medicine X as under-consumed before its December 28, 2026 expiry", () => {
    const inventory = makeInventory(today);
    const models = buildModels(inventory, makeHistory(today), 0, null, today);
    const batch = buildBatchExpiryProjections(inventory, models, today).find(
      (insight) =>
        insight.facility === "B" &&
        insight.medicine === "X" &&
        insight.batch.expiresOn === "2026-12-28",
    );

    if (!batch)
      throw new Error("Expected the Facility B Medicine X batch expiring December 28, 2026");

    expect(batch.daysUntilExpiry).toBe(18);
    expect(batch.projectedConsumed).toBeLessThan(batch.batch.quantity);
    expect(batch.projectedWaste).toBeGreaterThan(0);
  });

  it("treats invalid stockout inputs safely", () => {
    expect(estimateStockoutDays(Number.NaN, [1, 2])).toBe(0);
    expect(estimateStockoutDays(10, [Number.NaN, 5, 5])).toBe(3);
  });

  it("does not recommend a transfer for zero recipient demand or invalid pack size", () => {
    expect(
      calculateTransferQuantity({
        recipientStock: 10,
        recipientDailyDemand: 0,
        targetDays: 21,
        donorStock: 100,
        donorSafetyStock: 20,
        travelDays: 2,
        daysUntilStockout: 5,
      }),
    ).toBe(0);

    expect(
      calculateTransferQuantity({
        recipientStock: 10,
        recipientDailyDemand: 2,
        targetDays: 21,
        donorStock: 100,
        donorSafetyStock: 20,
        travelDays: 2,
        daysUntilStockout: 5,
        packSize: 0,
      }),
    ).toBe(0);
  });

  it("generates a proposal for the known A-X shortage and supports rejection", () => {
    const inventory = makeInventory(today);
    const models = buildModels(inventory, makeHistory(today), 0, null, today);

    const baseline = buildTransferPlan(models, inventory, today, new Set());
    const proposal = baseline.proposals.find(
      (item) => item.recipient === "A" && item.medicine === "X",
    );

    expect(proposal).toBeDefined();
    expect(proposal?.donor).toBe("B");
    expect(proposal?.allocations[0]?.batchId).toBe("B-X-LOT-1");

    const rejected = buildTransferPlan(
      models,
      inventory,
      today,
      new Set(proposal ? [proposal.id] : []),
    );
    expect(
      rejected.proposals.some(
        (item) => item.recipient === "A" && item.medicine === "X" && item.donor === "B",
      ),
    ).toBe(false);
  });

  it("marks shortages blocked when no donor can satisfy the proposal safely", () => {
    const inventory = makeInventory(today);
    const models = buildModels(inventory, makeHistory(today), 0, null, today);
    const cloned = structuredClone(models);

    for (const key of ["B-X", "C-X"] as const) {
      cloned[key].stock = 0;
    }

    const plan = buildTransferPlan(cloned, inventory, today, new Set());
    expect(plan.blocked.some((model) => model.facility === "A" && model.medicine === "X")).toBe(
      true,
    );
  });
});
