import {
  Activity,
  ArrowLeftRight,
  Boxes,
  CalendarDays,
  FileText,
  LayoutDashboard,
  ShoppingCart,
  type LucideIcon,
} from "lucide-react";

export type FacilityId = "A" | "B" | "C";
export type MedicineId = "X" | "Y" | "Z";
export type PairKey = `${FacilityId}-${MedicineId}`;
export type Section =
  | "Dashboard"
  | "Expiry"
  | "Inventory"
  | "Predictions"
  | "Redistribution"
  | "Procurement"
  | "Reports";
export type RiskLevel = "Critical" | "Warning" | "Safe";
export type Decision = "approved" | "rejected";

export type Batch = {
  id: string;
  lotCode: string;
  quantity: number;
  expiresOn: string;
  source?: string;
};

export type InventoryState = Record<PairKey, Batch[]>;
export type BatchLayout = { quantity: number; expiryDays: number };
export type TransferAllocation = { batchId: string; quantity: number };
export type TransferProposal = {
  id: string;
  medicine: MedicineId;
  donor: FacilityId;
  recipient: FacilityId;
  quantity: number;
  travelDays: number;
  cost: number;
  daysUntilStockout: number;
  donorAfterTransfer: number;
  donorSafetyStock: number;
  donorDaysOfCover: number;
  arrivalBufferDays: number;
  nearExpiryUnits: number;
  allocations: TransferAllocation[];
};
export type TransferDecisionRecord = {
  proposal: TransferProposal;
  decision: Decision;
  decidedAt: string;
};
export type PairModel = {
  key: PairKey;
  facility: FacilityId;
  medicine: MedicineId;
  supplier: string;
  supplierOnTimeRate: number;
  supplierLeadTimeLow: number;
  supplierLeadTimeHigh: number;
  riskAdjustedLeadTime: number;
  stock: number;
  averageDemand: number;
  recentDemand: number;
  previousDemand: number;
  forecastRangePercent: number;
  seasonalOutlookPercent: number;
  leadTime: number;
  safetyStock: number;
  reorderPoint: number;
  stockoutDays: number;
  stockoutDaysLow: number;
  stockoutDaysHigh: number;
  risk: RiskLevel;
  forecastDaily: number[];
  forecastLowDaily: number[];
  forecastHighDaily: number[];
};
export type ExpiryInsight = {
  key: string;
  pair: PairKey;
  facility: FacilityId;
  medicine: MedicineId;
  batch: Batch;
  daysUntilExpiry: number;
  projectedConsumed: number;
  projectedWaste: number;
};

export const FACILITY_IDS: FacilityId[] = ["A", "B", "C"];
export const MEDICINE_IDS: MedicineId[] = ["X", "Y", "Z"];
export const SECTIONS: Section[] = [
  "Dashboard",
  "Expiry",
  "Inventory",
  "Predictions",
  "Redistribution",
  "Procurement",
  "Reports",
];

export const FACILITIES: Record<FacilityId, { name: string; location: string }> = {
  A: { name: "North Clinic", location: "Facility A · North district" },
  B: { name: "Central Hospital", location: "Facility B · Central district" },
  C: { name: "Riverside Health", location: "Facility C · Riverside district" },
};

export const MEDICINES: Record<MedicineId, { name: string; category: string; supplier: string }> = {
  X: { name: "Medicine X", category: "Essential · oral", supplier: "Northstar Pharma" },
  Y: { name: "Medicine Y", category: "Essential · oral", supplier: "Meridian Health" },
  Z: { name: "Medicine Z", category: "Cold-chain · injectable", supplier: "Aster Biologics" },
};

const STARTING_STOCK: Record<FacilityId, Record<MedicineId, number>> = {
  A: { X: 5, Y: 80, Z: 20 },
  B: { X: 100, Y: 10, Z: 15 },
  C: { X: 20, Y: 15, Z: 120 },
};

const BASE_DEMAND: Record<FacilityId, Record<MedicineId, number>> = {
  A: { X: 1.13, Y: 1.2, Z: 0.92 },
  B: { X: 1.7, Y: 1.12, Z: 0.82 },
  C: { X: 0.76, Y: 0.91, Z: 1.2 },
};

const SUPPLIER_LEAD_DAYS: Record<PairKey, number> = {
  "A-X": 4,
  "A-Y": 5,
  "A-Z": 6,
  "B-X": 5,
  "B-Y": 3,
  "B-Z": 4,
  "C-X": 3,
  "C-Y": 6,
  "C-Z": 7,
};

