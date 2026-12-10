import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  PackageCheck,
  Tag,
  Truck,
} from "lucide-react";

import { EmptyState, MetricTile, PanelHeading } from "../components";
import {
  FACILITIES,
  MEDICINES,
  formatDate,
  formatNumber,
  type ExpiryInsight,
  type TransferProposal,
} from "../model";

type ExpiryRecommendation = {
  action: "Use first" | "Transfer" | "Return" | "Discount";
  reason: string;
};

export function ExpiryView(props: {
  batches: ExpiryInsight[];
  proposals: TransferProposal[];
  onViewTransfer: (proposalId: string) => void;
}) {
  const proposalByBatch = new Map<string, { proposal: TransferProposal; quantity: number }>();
  for (const proposal of props.proposals) {
    for (const allocation of proposal.allocations) {
      const current = proposalByBatch.get(allocation.batchId);
      if (current) {
        proposalByBatch.set(allocation.batchId, {
          ...current,
          quantity: current.quantity + allocation.quantity,
        });
      } else {
        proposalByBatch.set(allocation.batchId, { proposal, quantity: allocation.quantity });
      }
    }
  }

  const expiringSoonUnits = props.batches
    .filter((insight) => insight.daysUntilExpiry >= 0 && insight.daysUntilExpiry <= 30)
    .reduce((total, insight) => total + insight.batch.quantity, 0);
  const projectedWaste = props.batches.reduce(
    (total, insight) => total + insight.projectedWaste,
    0,
  );
  const transferSavings = props.batches.reduce((total, insight) => {
    const allocation = proposalByBatch.get(insight.batch.id);
    return total + Math.min(insight.projectedWaste, allocation?.quantity ?? 0);
  }, 0);
  const priorityBatch = props.batches.find(
    (insight) => insight.projectedWaste > 0 && insight.daysUntilExpiry >= 0,
  );

  return (
    <>
      <div className="ms-section-intro-grid">
        <MetricTile
          icon={CalendarDays}
          label="Units expiring in 30 days"
          value={formatNumber(expiringSoonUnits)}
          helper="Across active batches"
        />
        <MetricTile
          icon={AlertTriangle}
          label="Total projected waste"
          value={`${formatNumber(projectedWaste)} units`}
          helper="Before each batch expires"
        />
        <MetricTile
          icon={Truck}
          label="Units a transfer would save"
          value={`${formatNumber(transferSavings)} units`}
          helper="If matching proposals are approved"
        />
      </div>

      {priorityBatch ? (
        <section className="ms-expiry-alert" aria-label="Priority expiry risk">
          <div className="ms-expiry-alert-icon">
            <AlertTriangle size={19} aria-hidden="true" />
          </div>
          <div className="ms-expiry-alert-copy">
            <span className="ms-panel-eyebrow">
              PRIORITY REVIEW · {FACILITIES[priorityBatch.facility].name}
            </span>
            <strong>
              {MEDICINES[priorityBatch.medicine].name} expires{" "}
              {formatDate(priorityBatch.batch.expiresOn)}
            </strong>
            <p>
              This batch will not be fully consumed before expiry; about{" "}
              {formatNumber(priorityBatch.projectedWaste)} of{" "}
              {formatNumber(priorityBatch.batch.quantity)} units are projected to remain.
            </p>
          </div>
          {proposalByBatch.get(priorityBatch.batch.id) ? (
            <button
              className="ms-button ms-button-secondary ms-button-small"
              type="button"
              onClick={() => {
                const match = proposalByBatch.get(priorityBatch.batch.id);
                if (match) props.onViewTransfer(match.proposal.id);
              }}
            >
              View transfer <ArrowRight size={14} aria-hidden="true" />
            </button>
          ) : null}
        </section>
      ) : null}

      <section className="ms-panel ms-table-panel ms-expiry-table-panel">
        <PanelHeading
          eyebrow="BATCH-LEVEL REVIEW"
          title="Expiry and FEFO outlook"
          icon={PackageCheck}
          action={<span className="ms-table-caption">{props.batches.length} active batches</span>}
        />
        {props.batches.length ? (
          <div className="ms-table-scroll">
            <table className="ms-table ms-expiry-table">
              <caption className="ms-sr-only">Expiry outlook by batch</caption>
              <thead>
                <tr>
                  <th scope="col">Batch ID</th>
                  <th scope="col">Facility</th>
                  <th scope="col">Medicine</th>
                  <th scope="col">Quantity</th>
                  <th scope="col">Expiry date</th>
                  <th scope="col">Projected consumption before expiry</th>
                  <th scope="col">Projected wastage</th>
                  <th scope="col">Recommended action and reason</th>
                </tr>
              </thead>
              <tbody>
                {props.batches.map((insight) => {
                  const match = proposalByBatch.get(insight.batch.id);
                  const recommendation = getExpiryRecommendation(insight, match);
                  const isAtRisk = insight.projectedWaste > 0 || insight.daysUntilExpiry <= 30;
                  const isPriority = priorityBatch?.key === insight.key;

                  return (
                    <tr
                      key={insight.key}
                      className={`${isAtRisk ? "is-expiry-risk-row" : ""} ${isPriority ? "is-priority-expiry-row" : ""}`}
                    >
                      <td>
                        <strong className="ms-table-number">{insight.batch.id}</strong>
                      </td>
                      <td>
                        <div className="ms-table-facility">
                          <span className="ms-facility-avatar small">{insight.facility}</span>
                          <span>{FACILITIES[insight.facility].name}</span>
                        </div>
                      </td>
                      <td>
                        <div className="ms-table-med">
                          <span className="ms-med-dot">{insight.medicine}</span>
                          <strong>{MEDICINES[insight.medicine].name}</strong>
                        </div>
                      </td>
                      <td>
                        <strong className="ms-table-number">
                          {formatNumber(insight.batch.quantity)}
                        </strong>
                        <span className="ms-table-sub">units</span>
                      </td>
                      <td>
                        <strong>{formatDate(insight.batch.expiresOn)}</strong>
                      </td>
                      <td>
                        {formatNumber(insight.projectedConsumed)}{" "}
                        <span className="ms-table-sub">units</span>
                      </td>
                      <td>
                        <strong
                          className={
                            insight.projectedWaste > 0 ? "ms-text-warning" : "ms-table-number"
                          }
                        >
                          {formatNumber(insight.projectedWaste)}
                        </strong>
                        <span className="ms-table-sub">units</span>
                      </td>
                      <td>
                        <div className="ms-expiry-recommendation">
                          <span
                            className={`ms-expiry-action-badge ${recommendation.action === "Transfer" ? "is-transfer" : recommendation.action === "Use first" ? "is-use-first" : "is-review"}`}
                          >
                            {recommendation.action === "Transfer" ? (
                              <Truck size={12} aria-hidden="true" />
                            ) : recommendation.action === "Discount" ? (
                              <Tag size={12} aria-hidden="true" />
                            ) : recommendation.action === "Use first" ? (
                              <PackageCheck size={12} aria-hidden="true" />
                            ) : (
                              <ArrowUpRight size={12} aria-hidden="true" />
                            )}
                            {recommendation.action}
                          </span>
                          <span className="ms-expiry-reason">{recommendation.reason}</span>
                          {match ? (
                            <button
                              className="ms-expiry-transfer-link"
                              type="button"
                              aria-label={`View matching transfer for ${insight.batch.id}`}
                              onClick={() => props.onViewTransfer(match.proposal.id)}
                            >
                              View matching transfer <ArrowRight size={13} aria-hidden="true" />
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No active batches" body="There are no current batches to review." />
        )}
      </section>
    </>
  );
}

function getExpiryRecommendation(
  insight: ExpiryInsight,
  match: { proposal: TransferProposal; quantity: number } | undefined,
): ExpiryRecommendation {
  if (insight.projectedWaste <= 0) {
    return {
      action: "Use first",
      reason: "Projected demand covers this batch before expiry; keep it in FEFO order.",
    };
  }

  if (match) {
    const savedUnits = Math.min(insight.projectedWaste, match.quantity);
    return {
      action: "Transfer",
      reason: `${formatNumber(savedUnits)} at-risk units are included in a proposal to Facility ${match.proposal.recipient}; approval is required.`,
    };
  }

  if (insight.daysUntilExpiry <= 30) {
    return {
      action: "Discount",
      reason: `${formatNumber(insight.projectedWaste)} units may remain; review an approved discount to accelerate local use.`,
    };
  }

  return {
    action: "Return",
    reason: `${formatNumber(insight.projectedWaste)} units may remain with time to review supplier return terms.`,
  };
}
