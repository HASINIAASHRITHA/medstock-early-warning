import {
  FACILITIES,
  MEDICINES,
  pairKey,
  type ExpiryInsight,
  type FacilityId,
  type PairKey,
  type PairModel,
  type TransferProposal,
} from "./model";

export type ExplainSelection = {
  model: PairModel;
  proposal?: TransferProposal;
  expiryInsight?: ExpiryInsight;
};

export type DashboardRecommendation = {
  id: string;
  kind: "shortage" | "expiry" | "procurement" | "monitor";
  model: PairModel;
  proposal?: TransferProposal;
  expiryInsight?: ExpiryInsight;
};

export type ProcurementSuggestion = {
  expectedDemandDuringLead: number;
  projectedAtArrival: number;
  quantity: number;
};

export type DecisionExplanation = {
  cause: string;
  demandTrendPercent: number;
  daysOfCover: number;
  affectedMedicine: string;
  affectedFacilities: { id: FacilityId; name: string; role: string }[];
  recommendation: {
    title: string;
    reason: string;
    type: "transfer" | "procurement" | "monitor" | "expiry";
  };
  alternatives: {
    action: "Transfer" | "Procurement" | "Do nothing";
    status: "recommended" | "alternative" | "not-recommended";
    summary: string;
  }[];
  stockoutAvoidedDays: number | null;
  unitsSavedFromExpiry: number;
  confidencePercent: number;
  assumptions: string[];
};

export function getProcurementSuggestion(model: PairModel): ProcurementSuggestion {
  const expectedDemandDuringLead = model.forecastDaily
    .slice(0, model.supplierLeadTimeHigh)
    .reduce((total, demand) => total + demand, 0);
  const projectedAtArrival = Math.max(0, model.stock - expectedDemandDuringLead);
  const quantity = Math.max(
    0,
    Math.ceil(model.reorderPoint + model.averageDemand * 14 - projectedAtArrival),
  );

  return { expectedDemandDuringLead, projectedAtArrival, quantity };
}

export function buildDashboardRecommendations(
  models: Record<PairKey, PairModel>,
  proposals: TransferProposal[],
  expiryInsights: ExpiryInsight[],
): DashboardRecommendation[] {
  const allModels = Object.values(models);
  const proposalsByRecipient = new Map(
    proposals.map((proposal) => [pairKey(proposal.recipient, proposal.medicine), proposal]),
  );
  const recommendations: DashboardRecommendation[] = allModels
    .filter((model) => Number.isFinite(model.stockoutDays) && model.stockoutDays < 10)
    .sort((left, right) => left.stockoutDays - right.stockoutDays)
    .slice(0, 3)
    .map((model) => {
      const proposal = proposalsByRecipient.get(model.key);
      return {
        id: `shortage-${model.key}`,
        kind: "shortage",
        model,
        ...(proposal ? { proposal } : {}),
      };
    });

  const topExpiry = expiryInsights.find(
    (insight) => insight.projectedWaste > 0 || insight.daysUntilExpiry <= 30,
  );
  const expiryModel = topExpiry ? models[topExpiry.pair] : undefined;
  if (topExpiry && expiryModel && recommendations.length < 4) {
    const donorProposal = proposals.find(
      (proposal) =>
        proposal.donor === topExpiry.facility && proposal.medicine === topExpiry.medicine,
    );
    recommendations.push({
      id: `expiry-${topExpiry.key}`,
      kind: "expiry",
      model: expiryModel,
      expiryInsight: topExpiry,
      ...(donorProposal ? { proposal: donorProposal } : {}),
    });
  }

  const includedPairs = new Set(recommendations.map((recommendation) => recommendation.model.key));
  const procurementCandidates = allModels
    .filter(
      (model) => !includedPairs.has(model.key) && getProcurementSuggestion(model).quantity > 0,
    )
    .sort(
      (left, right) =>
        getProcurementSuggestion(right).quantity - getProcurementSuggestion(left).quantity,
    );
  for (const model of procurementCandidates) {
    if (recommendations.length >= 3) break;
    recommendations.push({ id: `procurement-${model.key}`, kind: "procurement", model });
    includedPairs.add(model.key);
  }

  const monitoringCandidates = allModels
    .filter((model) => !includedPairs.has(model.key))
    .sort((left, right) => left.stockoutDays - right.stockoutDays);
  for (const model of monitoringCandidates) {
    if (recommendations.length >= 3) break;
    recommendations.push({ id: `monitor-${model.key}`, kind: "monitor", model });
    includedPairs.add(model.key);
  }

  return recommendations.slice(0, 4);
}