type SupplierReliability = { onTimeRate: number; typicalDelayDays: number };

const SUPPLIER_RELIABILITY: Record<string, SupplierReliability> = {
  "Northstar Pharma": { onTimeRate: 0.92, typicalDelayDays: 2 },
  "Meridian Health": { onTimeRate: 0.96, typicalDelayDays: 1 },
  "Aster Biologics": { onTimeRate: 0.88, typicalDelayDays: 3 },
};

const TRANSPORT: Record<string, { days: number; cost: number }> = {
  "A-B": { days: 1.4, cost: 28 },
  "A-C": { days: 2.8, cost: 54 },
  "B-A": { days: 1.3, cost: 26 },
  "B-C": { days: 2.2, cost: 43 },
  "C-A": { days: 2.6, cost: 52 },
  "C-B": { days: 1.9, cost: 37 },
};

const BATCH_LAYOUTS: Record<PairKey, BatchLayout[]> = {
  "A-X": [{ quantity: 5, expiryDays: 155 }],
  "B-X": [
    { quantity: 60, expiryDays: 18 },
    { quantity: 40, expiryDays: 155 },
  ],
  "C-X": [{ quantity: 20, expiryDays: 112 }],
  "A-Y": [
    { quantity: 50, expiryDays: 96 },
    { quantity: 30, expiryDays: 210 },
  ],
  "B-Y": [{ quantity: 10, expiryDays: 66 }],
  "C-Y": [{ quantity: 15, expiryDays: 82 }],
  "A-Z": [{ quantity: 20, expiryDays: 125 }],
  "B-Z": [{ quantity: 15, expiryDays: 105 }],
  "C-Z": [
    { quantity: 70, expiryDays: 27 },
    { quantity: 50, expiryDays: 190 },
  ],
};

const WEEKLY_PATTERN = [1.16, 1.03, 0.94, 1.02, 1.09, 0.86, 0.9];
export const SAFETY_BUFFER_DAYS = 7;
export const TRANSFER_TARGET_DAYS = 21;
const PACK_SIZE = 5;
const DAY_MS = 86_400_000;

export const NAV_ICONS: Record<Section, LucideIcon> = {
  Dashboard: LayoutDashboard,
  Expiry: CalendarDays,
  Inventory: Boxes,
  Predictions: Activity,
  Redistribution: ArrowLeftRight,
  Procurement: ShoppingCart,
  Reports: FileText,
};

export function pairKey(facility: FacilityId, medicine: MedicineId): PairKey {
  return `${facility}-${medicine}`;
}

function mean(values: readonly number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((total, value) => total + value, 0) / values.length;
}

function deterministicUnit(seed: number): number {
  const value = Math.sin(seed * 12.9898 + 78.233) * 43_758.5453;
  return value - Math.floor(value);
}

export function dateOffset(today: Date, days: number): string {
  return new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + days))
    .toISOString()
    .slice(0, 10);
}

export function daysBetween(today: Date, dateString: string): number {
  const start = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return Math.ceil((Date.parse(`${dateString}T00:00:00Z`) - start) / DAY_MS);
}

export function makeHistory(today: Date): Record<PairKey, number[]> {
  const history = {} as Record<PairKey, number[]>;
  const facilityIndex: Record<FacilityId, number> = { A: 1, B: 2, C: 3 };
  const medicineIndex: Record<MedicineId, number> = { X: 1, Y: 2, Z: 3 };

  for (const facility of FACILITY_IDS) {
    for (const medicine of MEDICINE_IDS) {
      const key = pairKey(facility, medicine);
      const series: number[] = [];
      const currentWeekday = today.getUTCDay();

      for (let day = 0; day < 90; day += 1) {
        const weekday = (currentWeekday - 89 + day + 700) % 7;
        const seed = facilityIndex[facility] * 173 + medicineIndex[medicine] * 97 + day * 41;
        const noise = 0.82 + deterministicUnit(seed) * 0.36;
        const gentleTrend = 0.96 + (day / 89) * 0.08;
        const seasonalPhase = facilityIndex[facility] * 5 + medicineIndex[medicine] * 3;
        const monthlyWave = 1 + Math.sin(((day + seasonalPhase) * Math.PI) / 14) * 0.045;
        const demand = BASE_DEMAND[facility][medicine] * WEEKLY_PATTERN[weekday]!;
        series.push(Math.max(0.05, demand * noise * gentleTrend * monthlyWave));
      }

      history[key] = series;
    }
  }

  return history;
}

