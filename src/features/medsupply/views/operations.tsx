import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Boxes,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  FileText,
  FlaskConical,
  Gauge,
  Lightbulb,
  Pill,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Truck,
  X,
} from "lucide-react";

import {
  EmptyState,
  FormulaPanel,
  MetricTile,
  PanelHeading,
  RiskBadge,
  ForecastChart,
  Assumption,
  SlidersIcon,
} from "../components";
import {
  FACILITIES,
  FACILITY_IDS,
  MEDICINES,
  MEDICINE_IDS,
  SAFETY_BUFFER_DAYS,
  TRANSFER_TARGET_DAYS,
  dateOffset,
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
  type TransferDecisionRecord,
  type TransferProposal,
} from "../model";

export function InventoryView(props: {
  models: Record<PairKey, PairModel>;
  inventory: InventoryState;
  expiryInsights: ExpiryInsight[];
  today: Date;
  onSelectPair: (facility: FacilityId, medicine: MedicineId) => void;
}) {
  const totalUnits = Object.values(props.models).reduce((total, model) => total + model.stock, 0);
  return (
    <>
      <div className="ms-section-intro-grid">
        <MetricTile
          icon={Boxes}
          label="Usable units across network"
          value={formatNumber(totalUnits)}
          helper="Expired lots excluded"
        />
        <MetricTile
          icon={Pill}
          label="Facility–medicine pairs"
          value="9"
          helper="3 medicines × 3 facilities"
        />
        <MetricTile
          icon={CalendarDays}
          label="Expiry alerts"
          value={String(props.expiryInsights.length)}
          helper="FEFO projection by batch"
        />
      </div>
      <section className="ms-panel ms-table-panel">
        <PanelHeading
          eyebrow="CURRENT POSITION"
          title="Inventory by facility"
          icon={Boxes}
          action={<span className="ms-table-caption">Select a row to open its forecast</span>}
        />
        <div className="ms-table-scroll">
          <table className="ms-table">
            <caption className="ms-sr-only">Inventory by facility and medicine</caption>
            <thead>
              <tr>
                <th scope="col">Medicine</th>
                <th scope="col">Facility</th>
                <th scope="col">Usable stock</th>
                <th scope="col">Avg. daily use</th>
                <th scope="col">Days of cover</th>
                <th scope="col">Next expiry</th>
                <th scope="col">Risk</th>
                <th>
                  <span className="ms-sr-only">Open prediction</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {Object.values(props.models).map((model) => {
                const batches = props.inventory[model.key] ?? [];
                const nextBatch = batches
                  .filter((batch) => batch.quantity > 0)
                  .sort((a, b) => a.expiresOn.localeCompare(b.expiresOn))[0];
                return (
                  <tr key={model.key}>
                    <td>
                      <div className="ms-table-med">
                        <span className="ms-med-dot">{model.medicine}</span>
                        <div>
                          <strong>{MEDICINES[model.medicine].name}</strong>
                          <small>{MEDICINES[model.medicine].category}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="ms-table-facility">
                        <span className="ms-facility-avatar small">{model.facility}</span>
                        <span>{FACILITIES[model.facility].name}</span>
                      </div>
                    </td>
                    <td>
                      <strong className="ms-table-number">{formatNumber(model.stock)}</strong>
                      <span className="ms-table-sub">units</span>
                    </td>
                    <td>
                      {formatNumber(model.averageDemand, 1)}{" "}
                      <span className="ms-table-sub">/ day</span>
                    </td>
                    <td>{formatDays(model.stockoutDays)}</td>
                    <td>
                      {nextBatch ? (
                        <>
                          <strong>{formatDate(nextBatch.expiresOn)}</strong>
                          <span className="ms-table-sub">
                            {batches.filter((batch) => batch.quantity > 0).length} lot(s)
                          </span>
                        </>
                      ) : (
                        "No active lot"
                      )}
                    </td>
                    <td>
                      <RiskBadge risk={model.risk} />
                    </td>
                    <td>
                      <button
                        className="ms-row-action"
                        type="button"
                        aria-label={`Open ${MEDICINES[model.medicine].name} at Facility ${model.facility} forecast`}
                        onClick={() => props.onSelectPair(model.facility, model.medicine)}
                      >
                        <ArrowRight size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <section className="ms-panel ms-expiry-panel">
        <PanelHeading
          eyebrow="BATCH INTELLIGENCE"
          title="Expiry and FEFO review"
          icon={CalendarDays}
          action={<span className="ms-table-caption">Use earliest-expiring lots first</span>}
        />
        {props.expiryInsights.length ? (
          <div className="ms-expiry-grid">
            {props.expiryInsights.slice(0, 6).map((insight) => (
              <article className="ms-expiry-card" key={insight.key}>
                <div className="ms-expiry-card-top">
                  <span className="ms-med-dot">{insight.medicine}</span>
                  <span
                    className={`ms-badge ${insight.daysUntilExpiry <= 30 ? "risk-warning" : "risk-safe"}`}
                  >
                    {insight.daysUntilExpiry < 0 ? "Expired" : `${insight.daysUntilExpiry} days`}
                  </span>
                </div>
                <h3>
                  {MEDICINES[insight.medicine].name} <span>· Facility {insight.facility}</span>
                </h3>
                <p>
                  Lot {insight.batch.lotCode} · {formatNumber(insight.batch.quantity)} units
                </p>
                <div className="ms-expiry-projection">
                  <div>
                    <span>Expected consumed</span>
                    <strong>{formatNumber(insight.projectedConsumed)} units</strong>
                  </div>
                  <div>
                    <span>Projected wastage</span>
                    <strong className={insight.projectedWaste > 0 ? "ms-text-warning" : ""}>
                      {formatNumber(insight.projectedWaste)} units
                    </strong>
                  </div>
                </div>
                <div className="ms-expiry-action">
                  <Lightbulb size={14} />
                  <span>
                    {insight.projectedWaste > 0
                      ? "Action: transfer to a demand site or dispense first."
                      : "Action: keep this lot at the front of the dispensing queue."}
                  </span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No expiry risk detected"
            body="All simulated lots are forecast to be consumed before expiry."
          />
        )}
      </section>
      <p className="ms-muted-note">
        <CalendarDays size={14} /> Expired quantities are excluded from usable stock. Expiry demand
        is allocated in first-expiry-first-out (FEFO) order.
      </p>
    </>
  );
}

export function PredictionsView(props: {
  models: Record<PairKey, PairModel>;
  inventory: InventoryState;
  selectedFacility: FacilityId;
  selectedMedicine: MedicineId;
  selectedModel: PairModel | undefined;
  onSelectFacility: (facility: FacilityId) => void;
  onSelectMedicine: (medicine: MedicineId) => void;
}) {
  return (
    <>
      <section className="ms-panel ms-prediction-detail">
        <PanelHeading
          eyebrow="SELECT A FORECAST"
          title="14-day stock projection"
          icon={Activity}
          action={props.selectedModel ? <RiskBadge risk={props.selectedModel.risk} /> : undefined}
        />
        <div className="ms-chart-controls ms-prediction-controls">
          <label>
            Facility
            <select
              value={props.selectedFacility}
              aria-label="Prediction facility"
              onChange={(event) => props.onSelectFacility(event.currentTarget.value as FacilityId)}
            >
              {FACILITY_IDS.map((facility) => (
                <option value={facility} key={facility}>
                  Facility {facility} · {FACILITIES[facility].name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Medicine
            <select
              value={props.selectedMedicine}
              aria-label="Prediction medicine"
              onChange={(event) => props.onSelectMedicine(event.currentTarget.value as MedicineId)}
            >
              {MEDICINE_IDS.map((medicine) => (
                <option value={medicine} key={medicine}>
                  {MEDICINES[medicine].name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {props.selectedModel ? <ForecastChart model={props.selectedModel} /> : null}
        {props.selectedModel ? (
          <div className="ms-prediction-stats">
            <MetricTile
              icon={Boxes}
              label="Usable stock"
              value={`${formatNumber(props.selectedModel.stock)} units`}
              helper="Unexpired lots only"
            />
            <MetricTile
              icon={Activity}
              label="Daily demand range"
              value={`${formatNumber(props.selectedModel.forecastLowDaily[0] ?? 0, 1)}–${formatNumber(props.selectedModel.forecastHighDaily[0] ?? 0, 1)}`}
              helper={`Expected ${formatNumber(props.selectedModel.averageDemand, 1)} units/day · ±${props.selectedModel.forecastRangePercent}%`}
            />
            <MetricTile
              icon={Clock3}
              label="Stockout window"
              value={formatStockoutWindow(
                props.selectedModel.stockoutDaysLow,
                props.selectedModel.stockoutDaysHigh,
              )}
              helper={`Expected ${formatDays(props.selectedModel.stockoutDays)}`}
            />
            <MetricTile
              icon={Truck}
              label="Supplier on time"
              value={`${formatNumber(props.selectedModel.supplierOnTimeRate * 100)}%`}
              helper={props.selectedModel.supplier}
            />
            <MetricTile
              icon={CalendarDays}
              label="Delivery window"
              value={`${props.selectedModel.supplierLeadTimeLow}–${props.selectedModel.supplierLeadTimeHigh} days`}
              helper={`Nominal ${props.selectedModel.leadTime} days`}
            />
            <MetricTile
              icon={Sparkles}
              label="Next 14-day seasonality"
              value={`${props.selectedModel.seasonalOutlookPercent > 0 ? "+" : ""}${props.selectedModel.seasonalOutlookPercent}%`}
              helper="Vs. baseline pattern"
            />
            <MetricTile
              icon={Gauge}
              label="Risk-adjusted reorder"
              value={`${formatNumber(props.selectedModel.reorderPoint)} units`}
              helper={`${SAFETY_BUFFER_DAYS}-day safety buffer included`}
            />
          </div>
        ) : null}
      </section>
      <section className="ms-panel ms-table-panel">
        <PanelHeading
          eyebrow="NETWORK RISK"
          title="All stockout predictions"
          icon={AlertTriangle}
          action={
            <span className="ms-risk-key">
              <i className="dot-critical" /> &lt;5 days <i className="dot-warning" /> &lt;10 days{" "}
              <i className="dot-safe" /> Safe
            </span>
          }
        />
        <div className="ms-table-scroll">
          <table className="ms-table">
            <caption className="ms-sr-only">
              Stockout predictions for all facility and medicine pairs
            </caption>
            <thead>
              <tr>
                <th scope="col">Medicine</th>
                <th scope="col">Facility</th>
                <th scope="col">Usable stock</th>
                <th scope="col">Demand range</th>
                <th scope="col">Supplier delivery</th>
                <th scope="col">Stockout window</th>
                <th scope="col">Risk</th>
              </tr>
            </thead>
            <tbody>
              {Object.values(props.models).map((model) => (
                <tr
                  key={model.key}
                  className={props.selectedModel?.key === model.key ? "is-selected" : ""}
                >
                  <td>
                    <div className="ms-table-med">
                      <span className="ms-med-dot">{model.medicine}</span>
                      <strong>{MEDICINES[model.medicine].name}</strong>
                    </div>
                  </td>
                  <td>
                    Facility {model.facility} · {FACILITIES[model.facility].name}
                  </td>
                  <td>{formatNumber(model.stock)} units</td>
                  <td>
                    {formatNumber(model.forecastLowDaily[0] ?? 0, 1)}–
                    {formatNumber(model.forecastHighDaily[0] ?? 0, 1)} / day
                  </td>
                  <td>
                    {model.supplierLeadTimeLow}–{model.supplierLeadTimeHigh} days ·{" "}
                    {formatNumber(model.supplierOnTimeRate * 100)}%
                  </td>
                  <td>
                    <strong>
                      {formatStockoutWindow(model.stockoutDaysLow, model.stockoutDaysHigh)}
                    </strong>
                  </td>
                  <td>
                    <RiskBadge risk={model.risk} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <FormulaPanel />
      <p className="ms-muted-note">
        <FlaskConical size={14} /> The 14-day chart is a view into a 365-day stockout calculation.
        No external data or clinical assumptions are used.
      </p>
    </>
  );
}

export function RedistributionView(props: {
  proposals: TransferProposal[];
  blocked: PairModel[];
  decisionHistory: TransferDecisionRecord[];
  expiryInsights: ExpiryInsight[];
  models: Record<PairKey, PairModel>;
  inventory: InventoryState;
  highlightedProposalId: string | null;
  onDecision: (proposal: TransferProposal, decision: Decision) => void;
}) {
  return (
    <>
      <div className="ms-approval-banner">
        <div className="ms-approval-banner-icon">
          <ShieldCheck size={19} />
        </div>
        <div>
          <strong>Nothing moves automatically</strong>
          <span>
            Each proposal needs an authorised person's approval. Approval updates simulated stock
            only; it does not dispatch real medicine.
          </span>
        </div>
      </div>
      <section className="ms-panel ms-transfer-panel">
        <PanelHeading
          eyebrow="PENDING HUMAN DECISION"
          title="Transfer proposals"
          icon={ArrowLeftRight}
          action={<span className="ms-count-pill">{props.proposals.length} pending</span>}
        />
        {props.proposals.length ? (
          <div className="ms-transfer-list">
            {props.proposals.map((proposal) => {
              const recipient = props.models[pairKey(proposal.recipient, proposal.medicine)];
              const expirySaving = props.expiryInsights
                .filter(
                  (insight) =>
                    insight.facility === proposal.donor && insight.medicine === proposal.medicine,
                )
                .reduce((total, insight) => total + insight.projectedWaste, 0);
              const selectedLots = proposal.allocations.map((allocation) => {
                const batch = (
                  props.inventory[pairKey(proposal.donor, proposal.medicine)] ?? []
                ).find((item) => item.id === allocation.batchId);
                return batch?.lotCode ?? allocation.batchId;
              });
              const lotsText = proposal.allocations
                .map((allocation) => allocation.quantity)
                .join(" + ");
              return (
                <article
                  className={`ms-transfer-card ${props.highlightedProposalId === proposal.id ? "is-linked-from-expiry" : ""}`}
                  id={`transfer-${proposal.id}`}
                  key={proposal.id}
                >
                  <div className="ms-transfer-card-head">
                    <div className="ms-transfer-icon">
                      <Truck size={19} />
                    </div>
                    <div className="ms-transfer-title">
                      <span className="ms-panel-eyebrow">PROPOSED REDISTRIBUTION</span>
                      <h3>
                        Transfer {proposal.quantity} units of {MEDICINES[proposal.medicine].name}
                      </h3>
                      <span>
                        Facility {proposal.donor} <ArrowRight size={13} /> Facility{" "}
                        {proposal.recipient}
                      </span>
                    </div>
                    <RiskBadge risk={recipient?.risk ?? "Warning"} />
                  </div>
                  <div className="ms-transfer-route">
                    <div className="ms-route-facility">
                      <span className="ms-facility-avatar">{proposal.donor}</span>
                      <div>
                        <strong>{FACILITIES[proposal.donor].name}</strong>
                        <span>
                          Donor · {formatNumber(proposal.donorAfterTransfer)} units remain
                        </span>
                      </div>
                    </div>
                    <div className="ms-route-line">
                      <span>{formatNumber(proposal.travelDays, 1)} days</span>
                      <i />
                    </div>
                    <div className="ms-route-facility">
                      <span className="ms-facility-avatar is-destination">
                        {proposal.recipient}
                      </span>
                      <div>
                        <strong>{FACILITIES[proposal.recipient].name}</strong>
                        <span>
                          Recipient · stockout in {formatDays(proposal.daysUntilStockout)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="ms-transfer-facts">
                    <div>
                      <span>Transport estimate</span>
                      <strong>
                        ${formatNumber(proposal.cost)} <small>simulated</small>
                      </strong>
                    </div>
                    <div>
                      <span>Donor cover after</span>
                      <strong>
                        {formatNumber(proposal.donorDaysOfCover, 1)} days{" "}
                        <small>({formatNumber(proposal.donorSafetyStock)} units protected)</small>
                      </strong>
                    </div>
                    <div>
                      <span>Arrival cushion</span>
                      <strong>
                        {formatNumber(proposal.arrivalBufferDays, 1)} days{" "}
                        <small>before high-demand stockout</small>
                      </strong>
                    </div>
                    <div>
                      <span>Near-expiry stock moved</span>
                      <strong>
                        {formatNumber(proposal.nearExpiryUnits)} units <small>within 30 days</small>
                      </strong>
                    </div>
                  </div>
                  <details className="ms-explanation ms-transfer-explanation">
                    <summary>
                      Why this transfer is feasible <ChevronRight size={14} />
                    </summary>
                    <div className="ms-explanation-content">
                      <p>
                        <strong>Shortage:</strong> Facility {proposal.recipient} has{" "}
                        {recipient?.stock ?? 0} usable units and forecast demand of{" "}
                        {formatNumber(recipient?.averageDemand ?? 0, 1)} units/day.
                      </p>
                      <p>
                        <strong>Donor protection:</strong> Facility {proposal.donor} stays at{" "}
                        {formatNumber(proposal.donorAfterTransfer)} units, above its{" "}
                        {formatNumber(proposal.donorSafetyStock)}-unit, seven-day safety stock.
                      </p>
                      <p>
                        <strong>Arrival:</strong> The {formatNumber(proposal.travelDays, 1)}-day
                        route arrives {formatNumber(proposal.arrivalBufferDays, 1)} days before the
                        high-demand stockout estimate. Route and cost are simulated.
                      </p>
                      <p>
                        <strong>Trade-off:</strong> Candidates are ranked by arrival cushion, donor
                        cover remaining, route cost, and near-expiry units saved. This option stays
                        above donor safety stock while balancing those factors.
                      </p>
                      <p>
                        <strong>Expiry and assumptions:</strong> Stock is allocated FEFO. Selected
                        lots: {selectedLots.join(", ") || "FEFO lot allocation"}. Demand, route
                        time, and inventory are simulated; verify actual cold-chain and handling
                        requirements before any real transfer.
                      </p>
                    </div>
                  </details>
                  <div className="ms-transfer-actions">
                    <span>
                      <ShieldCheck size={14} /> Requires authorised review
                    </span>
                    <div>
                      <button
                        className="ms-button ms-button-quiet"
                        type="button"
                        onClick={() => props.onDecision(proposal, "rejected")}
                      >
                        Reject
                      </button>
                      <button
                        className="ms-button ms-button-primary"
                        type="button"
                        onClick={() => props.onDecision(proposal, "approved")}
                      >
                        <Check size={15} /> Approve transfer
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="No transfer proposals are pending"
            body="A proposal appears only when a route can arrive before stockout and the donor remains above its own safety stock."
          />
        )}
      </section>
      {props.blocked.length ? (
        <section className="ms-panel ms-blocked-panel">
          <PanelHeading
            eyebrow="NO SAFE MATCH FOUND"
            title="Shortages needing another action"
            icon={AlertTriangle}
          />
          <div className="ms-blocked-list">
            {props.blocked.map((model) => (
              <div className="ms-blocked-row" key={model.key}>
                <span className="ms-recommendation-icon is-risk">
                  <AlertTriangle size={16} />
                </span>
                <div>
                  <strong>
                    {MEDICINES[model.medicine].name} · Facility {model.facility}
                  </strong>
                  <span>
                    Projected stockout {formatDays(model.stockoutDays)}. No donor has enough surplus
                    to arrive in time without crossing its safety-stock floor.
                  </span>
                </div>
                <RiskBadge risk={model.risk} />
              </div>
            ))}
          </div>
        </section>
      ) : null}
      {props.decisionHistory.length ? (
        <section className="ms-panel ms-history-panel">
          <PanelHeading eyebrow="DECISION LOG" title="Recent decisions" icon={ClipboardIcon} />
          <div className="ms-decision-list">
            {props.decisionHistory.slice(0, 6).map((record, index) => (
              <div
                className="ms-decision-row"
                key={`${record.proposal.id}-${record.decidedAt}-${index}`}
              >
                <div
                  className={`ms-decision-status ${record.decision === "approved" ? "is-approved" : "is-rejected"}`}
                >
                  {record.decision === "approved" ? <Check size={14} /> : <X size={14} />}
                </div>
                <div>
                  <strong>
                    {record.decision === "approved" ? "Approved" : "Rejected"}:{" "}
                    {record.proposal.quantity} units of {MEDICINES[record.proposal.medicine].name}
                  </strong>
                  <span>
                    Facility {record.proposal.donor} → Facility {record.proposal.recipient} ·{" "}
                    {record.decidedAt}
                    {record.decision === "approved"
                      ? " · simulated inventory updated"
                      : " · inventory unchanged"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}

const ClipboardIcon = FileText;

export function ProcurementView(props: {
  models: Record<PairKey, PairModel>;
  plannedOrders: Record<PairKey, number>;
  transferPlan: { proposals: TransferProposal[]; blocked: PairModel[] };
  onToggleOrder: (key: PairKey, quantity: number) => void;
}) {
  const incomingUnitsByPair = new Map<PairKey, number>();
  for (const proposal of props.transferPlan.proposals) {
    const recipientKey = pairKey(proposal.recipient, proposal.medicine);
    incomingUnitsByPair.set(
      recipientKey,
      (incomingUnitsByPair.get(recipientKey) ?? 0) + proposal.quantity,
    );
  }
  const rows = Object.values(props.models)
    .map((model) => {
      const expectedDemandDuringLead = model.forecastDaily
        .slice(0, model.supplierLeadTimeHigh)
        .reduce((total, demand) => total + demand, 0);
      const incomingUnits = incomingUnitsByPair.get(model.key) ?? 0;
      const projectedAtArrival = Math.max(
        0,
        model.stock - expectedDemandDuringLead + incomingUnits,
      );
      const quantity = Math.max(
        0,
        Math.ceil(model.reorderPoint + model.averageDemand * 14 - projectedAtArrival),
      );
      return { model, expectedDemandDuringLead, projectedAtArrival, incomingUnits, quantity };
    })
    .sort((left, right) => right.quantity - left.quantity);
  const plannedUnits = Object.values(props.plannedOrders).reduce(
    (total, quantity) => total + quantity,
    0,
  );

  return (
    <>
      <div className="ms-procurement-callout">
        <div className="ms-procurement-callout-icon">
          <ShoppingCart size={19} />
        </div>
        <div>
          <strong>Procurement plan only</strong>
          <span>
            Adding a recommendation saves it to this simulated plan. It does not contact a supplier
            or place an order.
          </span>
        </div>
        <div className="ms-plan-total">
          <strong>{formatNumber(plannedUnits)}</strong>
          <span>planned units</span>
        </div>
      </div>
      <section className="ms-panel ms-table-panel">
        <PanelHeading
          eyebrow="SUPPLIER REORDER REVIEW"
          title="Recommended procurement"
          icon={ShoppingCart}
          action={
            <span className="ms-count-pill">
              {pendingOrderLabel(Object.keys(props.plannedOrders).length)}
            </span>
          }
        />
        <div className="ms-table-scroll">
          <table className="ms-table ms-procurement-table">
            <caption className="ms-sr-only">
              Recommended procurement quantities and plan status
            </caption>
            <thead>
              <tr>
                <th scope="col">Medicine &amp; facility</th>
                <th scope="col">On hand</th>
                <th scope="col">Forecast before delivery</th>
                <th scope="col">Supplier reliability</th>
                <th scope="col">Risk-adjusted reorder</th>
                <th scope="col">Suggested quantity</th>
                <th scope="col">Plan</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(
                ({
                  model,
                  expectedDemandDuringLead,
                  projectedAtArrival,
                  incomingUnits,
                  quantity,
                }) => {
                  const planned = props.plannedOrders[model.key] !== undefined;
                  return (
                    <tr key={model.key}>
                      <td>
                        <div className="ms-table-med">
                          <span className="ms-med-dot">{model.medicine}</span>
                          <div>
                            <strong>{MEDICINES[model.medicine].name}</strong>
                            <small>
                              Facility {model.facility} · {MEDICINES[model.medicine].supplier}
                            </small>
                          </div>
                        </div>
                      </td>
                      <td>{formatNumber(model.stock)} units</td>
                      <td>
                        <span className="ms-table-number">{formatNumber(projectedAtArrival)}</span>
                        <span className="ms-table-sub">
                          {" "}
                          after ~{formatNumber(expectedDemandDuringLead)} used
                          {incomingUnits > 0
                            ? ` · includes ${formatNumber(incomingUnits)} incoming units`
                            : " · no proposed incoming transfer"}
                        </span>
                      </td>
                      <td>
                        {formatNumber(model.supplierOnTimeRate * 100)}% on time
                        <span className="ms-table-sub">
                          {" "}
                          · {model.supplierLeadTimeLow}–{model.supplierLeadTimeHigh} days
                        </span>
                      </td>
                      <td>{formatNumber(model.reorderPoint)} units</td>
                      <td>
                        <strong className={quantity > 0 ? "ms-order-quantity" : ""}>
                          {quantity > 0 ? `${formatNumber(quantity)} units` : "Not needed"}
                        </strong>
                      </td>
                      <td>
                        <button
                          className={`ms-button ${planned ? "ms-button-added" : "ms-button-secondary"} ms-button-small`}
                          type="button"
                          disabled={!planned && quantity === 0}
                          onClick={() => props.onToggleOrder(model.key, quantity)}
                        >
                          {planned ? (
                            <>
                              <Check size={14} /> Added
                            </>
                          ) : (
                            <>
                              <Plus size={14} /> Add to plan
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                },
              )}
            </tbody>
          </table>
        </div>
      </section>
      <section className="ms-panel ms-procurement-notes">
        <PanelHeading
          eyebrow="HOW QUANTITIES ARE SET"
          title="Transparent procurement logic"
          icon={Lightbulb}
        />
        <div className="ms-procurement-logic-grid">
          <div>
            <span className="ms-logic-number">01</span>
            <div>
              <strong>Reorder point</strong>
              <code>average daily demand × reliability-adjusted lead time + safety stock</code>
              <p>
                Supplier on-time performance and typical delay shape the planning lead time; safety
                stock remains seven days.
              </p>
            </div>
          </div>
          <div>
            <span className="ms-logic-number">02</span>
            <div>
              <strong>Stock at supplier arrival</strong>
              <code>usable stock − expected demand through the late delivery estimate</code>
              <p>
                Pending transfer proposals are not counted. Approved transfers already appear in
                on-hand stock.
              </p>
            </div>
          </div>
          <div>
            <span className="ms-logic-number">03</span>
            <div>
              <strong>Suggested order quantity</strong>
              <code>reorder point + 14 days of demand − stock at arrival</code>
              <p>
                Rounded up to whole units. A positive quantity is a suggestion, never a placed
                order.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function pendingOrderLabel(count: number): string {
  return `${count} in local plan`;
}

export function ReportsView(props: {
  models: Record<PairKey, PairModel>;
  inventory: InventoryState;
  expiryInsights: ExpiryInsight[];
  transferPlan: { proposals: TransferProposal[]; blocked: PairModel[] };
  decisionHistory: TransferDecisionRecord[];
  today: Date;
  demandAdjustment: number;
  leadTimeOverride: number | null;
}) {
  const totalUnits = Object.values(props.models).reduce((total, model) => total + model.stock, 0);
  const highestRisk = Object.values(props.models).filter(
    (model) => model.risk === "Critical",
  ).length;
  const potentialWaste = props.expiryInsights.reduce(
    (total, insight) => total + insight.projectedWaste,
    0,
  );
  const approvedUnits = props.decisionHistory
    .filter((record) => record.decision === "approved")
    .reduce((total, record) => total + record.proposal.quantity, 0);
  const leadLabel =
    props.leadTimeOverride === null
      ? "Supplier-specific baseline"
      : `${props.leadTimeOverride} days (scenario override)`;

  return (
    <>
      <div className="ms-report-banner">
        <div className="ms-report-mark">
          <FileText size={20} />
        </div>
        <div>
          <span className="ms-panel-eyebrow">SIMULATION SNAPSHOT</span>
          <h2>Supply intelligence report</h2>
          <p>
            Generated {formatDate(dateOffset(props.today, 0))} · Recalculates with the What-if
            controls
          </p>
        </div>
        <span className="ms-simulation-pill">
          <span className="ms-live-dot" /> SIMULATED
        </span>
      </div>
      <div className="ms-report-stats">
        <MetricTile
          icon={Boxes}
          label="Usable units"
          value={formatNumber(totalUnits)}
          helper="Across all facilities"
        />
        <MetricTile
          icon={AlertTriangle}
          label="Critical stockouts"
          value={String(highestRisk)}
          helper="Forecast within 5 days"
        />
        <MetricTile
          icon={CalendarDays}
          label="Projected expiry waste"
          value={`${formatNumber(potentialWaste)} units`}
          helper={`${props.expiryInsights.length} lots reviewed`}
        />
        <MetricTile
          icon={ArrowLeftRight}
          label="Approved transfer units"
          value={formatNumber(approvedUnits)}
          helper="Simulated decisions in this session"
        />
      </div>
      <div className="ms-report-grid">
        <section className="ms-panel">
          <PanelHeading
            eyebrow="CURRENT SCENARIO"
            title="Inputs and assumptions"
            icon={SlidersIcon}
          />
          <div className="ms-assumption-list">
            <Assumption
              label="Demand scenario"
              value={`${props.demandAdjustment > 0 ? "+" : ""}${props.demandAdjustment}%`}
              detail="Applied to the simulated daily demand series."
            />
            <Assumption
              label="Supplier lead time"
              value={leadLabel}
              detail="Baseline lead times are generated per facility–medicine pair, between 2 and 7 days."
            />
            <Assumption
              label="Safety stock"
              value={`${SAFETY_BUFFER_DAYS} days`}
              detail="Average scenario-adjusted demand × seven days."
            />
            <Assumption
              label="Redistribution target"
              value={`${TRANSFER_TARGET_DAYS} days of cover`}
              detail="Transfer quantity aims for 21 days of recipient demand, rounded to pack-size multiples."
            />
            <Assumption
              label="Transport model"
              value="Time + cost"
              detail="Feasible donors are ranked by travel time and estimated transport cost."
            />
            <Assumption
              label="Expiry model"
              value="FEFO allocation"
              detail="Earlier-expiring lots receive demand first; expired stock is excluded from usable inventory."
            />
          </div>
        </section>
        <section className="ms-panel">
          <PanelHeading
            eyebrow="RECOMMENDATION GUARDRAILS"
            title="What the engine will not do"
            icon={ShieldCheck}
          />
          <ul className="ms-guardrail-list">
            <li>
              <Check size={15} /> Never dispatch a transfer automatically.
            </li>
            <li>
              <Check size={15} /> Never lower a donor below its safety-stock floor.
            </li>
            <li>
              <Check size={15} /> Never propose a route that arrives after forecast stockout.
            </li>
            <li>
              <Check size={15} /> Never place a real supplier order.
            </li>
            <li>
              <Check size={15} /> Never claim identity or authorisation has been verified.
            </li>
          </ul>
          <div className="ms-report-caveat">
            <AlertTriangle size={16} />
            <p>
              All facilities, inventory, demand, suppliers, expiry dates, route times, and costs are
              simulated. This prototype is not a clinical or operational source of truth.
            </p>
          </div>
        </section>
      </div>
      <FormulaPanel />
    </>
  );
}
