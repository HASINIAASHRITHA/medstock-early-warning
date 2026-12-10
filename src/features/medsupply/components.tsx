import { useId, useState, type ReactNode } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CalendarDays,
  Check,
  Clock3,
  FlaskConical,
  Gauge,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

import {
  MEDICINES,
  formatDays,
  formatNumber,
  riskClass,
  type PairModel,
  type RiskLevel,
} from "./model";

export function KpiCard(props: {
  icon: LucideIcon;
  label: string;
  value: string;
  detail: string;
  tone: string;
  onClick: () => void;
}) {
  const Icon = props.icon;
  return (
    <button className="ms-kpi-card" type="button" onClick={props.onClick}>
      <div className={`ms-kpi-icon tone-${props.tone}`}>
        <Icon size={18} aria-hidden="true" />
      </div>
      <span className="ms-kpi-label">{props.label}</span>
      <strong className="ms-kpi-value">{props.value}</strong>
      <span className="ms-kpi-detail">
        {props.detail}
        <ArrowUpRight size={12} aria-hidden="true" />
      </span>
    </button>
  );
}

export function PanelHeading(props: {
  eyebrow: string;
  title: string;
  icon: LucideIcon;
  action?: ReactNode;
}) {
  const Icon = props.icon;
  return (
    <div className="ms-panel-heading">
      <div className="ms-panel-heading-left">
        <div className="ms-panel-icon">
          <Icon size={17} aria-hidden="true" />
        </div>
        <div>
          <div className="ms-panel-eyebrow">{props.eyebrow}</div>
          <h2>{props.title}</h2>
        </div>
      </div>
      {props.action ? <div className="ms-panel-action">{props.action}</div> : null}
    </div>
  );
}

export function RiskBadge(props: { risk: RiskLevel }) {
  const Icon =
    props.risk === "Critical" ? AlertTriangle : props.risk === "Warning" ? Clock3 : Check;
  return (
    <span className={`ms-badge ${riskClass(props.risk)}`}>
      <Icon size={12} aria-hidden="true" />
      {props.risk}
    </span>
  );
}

export function RiskDot(props: { risk: RiskLevel }) {
  return (
    <span
      className={`ms-risk-dot ${riskClass(props.risk)}`}
      aria-label={`${props.risk} stockout risk`}
      title={`${props.risk} stockout risk`}
    />
  );
}