export function makeInventory(today: Date): InventoryState {
  const inventory = {} as InventoryState;

  for (const facility of FACILITY_IDS) {
    for (const medicine of MEDICINE_IDS) {
      const key = pairKey(facility, medicine);
      const layouts = BATCH_LAYOUTS[key] ?? [
        { quantity: STARTING_STOCK[facility][medicine], expiryDays: 120 },
      ];
      inventory[key] = layouts.map((layout, index) => ({
        id: `${key}-LOT-${index + 1}`,
        lotCode: `${medicine}-${facility}${String(index + 1).padStart(2, "0")}`,
        quantity: layout.quantity,
        expiresOn: dateOffset(today, layout.expiryDays),
      }));
    }
  }

  return inventory;
}

function usableStock(batches: readonly Batch[], today: Date): number {
  return batches.reduce((total, batch) => {
    if (!Number.isFinite(batch.quantity) || batch.quantity <= 0) return total;
    const remainingDays = daysBetween(today, batch.expiresOn);
    return Number.isFinite(remainingDays) && remainingDays >= 0 ? total + batch.quantity : total;
  }, 0);
}

type DemandForecast = {
  expected: number[];
  low: number[];
  high: number[];
  rangePercent: number;
  seasonalOutlookPercent: number;
};

function forecastDemand(
  history: readonly number[],
  demandAdjustment: number,
  horizon: number,
  currentWeekday: number,
): DemandForecast {
  const recent = history.slice(-14);
  const previous = history.slice(-28, -14);
  const recentMean = mean(recent);
  const previousMean = mean(previous);
  const trendPerDay = (recentMean - previousMean) / 14;
  const weekdayBuckets: number[][] = Array.from({ length: 7 }, () => []);
  const firstWeekday = (currentWeekday - history.length + 1 + 700) % 7;

  history.forEach((value, index) => {
    const weekday = (firstWeekday + index) % 7;
    weekdayBuckets[weekday]?.push(value);
  });

  const weekdayMeans = weekdayBuckets.map((bucket) => mean(bucket));
  const cycleBuckets: number[][] = Array.from({ length: 28 }, () => []);
  history.forEach((value, index) => {
    const weekday = (firstWeekday + index) % 7;
    const baseline = weekdayMeans[weekday] ?? 0;
    if (baseline > 0) cycleBuckets[index % 28]?.push(value / baseline);
  });
  const cycleMeans = cycleBuckets.map((bucket) => mean(bucket));
  const cycleBaseline = mean(cycleMeans.filter((value) => value > 0));
  const multiplier = Math.max(0, 1 + demandAdjustment / 100);

  const expected = Array.from({ length: horizon }, (_, index) => {
    const offset = index + 1;
    const weekday = (currentWeekday + index + 1) % 7;
    const weekdayMean = weekdayMeans[weekday] ?? 0;
    const weekdayFactor = weekdayMean / recentMean;
    const cycleIndex = (history.length + index) % 28;
    const cycleValue = cycleMeans[cycleIndex] ?? 0;
    const cycleFactor = cycleBaseline > 0 && cycleValue > 0 ? cycleValue / cycleBaseline : 1;
    const seasonalFactor = Math.max(0.82, Math.min(1.18, weekdayFactor * cycleFactor));
    const trendAdjustedMean = Math.max(0, recentMean + trendPerDay * offset);
    return trendAdjustedMean * seasonalFactor * multiplier;
  });

  const recentResiduals = history.slice(-56).map((value, index) => {
    const seriesIndex = history.length - Math.min(56, history.length) + index;
    const weekday = (firstWeekday + seriesIndex) % 7;
    const weekdayMean = weekdayMeans[weekday] ?? 0;
    return weekdayMean > 0 ? value / weekdayMean : 1;
  });
  const residualMean = mean(recentResiduals);
  const residualDeviation = Math.sqrt(
    mean(recentResiduals.map((value) => (value - residualMean) ** 2)),
  );
  const rangeRatio = Math.max(0.08, Math.min(0.35, residualDeviation * 1.28));
  const forecastRange = (ratio: number) =>
    expected.map((demand, index) => {
      const widening = Math.min(1.45, Math.sqrt(1 + (index + 1) / 28));
      return demand * Math.max(0, 1 + ratio * widening);
    });
  const factorOutlook = expected.slice(0, 14).map((demand, index) => {
    const baseline = Math.max(0.001, recentMean + trendPerDay * (index + 1));
    return demand / (baseline * multiplier || 1);
  });

  return {
    expected,
    low: forecastRange(-rangeRatio),
    high: forecastRange(rangeRatio),
    rangePercent: Math.round(rangeRatio * 100),
    seasonalOutlookPercent: Math.round((mean(factorOutlook) - 1) * 100),
  };
}