export function buildDecisionExplanation(
  selection: ExplainSelection,
  models: Record<PairKey, PairModel>,
  expiryInsights: ExpiryInsight[],
): DecisionExplanation {
  const { model, proposal, expiryInsight } = selection;
  const suggestion = getProcurementSuggestion(model);
  const demandTrendPercent =
    model.previousDemand > 0
      ? ((model.recentDemand - model.previousDemand) / model.previousDemand) * 100
      : model.recentDemand > 0
        ? 100
        : 0;
  const daysOfCover = model.averageDemand > 0 ? model.stock / model.averageDemand : Infinity;
  const trend = demandTrendPercent > 1 ? "rising" : demandTrendPercent < -1 ? "falling" : "steady";
  const cause = `${FACILITIES[model.facility].name} has ${model.stock} usable units against ${model.averageDemand.toFixed(1)} units of average daily demand. Recent demand is ${trend} (${Math.abs(demandTrendPercent).toFixed(0)}% versus the prior 14 days), leaving ${Number.isFinite(daysOfCover) ? `${daysOfCover.toFixed(1)} days` : "no modeled depletion"} of cover. The forecast stockout window is ${formatWindow(model.stockoutDaysLow, model.stockoutDaysHigh)}.`;

  const affected = new Map<FacilityId, string>();
  affected.set(model.facility, expiryInsight ? "Expiry-risk location" : "Forecast location");
  if (proposal) {
    affected.set(proposal.donor, "Proposed transfer donor");
    affected.set(proposal.recipient, "Shortage recipient");
  }
  const affectedFacilities = [...affected.entries()].map(([id, role]) => ({
    id,
    name: FACILITIES[id].name,
    role,
  }));

  const donorWaste = proposal
    ? expiryInsights
        .filter(
          (insight) =>
            insight.facility === proposal.donor && insight.medicine === proposal.medicine,
        )
        .reduce((total, insight) => total + insight.projectedWaste, 0)
    : 0;
  const unitsSavedFromExpiry = proposal ? Math.min(proposal.nearExpiryUnits, donorWaste) : 0;

  let recommendation: DecisionExplanation["recommendation"];
  if (proposal) {
    recommendation = {
      type: "transfer",
      title: `Review a ${proposal.quantity}-unit transfer from Facility ${proposal.donor}`,
      reason: `The ${proposal.travelDays.toFixed(1)}-day route is forecast to arrive ${Math.max(0, proposal.arrivalBufferDays).toFixed(1)} days before the conservative stockout estimate, while leaving the donor above its ${proposal.donorSafetyStock}‑unit safety floor.`,
    };
  } else if (expiryInsight) {
    recommendation = {
      type: "expiry",
      title: `Review lot ${expiryInsight.batch.lotCode} for safe redistribution or supplier return`,
      reason: `The FEFO projection shows ${expiryInsight.projectedWaste} of ${expiryInsight.batch.quantity} units may remain when the lot expires. No matching safe transfer is currently proposed.`,
    };
  } else if (suggestion.quantity > 0 && model.stockoutDaysLow <= model.supplierLeadTimeHigh) {
    recommendation = {
      type: "procurement",
      title: `Add a ${suggestion.quantity}-unit supplier order to the plan`,
      reason: `No feasible transfer is attached to this alert. A planned order supports the ${model.supplierLeadTimeLow}–${model.supplierLeadTimeHigh}-day supplier window; review the interim stockout risk before relying on delivery.`,
    };
  } else if (suggestion.quantity > 0 && model.stock < model.reorderPoint) {
    recommendation = {
      type: "procurement",
      title: `Review a ${suggestion.quantity}-unit supplier order`,
      reason: `Usable stock is below the ${model.reorderPoint.toFixed(1)}-unit risk-adjusted reorder point. Adding the suggestion to the plan does not place an order.`,
    };
  } else {
    recommendation = {
      type: "monitor",
      title: "Monitor stock and keep the current plan under review",
      reason:
        "The current scenario does not indicate a more immediate supported action than continued monitoring.",
    };
  }

  const transferSummary = proposal
    ? `Feasible proposal: ${proposal.quantity} units, ${proposal.travelDays.toFixed(1)} days in transit, and ${proposal.donorAfterTransfer} units remain at the donor.`
    : "Unavailable for this item: no proposal currently passes the donor safety-stock and arrival-time checks.";
  const procurementSummary = `Suggested quantity: ${suggestion.quantity} units. The delivery window is ${model.supplierLeadTimeLow}–${model.supplierLeadTimeHigh} days with ${Math.round(model.supplierOnTimeRate * 100)}% on-time reliability; projected stock at arrival is ${suggestion.projectedAtArrival.toFixed(1)} units before any planned order arrives.`;
  const doNothingSummary = Number.isFinite(model.stockoutDays)
    ? `No action leaves the current stock trajectory unchanged, with the modeled stockout window at ${formatWindow(model.stockoutDaysLow, model.stockoutDaysHigh)}.`
    : expiryInsight
      ? `No lot action leaves up to ${expiryInsight.projectedWaste} units at projected expiry risk.`
      : "No immediate change; continue checking the forecast and reorder point as the scenario updates.";

  const preferredAction =
    recommendation.type === "transfer"
      ? "Transfer"
      : recommendation.type === "procurement"
        ? "Procurement"
        : "Do nothing";
  const alternatives: DecisionExplanation["alternatives"] = [
    {
      action: "Transfer",
      status: preferredAction === "Transfer" ? "recommended" : "alternative",
      summary: transferSummary,
    },
    {
      action: "Procurement",
      status: preferredAction === "Procurement" ? "recommended" : "alternative",
      summary: procurementSummary,
    },
    {
      action: "Do nothing",
      status: preferredAction === "Do nothing" ? "recommended" : "not-recommended",
      summary: doNothingSummary,
    },
  ];

  const stockoutAvoidedDays =
    model.averageDemand > 0 && proposal
      ? proposal.quantity / model.averageDemand
      : model.averageDemand > 0 &&
          recommendation.type === "procurement" &&
          model.stockoutDaysLow > model.supplierLeadTimeHigh
        ? suggestion.quantity / model.averageDemand
        : null;
  const confidencePercent = Math.max(
    55,
    Math.min(
      95,
      Math.round(
        100 -
          model.forecastRangePercent * 0.65 -
          (1 - model.supplierOnTimeRate) * 30 +
          (proposal ? 3 : 0),
      ),
    ),
  );

  return {
    cause,
    demandTrendPercent,
    daysOfCover,
    affectedMedicine: MEDICINES[model.medicine].name,
    affectedFacilities,
    recommendation,
    alternatives,
    stockoutAvoidedDays,
    unitsSavedFromExpiry,
    confidencePercent,
    assumptions: [
      `Demand trend compares the latest 14 simulated days with the prior 14 days (${demandTrendPercent >= 0 ? "+" : ""}${demandTrendPercent.toFixed(0)}%).`,
      `The forecast uses a 90-day simulated demand history and current scenario; its demand range is ±${model.forecastRangePercent}%.`,
      `${model.supplier} is modeled at ${Math.round(model.supplierOnTimeRate * 100)}% on time with a ${model.supplierLeadTimeLow}–${model.supplierLeadTimeHigh}-day delivery window.`,
      "Expired lots are excluded from usable stock; transfer quantities follow FEFO and require human approval.",
      "Confidence is a deterministic rules-engine stability score, not a probability or clinical validation.",
    ],
  };
}

function formatWindow(low: number, high: number): string {
  const lowLabel = Number.isFinite(low) ? `${low.toFixed(1)} days` : "365+ days";
  const highLabel = Number.isFinite(high) ? `${high.toFixed(1)} days` : "365+ days";
  return `${lowLabel}–${highLabel}`;
}