export function ForecastChart(props: { model: PairModel }) {
  const width = 660;
  const height = 310;
  const left = 54;
  const right = 130;
  const top = 22;
  const bottom = 62;
  const usableWidth = width - left - right;
  const usableHeight = height - top - bottom;
  const gradientId = `ms-forecast-gradient-${useId().replace(/:/g, "")}`;
  const [activeDay, setActiveDay] = useState<number | null>(null);
  const roundCoordinate = (value: number) => Math.round(value * 100) / 100;
  let remaining = props.model.stock;
  let lowerStock = props.model.stock;
  let upperStock = props.model.stock;
  const points: { day: number; remaining: number; lower: number; upper: number }[] = [
    { day: 0, remaining, lower: lowerStock, upper: upperStock },
  ];
  for (let day = 1; day <= 14; day += 1) {
    remaining = roundCoordinate(Math.max(0, remaining - (props.model.forecastDaily[day - 1] ?? 0)));
    lowerStock = roundCoordinate(
      Math.max(0, lowerStock - (props.model.forecastHighDaily[day - 1] ?? 0)),
    );
    upperStock = roundCoordinate(
      Math.max(0, upperStock - (props.model.forecastLowDaily[day - 1] ?? 0)),
    );
    points.push({ day, remaining, lower: lowerStock, upper: upperStock });
  }
  const maxY = Math.max(
    10,
    Math.ceil(Math.max(props.model.stock, props.model.safetyStock) / 10) * 10,
  );
  const x = (day: number) => roundCoordinate(left + (day / 14) * usableWidth);
  const y = (value: number) =>
    roundCoordinate(top + usableHeight - (Math.min(maxY, value) / maxY) * usableHeight);
  const linePath = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${x(point.day)} ${y(point.remaining)}`)
    .join(" ");
  const areaPath = `${linePath} L ${x(14)} ${y(0)} L ${x(0)} ${y(0)} Z`;
  const rangePath = [
    ...points.map((point, index) => `${index === 0 ? "M" : "L"} ${x(point.day)} ${y(point.upper)}`),
    ...[...points].reverse().map((point) => `L ${x(point.day)} ${y(point.lower)}`),
    "Z",
  ].join(" ");
  const safetyY = y(Math.min(props.model.safetyStock, maxY));
  const safetyLabelY = Math.max(top + 14, Math.min(height - bottom - 6, safetyY));
  const yTicks = [0, Math.round(maxY / 2), maxY];
  const xTicks = [0, 3, 7, 10, 14];
  const stockoutDay =
    Number.isFinite(props.model.stockoutDays) &&
    props.model.stockoutDays >= 0 &&
    props.model.stockoutDays <= 14
      ? roundCoordinate(props.model.stockoutDays)
      : null;
  const activePoint = activeDay === null ? undefined : points[activeDay];
  const tooltipWidth = 188;
  const tooltipHeight = 46;
  const tooltipX = activePoint
    ? roundCoordinate(
        Math.max(
          left,
          Math.min(width - right - tooltipWidth, x(activePoint.day) - tooltipWidth / 2),
        ),
      )
    : 0;
  const tooltipY = activePoint
    ? roundCoordinate(
        Math.max(
          top + 4,
          Math.min(
            height - bottom - tooltipHeight - 4,
            y(activePoint.remaining) - tooltipHeight - 12,
          ),
        ),
      )
    : 0;

  return (
    <div className="ms-chart-wrap">
      <svg
        className="ms-forecast-svg"
        viewBox={`0 0 ${width} ${height}`}
        role="group"
        aria-label={`Fourteen-day stock forecast for ${MEDICINES[props.model.medicine].name} at Facility ${props.model.facility}; stockout in ${formatDays(props.model.stockoutDays)}.`}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--ms-chart-blue)" stopOpacity="0.34" />
            <stop offset="100%" stopColor="var(--ms-chart-blue)" stopOpacity="0.025" />
          </linearGradient>
        </defs>
        {yTicks.map((tick) => (
          <g key={`y-${tick}`}>
            <line
              x1={left}
              x2={width - right}
              y1={y(tick)}
              y2={y(tick)}
              className="ms-chart-gridline"
            />
            <text x={left - 10} y={y(tick) + 4} textAnchor="end" className="ms-chart-axis-label">
              {tick}
            </text>
          </g>
        ))}
        <path d={areaPath} className="ms-chart-area" fill={`url(#${gradientId})`} />
        <path d={rangePath} className="ms-chart-range" />
        <path d={linePath} className="ms-chart-line" />
        {points.map((point) =>
          point.day === 0 ||
          (point.day % 3 === 0 && point.remaining > 0) ||
          (point.day === 14 && point.remaining > 0) ? (
            <circle
              key={`point-${point.day}`}
              cx={x(point.day)}
              cy={y(point.remaining)}
              r="3.5"
              className="ms-chart-point"
            />
          ) : null,
        )}
        {points.map((point) => (
          <g
            key={`hit-${point.day}`}
            className="ms-chart-point-hit"
            data-day={point.day}
            tabIndex={0}
            role="img"
            aria-label={`Day ${point.day}: expected stock ${formatNumber(point.remaining)} units; plausible range ${formatNumber(point.lower)} to ${formatNumber(point.upper)} units.`}
            onPointerEnter={() => setActiveDay(point.day)}
            onPointerLeave={() => setActiveDay(null)}
            onFocus={() => setActiveDay(point.day)}
            onBlur={() => setActiveDay(null)}
          >
            <circle
              cx={x(point.day)}
              cy={y(point.remaining)}
              r="11"
              className="ms-chart-hover-target"
            />
            <title>{`Day ${point.day}: expected ${formatNumber(point.remaining)} units; range ${formatNumber(point.lower)}–${formatNumber(point.upper)} units`}</title>
          </g>
        ))}
        <line x1={left} x2={width - right} y1={safetyY} y2={safetyY} className="ms-chart-safety" />
        <g
          className="ms-chart-safety-label-group"
          role="img"
          aria-label={`Safety stock: ${formatNumber(props.model.safetyStock)} units`}
        >
          <rect
            x={width - right + 3}
            y={safetyLabelY - 12}
            width={right - 9}
            height="18"
            rx="4"
            className="ms-chart-safety-label-bg"
          />
          <text x={width - right + 10} y={safetyLabelY + 1} className="ms-chart-safety-label">
            Safety: {formatNumber(props.model.safetyStock)} units
          </text>
        </g>
        {stockoutDay !== null ? (
          <g
            className="ms-chart-stockout"
            role="img"
            aria-label={`Predicted stockout on day ${formatNumber(stockoutDay, 1)}`}
          >
            <circle cx={x(stockoutDay)} cy={y(0)} r="5.5" className="ms-chart-stockout-marker" />
            <title>{`Predicted stockout · Day ${formatNumber(stockoutDay, 1)}`}</title>
          </g>
        ) : null}
        {xTicks.map((tick) => (
          <g key={`x-${tick}`}>
            <line
              x1={x(tick)}
              x2={x(tick)}
              y1={height - bottom}
              y2={height - bottom + 5}
              className="ms-chart-tick"
            />
            <text
              x={x(tick)}
              y={height - bottom + 22}
              textAnchor="middle"
              className="ms-chart-axis-label"
            >
              {tick === 0 ? "Today" : `Day ${tick}`}
            </text>
          </g>
        ))}
        <text
          x="14"
          y={top + usableHeight / 2}
          textAnchor="middle"
          className="ms-chart-axis-title"
          transform={`rotate(-90 14 ${top + usableHeight / 2})`}
        >
          Stock (units)
        </text>
        <text
          x={left + usableWidth / 2}
          y={height - 8}
          textAnchor="middle"
          className="ms-chart-axis-title"
        >
          Forecast day
        </text>
        {activePoint ? (
          <g
            className="ms-chart-tooltip"
            role="tooltip"
            aria-hidden="true"
            pointerEvents="none"
            transform={`translate(${tooltipX} ${tooltipY})`}
          >
            <rect width={tooltipWidth} height={tooltipHeight} rx="7" />
            <text x="10" y="18" className="ms-chart-tooltip-title">
              Day {activePoint.day} · expected {formatNumber(activePoint.remaining)} units
            </text>
            <text x="10" y="35" className="ms-chart-tooltip-copy">
              Plausible range: {formatNumber(activePoint.lower)}–{formatNumber(activePoint.upper)}{" "}
              units
            </text>
          </g>
        ) : null}
      </svg>
      <div className="ms-chart-legend" aria-label="Forecast chart legend">
        <span>
          <i className="legend-line" /> Expected stock
        </span>
        <span>
          <i className="legend-range" /> Plausible range
        </span>
        <span>
          <i className="legend-dash" /> Safety stock
        </span>
        <span>
          <i className="legend-stockout" /> Predicted stockout
        </span>
      </div>
    </div>
  );
}