export function estimateStockoutDays(stock: number, dailyForecast: readonly number[]): number {
  const safeStock = Number.isFinite(stock) ? Math.max(0, stock) : 0;
  if (safeStock <= 0) return 0;
  let remaining = safeStock;

  for (let index = 0; index < dailyForecast.length; index += 1) {
    const forecastValue = dailyForecast[index] ?? 0;
    const dailyDemand = Number.isFinite(forecastValue) ? Math.max(0, forecastValue) : 0;
    if (dailyDemand === 0) continue;
    if (dailyDemand >= remaining) return index + remaining / dailyDemand;
    remaining -= dailyDemand;
  }

  return Infinity;
}

export function calculateTransferQuantity(input: {
  recipientStock: number;
  recipientDailyDemand: number;
  targetDays: number;
  donorStock: number;
  donorSafetyStock: number;
  travelDays: number;
  daysUntilStockout: number;
  packSize?: number;
}): number {
  const packSize = input.packSize ?? PACK_SIZE;
  const recipientStock = Number.isFinite(input.recipientStock)
    ? Math.max(0, input.recipientStock)
    : 0;
  const recipientDailyDemand = Number.isFinite(input.recipientDailyDemand)
    ? Math.max(0, input.recipientDailyDemand)
    : 0;
  const targetDays = Number.isFinite(input.targetDays) ? Math.max(0, input.targetDays) : 0;
  const donorStock = Number.isFinite(input.donorStock) ? Math.max(0, input.donorStock) : 0;
  const donorSafetyStock = Number.isFinite(input.donorSafetyStock)
    ? Math.max(0, input.donorSafetyStock)
    : 0;
  const travelDays = Number.isFinite(input.travelDays) ? Math.max(0, input.travelDays) : 0;
  const daysUntilStockout = Number.isFinite(input.daysUntilStockout)
    ? Math.max(0, input.daysUntilStockout)
    : 0;

  if (!Number.isFinite(packSize) || packSize <= 0) return 0;
  if (daysUntilStockout <= 0 || travelDays >= daysUntilStockout) return 0;
  if (recipientDailyDemand === 0) return 0;

  const availableAtArrival = Math.max(0, recipientStock - recipientDailyDemand * travelDays);
  const targetStock = recipientDailyDemand * targetDays;
  const needed = Math.ceil(Math.max(0, targetStock - availableAtArrival) / packSize) * packSize;
  const donorSurplus = Math.max(0, donorStock - donorSafetyStock);
  const safeDonorCapacity = Math.floor(donorSurplus / packSize) * packSize;

  return Math.min(needed, safeDonorCapacity);
}

export function allocateFefo(
  batches: readonly Batch[],
  requested: number,
  today = new Date(),
): TransferAllocation[] {
  const safeRequested = Number.isFinite(requested) ? Math.max(0, requested) : 0;
  let remaining = safeRequested;
  const allocations: TransferAllocation[] = [];
  const fefo = [...batches]
    .filter(
      (batch) =>
        Number.isFinite(batch.quantity) &&
        batch.quantity > 0 &&
        daysBetween(today, batch.expiresOn) >= 0,
    )
    .sort((left, right) => left.expiresOn.localeCompare(right.expiresOn));

  for (const batch of fefo) {
    if (remaining <= 0) break;
    const quantity = Math.min(batch.quantity, remaining);
    allocations.push({ batchId: batch.id, quantity });
    remaining -= quantity;
  }

  return allocations;
}

function riskFor(days: number): RiskLevel {
  if (days < 5) return "Critical";
  if (days < 10) return "Warning";
  return "Safe";
}

