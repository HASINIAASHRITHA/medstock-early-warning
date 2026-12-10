import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  BrainCircuit,
  CalendarDays,
  Check,
  ChevronRight,
  Boxes,
  Clock3,
  Lightbulb,
  PackageCheck,
  Pill,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { KpiCard, PanelHeading, RiskBadge, RiskDot, ForecastChart } from "../components";
import {
  FACILITIES,
  FACILITY_IDS,
  MEDICINES,
  MEDICINE_IDS,
  formatDate,
  formatDays,
  formatNumber,
  formatStockoutWindow,
  pairKey,
  type Decision,
  type ExpiryInsight,
  type FacilityId,
  type InventoryState,
  type MedicineId,
  type PairKey,
  type PairModel,
  type Section,
  type TransferProposal,
} from "../model";

export function DashboardView(props: {
  models: Record<PairKey, PairModel>;
  inventory: InventoryState;
  expiryInsights: ExpiryInsight[];
  transferPlan: { proposals: TransferProposal[]; blocked: PairModel[] };
  expiringSoonCount: number;
  selectedFacility: FacilityId;
  selectedMedicine: MedicineId;
  selectedModel: PairModel | undefined;
  onSelectFacility: (facility: FacilityId) => void;
  onSelectMedicine: (medicine: MedicineId) => void;
  onSelectPair: (facility: FacilityId, medicine: MedicineId) => void;
  onNavigate: (section: Section) => void;
  onDecision: (proposal: TransferProposal, decision: Decision) => void;
}) {
  const allModels = Object.values(props.models);
  const atRisk = allModels.filter(
    (model) => Number.isFinite(model.stockoutDays) && model.stockoutDays <= 7,
  ).length;
  const proposalByRecipient = new Map(
    props.transferPlan.proposals.map((proposal) => [
      pairKey(proposal.recipient, proposal.medicine),
      proposal,
    ]),
  );
  const topExpiry = props.expiryInsights.slice(0, 2);

  return (
    <>
      <div className="ms-kpi-grid">
        <KpiCard
          icon={Pill}
          label="Medicines tracked"
          value="3"
          detail="Across 3 facilities"
          tone="cyan"
          onClick={() => props.onNavigate("Inventory")}
        />
        <KpiCard
          icon={AlertTriangle}
          label="At risk in 7 days"
          value={String(atRisk)}
          detail={atRisk ? "Needs a decision" : "No immediate risk"}
          tone={atRisk ? "red" : "green"}
          onClick={() => props.onNavigate("Predictions")}
        />
        <KpiCard
          icon={CalendarDays}
          label="Lots expiring · 30 days"
          value={String(props.expiringSoonCount)}
          detail="Review FEFO use or transfer"
          tone="amber"
          onClick={() => props.onNavigate("Inventory")}
        />
        <KpiCard
          icon={ArrowLeftRight}
          label="Suggested transfers"
          value={String(props.transferPlan.proposals.length)}
          detail="Awaiting a human decision"
          tone="violet"
          onClick={() => props.onNavigate("Redistribution")}
        />
      </div>

      <div className="ms-dashboard-grid">
        <section className="ms-panel ms-forecast-panel">
          <PanelHeading
            eyebrow="14-DAY OUTLOOK"
            title="Stockout forecast"
            icon={Activity}
            action={
              <button
                className="ms-text-action"
                type="button"
                onClick={() => props.onNavigate("Predictions")}
              >
                View predictions <ArrowRight size={14} />
              </button>
            }
          />
          <div className="ms-chart-controls">
            <label>
              Facility
              <select
                value={props.selectedFacility}
                aria-label="Forecast facility"
                onChange={(event) =>
                  props.onSelectFacility(event.currentTarget.value as FacilityId)
                }
              >
                {FACILITY_IDS.map((facility) => (
                  <option value={facility} key={facility}>
                    Facility {facility}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Medicine
              <select
                value={props.selectedMedicine}
                aria-label="Forecast medicine"
                onChange={(event) =>
                  props.onSelectMedicine(event.currentTarget.value as MedicineId)
                }
              >
                {MEDICINE_IDS.map((medicine) => (
                  <option value={medicine} key={medicine}>
                    {MEDICINES[medicine].name}
                  </option>
                ))}
              </select>
            </label>
            {props.selectedModel ? <RiskBadge risk={props.selectedModel.risk} /> : null}
          </div>
          {props.selectedModel ? <ForecastChart model={props.selectedModel} /> : null}
          {props.selectedModel ? (
            <div className="ms-chart-summary">
              <div>
                <span className="ms-chart-summary-dot is-stock" />
                <span>Usable stock</span>
                <strong>{formatNumber(props.selectedModel.stock)} units</strong>
              </div>
              <div>
                <span className="ms-chart-summary-dot is-demand" />
                <span>Expected daily use</span>
                <strong>{formatNumber(props.selectedModel.averageDemand, 1)} units/day</strong>
              </div>
              <div>
                <span className="ms-chart-summary-dot is-risk" />
                <span>Estimated stockout</span>
                <strong>{formatDays(props.selectedModel.stockoutDays)}</strong>
              </div>
            </div>
          ) : null}
        </section>

        <section className="ms-panel ms-facility-panel">
          <PanelHeading
            eyebrow="NETWORK VIEW"
            title="Facility inventory"
            icon={Boxes}
            action={
              <button
                className="ms-text-action"
                type="button"
                onClick={() => props.onNavigate("Inventory")}
              >
                Full inventory <ArrowRight size={14} />
              </button>
            }
          />
          <div className="ms-facility-list">
            {FACILITY_IDS.map((facility) => {
              const rows = MEDICINE_IDS.map(
                (medicine) => props.models[pairKey(facility, medicine)],
              ).filter((model): model is PairModel => Boolean(model));
              const facilityTotal = rows.reduce((total, model) => total + model.stock, 0);
              const high = Math.max(1, ...rows.map((model) => model.stock));
              return (
                <div className="ms-facility-card" key={facility}>
                  <div className="ms-facility-card-head">
                    <div className="ms-facility-avatar">{facility}</div>
                    <div className="ms-facility-name">
                      <strong>{FACILITIES[facility].name}</strong>
                      <span>Facility {facility}</span>
                    </div>
                    <div className="ms-facility-total">
                      <strong>{formatNumber(facilityTotal)}</strong>
                      <span>units</span>
                    </div>
                  </div>
                  <div className="ms-facility-med-list">
                    {rows.map((model) => (
                      <button
                        className="ms-facility-med-row"
                        type="button"
                        key={model.key}
                        onClick={() => props.onSelectPair(facility, model.medicine)}
                      >
                        <span className="ms-med-dot">{model.medicine}</span>
                        <span className="ms-med-name">{MEDICINES[model.medicine].name}</span>
                        <span className="ms-mini-bar">
                          <span
                            style={{ width: `${Math.min(100, (model.stock / high) * 100)}%` }}
                          />
                        </span>
                        <strong>{formatNumber(model.stock)}</strong>
                        <RiskDot risk={model.risk} />
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="ms-facility-legend">
            <span>
              <i className="dot-critical" /> Critical
            </span>
            <span>
              <i className="dot-warning" /> Warning
            </span>
            <span>
              <i className="dot-safe" /> Safe
            </span>
          </div>
        </section>
      </div>

      <section className="ms-panel ms-recommendations-panel">
        <PanelHeading
          eyebrow="DECISION INTELLIGENCE"
          title="AI recommendations"
          icon={BrainCircuit}
          action={
            <span className="ms-engine-label">
              <span className="ms-engine-dot" /> Explainable simulation engine
            </span>
          }
        />
        <div className="ms-recommendation-list">
          {allModels
            .filter((model) => Number.isFinite(model.stockoutDays) && model.stockoutDays < 10)
            .sort((left, right) => left.stockoutDays - right.stockoutDays)
            .slice(0, 3)
            .map((model) => {
              const proposal = proposalByRecipient.get(model.key);
              const change =
                model.previousDemand > 0
                  ? (model.recentDemand / model.previousDemand - 1) * 100
                  : 0;
              const likelyExpirySavings = proposal
                ? Math.min(
                    proposal.quantity,
                    props.expiryInsights
                      .filter(
                        (insight) =>
                          insight.facility === proposal.donor &&
                          insight.medicine === proposal.medicine,
                      )
                      .reduce((total, insight) => total + insight.projectedWaste, 0),
                  )
                : 0;
              return (
                <article className="ms-recommendation" key={`risk-${model.key}`}>
                  <div className="ms-recommendation-icon is-risk">
                    <AlertTriangle size={18} aria-hidden="true" />
                  </div>
                  <div className="ms-recommendation-body">
                    <div className="ms-recommendation-title-row">
                      <h3>
                        {MEDICINES[model.medicine].name} · Facility {model.facility}
                      </h3>
                      <RiskBadge risk={model.risk} />
                    </div>
                    <p className="ms-recommendation-copy">
                      {model.stock} units on hand against {formatNumber(model.averageDemand, 1)}{" "}
                      units/day; expected stockout is{" "}
                      {formatStockoutWindow(model.stockoutDaysLow, model.stockoutDaysHigh)}.
                      {change > 1
                        ? ` Recent use is trending ${formatNumber(change, 0)}% higher.`
                        : " The current usage pattern is included in the forecast."}
                    </p>
                    <div className="ms-recommendation-meta">
                      <span>
                        <Sparkles size={13} /> Demand range ±{model.forecastRangePercent}%
                      </span>
                      <span>
                        <Clock3 size={13} /> Updated just now
                      </span>
                    </div>
                    <details className="ms-explanation">
                      <summary>
                        Why this recommendation? <ChevronRight size={14} />
                      </summary>
                      <div className="ms-explanation-content">
                        <p>
                          <strong>Why:</strong> Facility {model.facility} has {model.stock} usable
                          units; the recent 14-day average is {formatNumber(model.recentDemand, 1)}{" "}
                          units/day, compared with {formatNumber(model.previousDemand, 1)} in the
                          prior 14 days.
                        </p>
                        <p>
                          <strong>Who is affected:</strong> {FACILITIES[model.facility].name} is the
                          shortage facility.{" "}
                          {proposal
                            ? `Facility ${proposal.donor} is the proposed donor and remains above its ${formatNumber(proposal.donorSafetyStock)}-unit safety stock.`
                            : "No feasible donor has yet passed the safety-stock and arrival-time checks."}
                        </p>
                        <p>
                          <strong>Best risk-reducing action:</strong>{" "}
                          {proposal
                            ? `Consider moving ${proposal.quantity} units from Facility ${proposal.donor}; the ${formatNumber(proposal.travelDays, 1)}-day route arrives before the projected stockout.`
                            : "Review procurement and nearby stock before relying on redistribution."}
                        </p>
                        <p>
                          <strong>Expected impact:</strong>{" "}
                          {proposal
                            ? `A transfer can avoid the forecast stockout; up to ${formatNumber(likelyExpirySavings)} near-expiry units may also be redirected.`
                            : "A timely supplier order is the fallback; no action is taken automatically."}
                        </p>
                        <p>
                          <strong>Assumptions:</strong> 90 days of simulated use, the current
                          scenario multiplier, stable route times, and usable stock only. Confidence
                          reflects sample stability, not clinical validation.
                        </p>
                      </div>
                    </details>
                  </div>
                  <div className="ms-recommendation-actions">
                    {proposal ? (
                      <>
                        <button
                          className="ms-button ms-button-primary ms-button-small"
                          type="button"
                          onClick={() => props.onDecision(proposal, "approved")}
                        >
                          <Check size={14} /> Approve
                        </button>
                        <button
                          className="ms-button ms-button-quiet ms-button-small"
                          type="button"
                          onClick={() => props.onDecision(proposal, "rejected")}
                        >
                          Reject
                        </button>
                      </>
                    ) : (
                      <button
                        className="ms-button ms-button-secondary ms-button-small"
                        type="button"
                        onClick={() => props.onNavigate("Procurement")}
                      >
                        Review procurement <ArrowRight size={14} />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}

          {topExpiry.slice(0, 1).map((insight) => {
            const donorProposal = props.transferPlan.proposals.find(
              (proposal) =>
                proposal.donor === insight.facility && proposal.medicine === insight.medicine,
            );
            const confidence =
              insight.daysUntilExpiry >= 0 && insight.daysUntilExpiry <= 30 ? 89 : 84;
            return (
              <article className="ms-recommendation" key={`expiry-${insight.key}`}>
                <div className="ms-recommendation-icon is-expiry">
                  <CalendarDays size={18} aria-hidden="true" />
                </div>
                <div className="ms-recommendation-body">
                  <div className="ms-recommendation-title-row">
                    <h3>
                      {MEDICINES[insight.medicine].name} · Facility {insight.facility} expiry risk
                    </h3>
                    <span className="ms-badge risk-warning">
                      {insight.daysUntilExpiry < 0 ? "Expired" : `${insight.daysUntilExpiry} days`}
                    </span>
                  </div>
                  <p className="ms-recommendation-copy">
                    Lot {insight.batch.lotCode} has {insight.batch.quantity} units; estimated FEFO
                    consumption before expiry is {formatNumber(insight.projectedConsumed)}. About{" "}
                    {formatNumber(insight.projectedWaste)} units may go unused.
                  </p>
                  <div className="ms-recommendation-meta">
                    <span>
                      <Sparkles size={13} /> {confidence}% confidence
                    </span>
                    <span>
                      <PackageCheck size={13} /> FEFO lot analysis
                    </span>
                  </div>
                  <details className="ms-explanation">
                    <summary>
                      Why this recommendation? <ChevronRight size={14} />
                    </summary>
                    <div className="ms-explanation-content">
                      <p>
                        <strong>Why:</strong> Lot {insight.batch.lotCode} expires{" "}
                        {formatDate(insight.batch.expiresOn)}. Forecast consumption at Facility{" "}
                        {insight.facility} is compared with the batch quantity after
                        earlier-expiring lots are allocated first.
                      </p>
                      <p>
                        <strong>Who is affected:</strong> {FACILITIES[insight.facility].name}, with{" "}
                        {formatNumber(insight.projectedWaste)} units currently at projected risk.
                      </p>
                      <p>
                        <strong>Best action:</strong>{" "}
                        {donorProposal
                          ? `Transfer ${donorProposal.quantity} units using FEFO to Facility ${donorProposal.recipient}, subject to approval.`
                          : "Dispense this lot first; if local demand is insufficient, review a return or discount with the supplier."}
                      </p>
                      <p>
                        <strong>Expected impact:</strong>{" "}
                        {donorProposal
                          ? `Up to ${formatNumber(Math.min(donorProposal.quantity, insight.projectedWaste))} units can be redirected before expiry if approved.`
                          : `Using the lot first may protect up to ${formatNumber(insight.projectedWaste)} units from waste.`}
                      </p>
                      <p>
                        <strong>Assumptions:</strong> Demand continues at the simulated forecast
                        rate, batches are dispensed FEFO, and no unrecorded stock movement occurs.
                      </p>
                    </div>
                  </details>
                </div>
                <div className="ms-recommendation-actions">
                  <button
                    className="ms-button ms-button-secondary ms-button-small"
                    type="button"
                    onClick={() => props.onNavigate("Inventory")}
                  >
                    Review lot <ArrowRight size={14} />
                  </button>
                </div>
              </article>
            );
          })}
          {riskModelsCount(allModels) === 0 && topExpiry.length === 0 ? (
            <div className="ms-empty-state">
              <div className="ms-empty-icon">
                <ShieldCheck size={20} />
              </div>
              <strong>No urgent recommendations</strong>
              <span>
                Current simulated stock and expiry forecasts are within review thresholds.
              </span>
            </div>
          ) : null}
        </div>
        <div className="ms-ai-disclaimer">
          <Lightbulb size={14} />
          <span>
            Explainable heuristic, not a medical model. Confidence is a simulated stability score;
            validate against local policy before acting.
          </span>
        </div>
      </section>
    </>
  );
}

function riskModelsCount(models: PairModel[]): number {
  return models.filter((model) => Number.isFinite(model.stockoutDays) && model.stockoutDays < 10)
    .length;
}