export const SlidersIcon = Gauge;

export function Assumption(props: { label: string; value: string; detail: string }) {
  return (
    <div className="ms-assumption">
      <div>
        <strong>{props.label}</strong>
        <span>{props.detail}</span>
      </div>
      <b>{props.value}</b>
    </div>
  );
}

export function FormulaPanel() {
  return (
    <section className="ms-panel ms-formula-panel">
      <PanelHeading
        eyebrow="MODEL TRANSPARENCY"
        title="Formulas and edge-case handling"
        icon={FlaskConical}
      />
      <div className="ms-formula-grid">
        <div className="ms-formula-card">
          <span className="ms-formula-icon">
            <Activity size={16} />
          </span>
          <strong>Demand range</strong>
          <code>expected demand × (1 ± recent residual variability)</code>
          <p>
            Expected demand uses trend, weekday and 28-day seasonal patterns; the range widens with
            forecast horizon.
          </p>
        </div>
        <div className="ms-formula-card">
          <span className="ms-formula-icon">
            <Clock3 size={16} />
          </span>
          <strong>Stockout window</strong>
          <code>high-demand path → earliest; low-demand path → latest</code>
          <p>The risk badge uses the earlier estimate. Zero demand returns no stockout forecast.</p>
        </div>
        <div className="ms-formula-card">
          <span className="ms-formula-icon">
            <Gauge size={16} />
          </span>
          <strong>Reorder point</strong>
          <code>average demand × reliability-adjusted lead time + safety stock</code>
          <p>
            Supplier on-time rates and typical delays shift the planning lead time; the seven-day
            safety buffer remains.
          </p>
        </div>
        <div className="ms-formula-card">
          <span className="ms-formula-icon">
            <CalendarDays size={16} />
          </span>
          <strong>Expiry waste</strong>
          <code>batch quantity − FEFO demand allocated before expiry</code>
          <p>
            Expired batches are unavailable. A transfer is feasible only when donor stock stays
            above safety and arrival precedes stockout.
          </p>
        </div>
      </div>
      <div className="ms-edge-cases">
        <strong>Edge cases</strong>
        <span>Zero demand → no stockout forecast.</span>
        <span>Expired lot → excluded from usable stock.</span>
        <span>No safe donor → show procurement fallback.</span>
        <span>Insufficient surplus → do not overdraw the donor.</span>
      </div>
    </section>
  );
}

export function MetricTile(props: {
  icon: LucideIcon;
  label: string;
  value: string;
  helper: string;
}) {
  const Icon = props.icon;
  return (
    <div className="ms-metric-tile">
      <div className="ms-metric-icon">
        <Icon size={16} />
      </div>
      <span>{props.label}</span>
      <strong>{props.value}</strong>
      <small>{props.helper}</small>
    </div>
  );
}

export function EmptyState(props: { title: string; body: string }) {
  return (
    <div className="ms-empty-state">
      <div className="ms-empty-icon">
        <ShieldCheck size={20} />
      </div>
      <strong>{props.title}</strong>
      <span>{props.body}</span>
    </div>
  );
}