export function buildModels(
  inventory: InventoryState,
  history: Record<PairKey, number[]>,
  demandAdjustment: number,
  leadTimeOverride: number | null,
  today: Date,
): Record<PairKey, PairModel> {
  const models = {} as Record<PairKey, PairModel>;
  const currentWeekday = today.getUTCDay();

  for (const facility of FACILITY_IDS) {
    for (const medicine of MEDICINE_IDS) {
      const key = pairKey(facility, medicine);
      const series = history[key] ?? [];
      const batches = inventory[key] ?? [];
      const stock = usableStock(batches, today);
      const averageDemand = mean(series.slice(-28)) * Math.max(0, 1 + demandAdjustment / 100);
      const safetyStock = averageDemand * SAFETY_BUFFER_DAYS;
      const leadTime = leadTimeOverride ?? SUPPLIER_LEAD_DAYS[key];
      const supplier = MEDICINES[medicine].supplier;
      const supplierProfile = SUPPLIER_RELIABILITY[supplier] ?? {
        onTimeRate: 0.9,
        typicalDelayDays: 2,
      };
      const supplierLeadTimeLow = Math.max(1, leadTime - 1);
      const supplierLeadTimeHigh = leadTime + supplierProfile.typicalDelayDays;
      const riskAdjustedLeadTime =
        leadTime + (1 - supplierProfile.onTimeRate) * supplierProfile.typicalDelayDays;
      const demandForecast = forecastDemand(series, demandAdjustment, 365, currentWeekday);
      const stockoutDays = estimateStockoutDays(stock, demandForecast.expected);
      const stockoutDaysLow = estimateStockoutDays(stock, demandForecast.high);
      const stockoutDaysHigh = estimateStockoutDays(stock, demandForecast.low);

      models[key] = {
        key,
        facility,
        medicine,
        supplier,
        supplierOnTimeRate: supplierProfile.onTimeRate,
        supplierLeadTimeLow,
        supplierLeadTimeHigh,
        riskAdjustedLeadTime,
        stock,
        averageDemand,
        recentDemand: mean(series.slice(-14)) * Math.max(0, 1 + demandAdjustment / 100),
        previousDemand: mean(series.slice(-28, -14)) * Math.max(0, 1 + demandAdjustment / 100),
        forecastRangePercent: demandForecast.rangePercent,
        seasonalOutlookPercent: demandForecast.seasonalOutlookPercent,
        leadTime,
        safetyStock,
        reorderPoint: averageDemand * riskAdjustedLeadTime + safetyStock,
        stockoutDays,
        stockoutDaysLow,
        stockoutDaysHigh,
        risk: riskFor(stockoutDaysLow),
        forecastDaily: demandForecast.expected,
        forecastLowDaily: demandForecast.low,
        forecastHighDaily: demandForecast.high,
      };
    }
  }

  return models;
}

export function buildExpiryInsights(
  inventory: InventoryState,
  models: Record<PairKey, PairModel>,
  today: Date,
): ExpiryInsight[] {
  return buildBatchExpiryProjections(inventory, models, today).filter(
    (insight) => insight.daysUntilExpiry <= 30 || insight.projectedWaste > 0,
  );
}

export function buildBatchExpiryProjections(
  inventory: InventoryState,
  models: Record<PairKey, PairModel>,
  today: Date,
): ExpiryInsight[] {
  const insights: ExpiryInsight[] = [];

  for (const facility of FACILITY_IDS) {
    for (const medicine of MEDICINE_IDS) {
      const key = pairKey(facility, medicine);
      const model = models[key];
      if (!model) continue;
      const batches = [...(inventory[key] ?? [])].sort((a, b) =>
        a.expiresOn.localeCompare(b.expiresOn),
      );
      let earlierConsumed = 0;

      for (const batch of batches) {
        if (batch.quantity <= 0) continue;
        const daysUntilExpiry = daysBetween(today, batch.expiresOn);
        const demandBeforeExpiry = model.forecastDaily
          .slice(0, Math.max(0, Math.min(365, daysUntilExpiry)))
          .reduce((total, demand) => total + demand, 0);
        const projectedConsumed = Math.min(
          batch.quantity,
          Math.max(0, demandBeforeExpiry - earlierConsumed),
        );
        const projectedWaste = Math.max(0, batch.quantity - projectedConsumed);

        insights.push({
          key: batch.id,
          pair: key,
          facility,
          medicine,
          batch,
          daysUntilExpiry,
          projectedConsumed,
          projectedWaste,
        });

        earlierConsumed += projectedConsumed;
      }
    }
  }

  return insights.sort((left, right) => {
    const expiryComparison = left.batch.expiresOn.localeCompare(right.batch.expiresOn);
    if (expiryComparison !== 0) return expiryComparison;
    return (
      left.facility.localeCompare(right.facility) || left.medicine.localeCompare(right.medicine)
    );
  });
}

