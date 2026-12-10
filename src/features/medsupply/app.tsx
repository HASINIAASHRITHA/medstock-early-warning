import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronRight,
  CircleHelp,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

import { DashboardView } from "./views/dashboard";
import { ExpiryView } from "./views/expiry";
import {
  InventoryView,
  PredictionsView,
  ProcurementView,
  ReportsView,
  RedistributionView,
} from "./views/operations";
import { APP_STYLES } from "./styles";
import {
  FACILITY_IDS,
  MEDICINES,
  NAV_ICONS,
  SECTIONS,
  buildBatchExpiryProjections,
  buildExpiryInsights,
  buildModels,
  buildTransferPlan,
  daysBetween,
  makeHistory,
  makeInventory,
  pairKey,
  type Decision,
  type FacilityId,
  type InventoryState,
  type MedicineId,
  type PairKey,
  type Section,
  type TransferDecisionRecord,
  type TransferProposal,
} from "./model";

export function MedSupplyApp() {
  const [simulationDate] = useState(() => new Date());
  const [history] = useState(() => makeHistory(simulationDate));
  const [inventory, setInventory] = useState<InventoryState>(() => makeInventory(simulationDate));
  const [activeSection, setActiveSection] = useState<Section>("Dashboard");
  const [selectedProposalId, setSelectedProposalId] = useState<string | null>(null);
  const [demandAdjustment, setDemandAdjustment] = useState(0);
  const [leadTimeOverride, setLeadTimeOverride] = useState<number | null>(null);
  const [selectedFacility, setSelectedFacility] = useState<FacilityId>("A");
  const [selectedMedicine, setSelectedMedicine] = useState<MedicineId>("X");
  const [decisionModal, setDecisionModal] = useState<{
    proposal: TransferProposal;
    decision: Decision;
  } | null>(null);
  const [authorityAcknowledged, setAuthorityAcknowledged] = useState(false);
  const [decisionHistory, setDecisionHistory] = useState<TransferDecisionRecord[]>([]);
  const [decisionById, setDecisionById] = useState<Record<string, Decision>>({});
  const [plannedOrders, setPlannedOrders] = useState<Record<PairKey, number>>(
    {} as Record<PairKey, number>,
  );
  const [announcement, setAnnouncement] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);
  const modalTriggerRef = useRef<HTMLElement | null>(null);

  function rememberModalTrigger() {
    modalTriggerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }

  const models = useMemo(
    () => buildModels(inventory, history, demandAdjustment, leadTimeOverride, simulationDate),
    [inventory, history, demandAdjustment, leadTimeOverride, simulationDate],
  );
  const expiryInsights = useMemo(
    () => buildExpiryInsights(inventory, models, simulationDate),
    [inventory, models, simulationDate],
  );
  const batchExpiryProjections = useMemo(
    () => buildBatchExpiryProjections(inventory, models, simulationDate),
    [inventory, models, simulationDate],
  );
  const rejectedIds = useMemo(
    () =>
      new Set(
        Object.entries(decisionById)
          .filter(([, decision]) => decision === "rejected")
          .map(([id]) => id),
      ),
    [decisionById],
  );
  const transferPlan = useMemo(
    () => buildTransferPlan(models, inventory, simulationDate, rejectedIds),
    [models, inventory, simulationDate, rejectedIds],
  );
  const selectedModel = models[pairKey(selectedFacility, selectedMedicine)];
  const riskModels = Object.values(models)
    .filter((model) => Number.isFinite(model.stockoutDays) && model.stockoutDays < 10)
    .sort((left, right) => left.stockoutDays - right.stockoutDays);
  const expiringSoonCount = Object.values(inventory)
    .flat()
    .filter((batch) => {
      const days = daysBetween(simulationDate, batch.expiresOn);
      return batch.quantity > 0 && days >= 0 && days <= 30;
    }).length;
  const pendingOrderCount = Object.keys(plannedOrders).filter((key) => {
    const medicineKey = key as PairKey;
    return plannedOrders[medicineKey] !== undefined;
  }).length;
  const pageDescriptions: Record<Section, string> = {
    Dashboard: "Make the next supply decision before a shortage reaches care.",
    Expiry: "Review batch-level expiry exposure and reduce avoidable waste.",
    Inventory: "A facility-by-facility view of usable stock, lots, and coverage.",
    Predictions: "Compare demand ranges, supplier delivery reliability, and stockout windows.",
    Redistribution: "Review human-approved transfer proposals and their trade-offs.",
    Procurement: "Build a suggested order plan without placing real orders.",
    Reports: "Review the assumptions and simulated impact behind each recommendation.",
  };

  useEffect(() => {
    if (decisionModal) dialogRef.current?.focus();
  }, [decisionModal]);

  useEffect(() => {
    if (!decisionModal) return;
    const handleModalKeys = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDecisionModal(null);
        modalTriggerRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => !element.hasAttribute("hidden"));
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener("keydown", handleModalKeys);
    return () => window.removeEventListener("keydown", handleModalKeys);
  }, [decisionModal]);

  useEffect(() => {
    if (activeSection !== "Redistribution" || !selectedProposalId) return;
    const target = document.getElementById(`transfer-${selectedProposalId}`);
    if (typeof target?.scrollIntoView === "function") {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [activeSection, selectedProposalId]);

  function openDecision(proposal: TransferProposal, decision: Decision) {
    rememberModalTrigger();
    setAuthorityAcknowledged(false);
    setDecisionModal({ proposal, decision });
  }

  function confirmDecision() {
    if (!decisionModal || !authorityAcknowledged) return;
    const { proposal, decision } = decisionModal;

    if (decision === "approved") {
      setInventory((current) => {
        const donorKey = pairKey(proposal.donor, proposal.medicine);
        const recipientKey = pairKey(proposal.recipient, proposal.medicine);
        const donorBatches = [...(current[donorKey] ?? [])];
        const recipientBatches = [...(current[recipientKey] ?? [])];

        proposal.allocations.forEach((allocation, index) => {
          const donorIndex = donorBatches.findIndex((batch) => batch.id === allocation.batchId);
          const donorBatch = donorBatches[donorIndex];
          if (!donorBatch || donorIndex < 0) return;
          const movedQuantity = Math.min(allocation.quantity, donorBatch.quantity);
          donorBatches[donorIndex] = {
            ...donorBatch,
            quantity: donorBatch.quantity - movedQuantity,
          };
          recipientBatches.push({
            id: `TRANSFER-${proposal.id}-${decisionHistory.length + 1}-${index + 1}`,
            lotCode: `${donorBatch.lotCode} · FEFO TRANSFER`,
            quantity: movedQuantity,
            expiresOn: donorBatch.expiresOn,
            source: `Transferred from Facility ${proposal.donor}`,
          });
        });

        return { ...current, [donorKey]: donorBatches, [recipientKey]: recipientBatches };
      });
    }

    setDecisionById((current) => ({ ...current, [proposal.id]: decision }));
    setDecisionHistory((current) => [
      {
        proposal,
        decision,
        decidedAt: new Date().toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" }),
      },
      ...current,
    ]);
    setAnnouncement(
      decision === "approved"
        ? `${proposal.quantity} units of ${MEDICINES[proposal.medicine].name} moved from Facility ${proposal.donor} to Facility ${proposal.recipient}. Inventory and forecasts updated.`
        : `Transfer proposal from Facility ${proposal.donor} to Facility ${proposal.recipient} rejected. Inventory was not changed.`,
    );
    setDecisionModal(null);
    modalTriggerRef.current?.focus();
  }

  function toggleOrder(key: PairKey, quantity: number) {
    setPlannedOrders((current) => {
      if (current[key] !== undefined) {
        const next = { ...current };
        delete next[key];
        return next;
      }
      return { ...current, [key]: quantity };
    });
    setAnnouncement(
      plannedOrders[key] !== undefined
        ? `Procurement suggestion removed from the local plan.`
        : `${quantity} units added to the simulated procurement plan. No order was placed.`,
    );
  }

  function navigateTo(section: Section, proposalId: string | null = null) {
    setSelectedProposalId(proposalId);
    setActiveSection(section);
    const content = document.getElementById("main-content");
    content?.focus({ preventScroll: true });
  }

  function closeDecisionModal() {
    setDecisionModal(null);
    modalTriggerRef.current?.focus();
  }

  const heading = activeSection === "Dashboard" ? "Supply command center" : activeSection;
  const nav = (
    <nav className="ms-nav" aria-label="Main navigation">
      {SECTIONS.map((section) => {
        const Icon = NAV_ICONS[section];
        return (
          <button
            className={`ms-nav-item ${activeSection === section ? "is-active" : ""}`}
            key={section}
            type="button"
            aria-pressed={activeSection === section}
            onClick={() => navigateTo(section)}
          >
            <Icon size={17} aria-hidden="true" />
            <span>{section}</span>
            {section === "Redistribution" && transferPlan.proposals.length > 0 ? (
              <span className="ms-nav-count">{transferPlan.proposals.length}</span>
            ) : null}
            {section === "Procurement" && pendingOrderCount > 0 ? (
              <span className="ms-nav-count">{pendingOrderCount}</span>
            ) : null}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="ms-app">
      <a className="ms-skip-link" href="#main-content">
        Skip to main content
      </a>
      <style>{APP_STYLES}</style>
      <div className="ms-shell">
        <aside className="ms-sidebar">
          <div className="ms-wordmark">
            <div className="ms-brand-name">MEDSUPPLY</div>
            <div className="ms-brand-caption">SUPPLY INTELLIGENCE</div>
          </div>
          <div className="ms-workspace-label">WORKSPACE</div>
          {nav}
          <div className="ms-sidebar-bottom">
            <div className="ms-sidebar-health">
              <div className="ms-health-icon">
                <ShieldCheck size={17} aria-hidden="true" />
              </div>
              <div>
                <strong>Human in control</strong>
                <span>Transfers need approval</span>
              </div>
            </div>
            <div className="ms-version">SIMULATION · V1.0</div>
          </div>
        </aside>

        <main className="ms-main" id="main-content" tabIndex={-1}>
          <header className="ms-topbar">
            <div>
              <div className="ms-breadcrumb">
                <span>MedSupply</span>
                <ChevronRight size={13} aria-hidden="true" />
                <span>{activeSection}</span>
              </div>
              <h1>{heading}</h1>
              <p>{pageDescriptions[activeSection]}</p>
            </div>
            <div className="ms-topbar-right">
              <span className="ms-simulation-pill">
                <span className="ms-live-dot" /> SIMULATED DATA
              </span>
              <button
                className="ms-icon-button"
                type="button"
                aria-label="About this simulation"
                onClick={() => navigateTo("Reports")}
              >
                <CircleHelp size={18} aria-hidden="true" />
              </button>
              <div className="ms-profile" aria-label="Demo workspace">
                <span>MS</span>
                <div>
                  <strong>Demo workspace</strong>
                  <small>Supply team</small>
                </div>
              </div>
            </div>
          </header>

          <section className="ms-scenario" aria-label="What-if controls">
            <div className="ms-scenario-intro">
              <div className="ms-scenario-icon">
                <Sparkles size={16} aria-hidden="true" />
              </div>
              <div>
                <strong>What-if scenario</strong>
                <span>Stress-test the plan</span>
              </div>
            </div>
            <div className="ms-scenario-control ms-demand-control">
              <label htmlFor="demand-adjustment">Daily demand</label>
              <input
                id="demand-adjustment"
                type="range"
                min={-30}
                max={50}
                step={5}
                value={demandAdjustment}
                onChange={(event) => setDemandAdjustment(Number(event.currentTarget.value))}
                aria-describedby="demand-adjustment-value"
              />
              <output id="demand-adjustment-value" htmlFor="demand-adjustment" aria-live="polite">
                {demandAdjustment > 0 ? "+" : ""}
                {demandAdjustment}%
              </output>
            </div>
            <div className="ms-scenario-control ms-lead-control">
              <label htmlFor="lead-time-scenario">Supplier lead time</label>
              <select
                id="lead-time-scenario"
                value={leadTimeOverride ?? ""}
                onChange={(event) =>
                  setLeadTimeOverride(
                    event.currentTarget.value === "" ? null : Number(event.currentTarget.value),
                  )
                }
              >
                <option value="">Supplier baseline</option>
                {Array.from({ length: 11 }, (_, index) => index + 2).map((days) => (
                  <option value={days} key={days}>
                    {days} days
                  </option>
                ))}
              </select>
            </div>
            <button
              className="ms-reset-button"
              type="button"
              onClick={() => {
                setDemandAdjustment(0);
                setLeadTimeOverride(null);
                setAnnouncement(
                  "What-if controls reset to supplier baseline and 0% demand adjustment.",
                );
              }}
              aria-label="Reset what-if controls"
            >
              Reset
            </button>
          </section>

          <div className="ms-content">
            {activeSection === "Dashboard" ? (
              <DashboardView
                models={models}
                inventory={inventory}
                expiryInsights={expiryInsights}
                transferPlan={transferPlan}
                expiringSoonCount={expiringSoonCount}
                selectedFacility={selectedFacility}
                selectedMedicine={selectedMedicine}
                selectedModel={selectedModel}
                onSelectFacility={setSelectedFacility}
                onSelectMedicine={setSelectedMedicine}
                onSelectPair={(facility, medicine) => {
                  setSelectedFacility(facility);
                  setSelectedMedicine(medicine);
                }}
                onNavigate={navigateTo}
                onDecision={openDecision}
              />
            ) : null}
            {activeSection === "Expiry" ? (
              <ExpiryView
                batches={batchExpiryProjections}
                proposals={transferPlan.proposals}
                onViewTransfer={(proposalId) => navigateTo("Redistribution", proposalId)}
              />
            ) : null}
            {activeSection === "Inventory" ? (
              <InventoryView
                models={models}
                inventory={inventory}
                expiryInsights={expiryInsights}
                today={simulationDate}
                onSelectPair={(facility, medicine) => {
                  setSelectedFacility(facility);
                  setSelectedMedicine(medicine);
                  setActiveSection("Predictions");
                }}
              />
            ) : null}
            {activeSection === "Predictions" ? (
              <PredictionsView
                models={models}
                inventory={inventory}
                selectedFacility={selectedFacility}
                selectedMedicine={selectedMedicine}
                selectedModel={selectedModel}
                onSelectFacility={setSelectedFacility}
                onSelectMedicine={setSelectedMedicine}
              />
            ) : null}
            {activeSection === "Redistribution" ? (
              <RedistributionView
                proposals={transferPlan.proposals}
                blocked={transferPlan.blocked}
                decisionHistory={decisionHistory}
                expiryInsights={expiryInsights}
                models={models}
                inventory={inventory}
                highlightedProposalId={selectedProposalId}
                onDecision={openDecision}
              />
            ) : null}
            {activeSection === "Procurement" ? (
              <ProcurementView
                models={models}
                plannedOrders={plannedOrders}
                transferPlan={transferPlan}
                onToggleOrder={toggleOrder}
              />
            ) : null}
            {activeSection === "Reports" ? (
              <ReportsView
                models={models}
                inventory={inventory}
                expiryInsights={expiryInsights}
                transferPlan={transferPlan}
                decisionHistory={decisionHistory}
                today={simulationDate}
                demandAdjustment={demandAdjustment}
                leadTimeOverride={leadTimeOverride}
              />
            ) : null}
            <footer className="ms-footer-note">
              <ShieldCheck size={15} aria-hidden="true" />
              <span>
                All data is simulated. Recommendations are decision support only; an authorised
                human must approve or reject every transfer.
              </span>
            </footer>
          </div>
        </main>
      </div>

      <div className="ms-sr-live" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {decisionModal ? (
        <div
          className="ms-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDecisionModal();
          }}
        >
          <div
            className="ms-decision-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="decision-title"
            aria-describedby="decision-description"
            tabIndex={-1}
            ref={dialogRef}
            onKeyDown={(event) => {
              if (event.key === "Escape") closeDecisionModal();
            }}
          >
            <button
              className="ms-modal-close"
              type="button"
              aria-label="Close approval confirmation"
              onClick={closeDecisionModal}
            >
              <X size={18} />
            </button>
            <div
              className={`ms-modal-icon ${decisionModal.decision === "approved" ? "is-positive" : "is-warning"}`}
            >
              {decisionModal.decision === "approved" ? (
                <ShieldCheck size={22} />
              ) : (
                <AlertTriangle size={22} />
              )}
            </div>
            <div className="ms-modal-eyebrow">HUMAN DECISION REQUIRED</div>
            <h2 id="decision-title">
              Confirm {decisionModal.decision === "approved" ? "transfer approval" : "rejection"}
            </h2>
            <p id="decision-description">
              {decisionModal.decision === "approved"
                ? `Move ${decisionModal.proposal.quantity} units of ${MEDICINES[decisionModal.proposal.medicine].name} from Facility ${decisionModal.proposal.donor} to Facility ${decisionModal.proposal.recipient}? Simulated inventory will update immediately.`
                : `Reject the proposal to move ${decisionModal.proposal.quantity} units from Facility ${decisionModal.proposal.donor} to Facility ${decisionModal.proposal.recipient}? Inventory will remain unchanged.`}
            </p>
            <div className="ms-authority-notice">
              <ShieldCheck size={16} />
              <span>
                This browser-only simulation cannot verify identities or roles. Continue only if you
                are authorised to decide.
              </span>
            </div>
            <label className="ms-authority-check">
              <input
                type="checkbox"
                checked={authorityAcknowledged}
                onChange={(event) => setAuthorityAcknowledged(event.currentTarget.checked)}
              />
              <span>I confirm that I am authorised to make this decision.</span>
            </label>
            <div className="ms-modal-actions">
              <button
                className="ms-button ms-button-secondary"
                type="button"
                onClick={closeDecisionModal}
              >
                Cancel
              </button>
              <button
                className={`ms-button ${decisionModal.decision === "approved" ? "ms-button-primary" : "ms-button-danger"}`}
                type="button"
                disabled={!authorityAcknowledged}
                onClick={confirmDecision}
              >
                {decisionModal.decision === "approved" ? <Check size={16} /> : <X size={16} />}
                Confirm {decisionModal.decision === "approved" ? "approval" : "rejection"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