function scoreTransferProposal(proposal: TransferProposal): number {
  const nearExpiryBenefit = proposal.nearExpiryUnits * 0.01;
  const safetyPenalty = Math.max(0, proposal.donorSafetyStock - proposal.donorAfterTransfer) * 100;
  return (
    proposal.travelDays * 10 +
    proposal.cost -
    proposal.arrivalBufferDays * 2 -
    nearExpiryBenefit +
    safetyPenalty
  );
}

export function formatNumber(value: number, digits = 0): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  }).format(value);
}

export function formatDays(value: number): string {
  if (!Number.isFinite(value)) return "No depletion modeled";
  if (value <= 0) return "0 days";
  if (value < 1) return "<1 day";
  return `${formatNumber(value, 1)} days`;
}

export function formatStockoutWindow(low: number, high: number): string {
  if (!Number.isFinite(low) || !Number.isFinite(high)) return "No depletion modeled";
  const roundedLow = formatNumber(Math.max(0, low), 1);
  const roundedHigh = formatNumber(Math.max(0, high), 1);
  return roundedLow === roundedHigh ? `${roundedLow} days` : `${roundedLow}–${roundedHigh} days`;
}

export function formatDate(dateString: string): string {
  const date = new Date(`${dateString}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return "Invalid date";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function riskClass(risk: RiskLevel): "risk-critical" | "risk-warning" | "risk-safe" {
  if (risk === "Critical") return "risk-critical";
  if (risk === "Warning") return "risk-warning";
  return "risk-safe";
}

export function buildTransferPlan(
  models: Record<PairKey, PairModel>,
  inventory: InventoryState,
  today: Date,
  rejectedIds: ReadonlySet<string>,
): { proposals: TransferProposal[]; blocked: PairModel[] } {
  const proposals: TransferProposal[] = [];
  const blocked: PairModel[] = [];
  const shortageModels = Object.values(models)
    .filter((model) => Number.isFinite(model.stockoutDays) && model.stockoutDays < 10)
    .sort((left, right) => left.stockoutDays - right.stockoutDays);

  for (const recipientModel of shortageModels) {
    const candidates: TransferProposal[] = [];

    for (const donor of FACILITY_IDS) {
      if (donor === recipientModel.facility) continue;
      const donorKey = pairKey(donor, recipientModel.medicine);
      const donorModel = models[donorKey];
      const route = TRANSPORT[`${donor}-${recipientModel.facility}`];
      if (!donorModel || !route) continue;

      const conservativeStockoutDays = recipientModel.stockoutDaysLow;
      const quantity = calculateTransferQuantity({
        recipientStock: recipientModel.stock,
        recipientDailyDemand: recipientModel.averageDemand,
        targetDays: TRANSFER_TARGET_DAYS,
        donorStock: donorModel.stock,
        donorSafetyStock: donorModel.safetyStock,
        travelDays: route.days,
        daysUntilStockout: conservativeStockoutDays,
      });
      if (quantity <= 0) continue;

      const id = `${recipientModel.medicine}-${donor}-${recipientModel.facility}`;
      if (rejectedIds.has(id)) continue;

      const allocations = allocateFefo(inventory[donorKey] ?? [], quantity, today);
      const allocatedQuantity = allocations.reduce((total, item) => total + item.quantity, 0);
      if (allocatedQuantity < quantity) continue;

      const donorAfterTransfer = donorModel.stock - quantity;
      const donorDaysOfCover =
        donorModel.averageDemand > 0 ? donorAfterTransfer / donorModel.averageDemand : Infinity;
      const donorBatches = inventory[donorKey] ?? [];
      const nearExpiryUnits = allocations.reduce((total, allocation) => {
        const batch = donorBatches.find((item) => item.id === allocation.batchId);
        return batch && daysBetween(today, batch.expiresOn) <= 30
          ? total + allocation.quantity
          : total;
      }, 0);

      candidates.push({
        id,
        medicine: recipientModel.medicine,
        donor,
        recipient: recipientModel.facility,
        quantity,
        travelDays: route.days,
        cost: route.cost,
        daysUntilStockout: recipientModel.stockoutDays,
        donorAfterTransfer,
        donorSafetyStock: donorModel.safetyStock,
        donorDaysOfCover,
        arrivalBufferDays: conservativeStockoutDays - route.days,
        nearExpiryUnits,
        allocations,
      });
    }

    candidates.sort((left, right) => scoreTransferProposal(left) - scoreTransferProposal(right));
    const bestCandidate = candidates[0];
    if (bestCandidate) proposals.push(bestCandidate);
    else blocked.push(recipientModel);
  }

  return { proposals, blocked };
}
