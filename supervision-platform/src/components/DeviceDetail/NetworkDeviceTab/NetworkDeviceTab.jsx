import { useState } from "react";
import {
  FiActivity, FiAlertTriangle, FiAlertCircle,
  FiCheckCircle, FiCpu, FiDatabase, FiGlobe,
  FiInfo, FiServer, FiWifi, FiArrowUp, FiArrowDown,
} from "react-icons/fi";
import OfflineBanner from "../OfflineBanner/OfflineBanner";
import "./NetworkDeviceTab.scss";

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
function formatBps(bps) {
  if (!bps || bps === 0) return "0 bps";
  if (bps >= 1e9) return (bps / 1e9).toFixed(1) + " Gbps";
  if (bps >= 1e6) return (bps / 1e6).toFixed(1) + " Mbps";
  if (bps >= 1e3) return (bps / 1e3).toFixed(1) + " Kbps";
  return bps + " bps";
}

function formatSpeed(bps) {
  if (!bps || bps === 0) return "—";
  if (bps >= 1e9) return (bps / 1e9).toFixed(0) + " Gbps";
  if (bps >= 1e6) return (bps / 1e6).toFixed(0) + " Mbps";
  return bps + " bps";
}

function usagePercent(current, speed) {
  if (!speed || speed === 0) return 0;
  return Math.min(100, Math.round((current / speed) * 100));
}

function getUsageClass(pct) {
  if (pct >= 90) return "crit";
  if (pct >= 70) return "warn";
  return "good";
}

function buildData(device) {
  const nd = device.networkDevice || {};
  return {
    interfaces:  nd.interfaces  || [],
    routes:      nd.routes      || [],
    diagnostics: nd.diagnostics || [],
    summary:     nd.summary     || {
      cpuUsage: 0, ramUsage: 0, ramTotal: 0,
      portsTotal: 0, portsUp: 0, portsDown: 0,
      errorCount: 0, warnCount: 0,
    },
  };
}

// ─────────────────────────────────────────────
// SOUS-COMPOSANTS
// ─────────────────────────────────────────────

function KpiCard({ icon, label, value, sub, level = "good" }) {
  return (
    <div className={`nd-kpi nd-kpi--${level}`}>
      <span className="nd-kpi__icon">{icon}</span>
      <span className="nd-kpi__label">{label}</span>
      <span className="nd-kpi__value">{value}</span>
      {sub && <span className="nd-kpi__sub">{sub}</span>}
    </div>
  );
}

function StatusBadge({ status }) {
  if (status === "up")      return <span className="nd-badge nd-badge--up">UP</span>;
  if (status === "down")    return <span className="nd-badge nd-badge--down">DOWN</span>;
  return                           <span className="nd-badge nd-badge--unknown">—</span>;
}

// Grille visuelle des ports
function PortGrid({ interfaces }) {
  const [hovered, setHovered] = useState(null);

  if (!interfaces.length) return (
    <div className="nd-empty-small">Aucun port détecté via SNMP.</div>
  );

  return (
    <div className="nd-portgrid-wrap">
      <div className="nd-portgrid">
        {interfaces.map((iface, i) => {
          const inPct  = usagePercent(iface.inBps,  iface.speed);
          const outPct = usagePercent(iface.outBps, iface.speed);
          const usage  = Math.max(inPct, outPct);
          const hasErrors = (iface.inErrors + iface.outErrors) > 100;

          let portClass = "nd-port";
          if (iface.status === "down")       portClass += " nd-port--down";
          else if (hasErrors)                portClass += " nd-port--error";
          else if (usage >= 80)              portClass += " nd-port--warn";
          else if (iface.status === "up")    portClass += " nd-port--up";
          else                               portClass += " nd-port--idle";

          return (
            <div
              key={i}
              className={portClass}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
            >
              <span className="nd-port__num">{i + 1}</span>
              {hovered === i && (
                <div className="nd-port__tooltip">
                  <strong>{iface.name}</strong>
                  {iface.ip && <span>IP : {iface.ip}</span>}
                  <span>Statut : {iface.status === "up" ? "Actif" : iface.status === "down" ? "Inactif" : "Inconnu"}</span>
                  <span>Vitesse : {formatSpeed(iface.speed)}</span>
                  <span>IN : {formatBps(iface.inBps)}</span>
                  <span>OUT : {formatBps(iface.outBps)}</span>
                  {hasErrors && <span className="nd-port__tooltip-err">⚠ {iface.inErrors + iface.outErrors} erreurs</span>}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="nd-portgrid-legend">
        <span><i className="nd-legend-dot nd-legend-dot--up"   /> Actif</span>
        <span><i className="nd-legend-dot nd-legend-dot--down" /> Inactif</span>
        <span><i className="nd-legend-dot nd-legend-dot--warn" /> Saturé</span>
        <span><i className="nd-legend-dot nd-legend-dot--err"  /> Erreurs</span>
        <span><i className="nd-legend-dot nd-legend-dot--idle" /> Libre</span>
      </div>
    </div>
  );
}

// Tableau interfaces détaillé
function InterfaceTable({ interfaces }) {
  if (!interfaces.length) return (
    <div className="nd-empty-small">Aucune interface disponible.</div>
  );

  return (
    <div className="nd-table-wrap">
      <table className="nd-table">
        <thead>
          <tr>
            <th>Interface</th>
            <th>IP</th>
            <th>Statut</th>
            <th>Vitesse</th>
            <th>IN</th>
            <th>OUT</th>
            <th>Erreurs IN</th>
            <th>Erreurs OUT</th>
            <th>Pertes</th>
            <th>Utilisation</th>
          </tr>
        </thead>
        <tbody>
          {interfaces.map((iface, i) => {
            const inPct  = usagePercent(iface.inBps,  iface.speed);
            const outPct = usagePercent(iface.outBps, iface.speed);
            const maxPct = Math.max(inPct, outPct);
            const cls    = getUsageClass(maxPct);
            const totalErr = iface.inErrors + iface.outErrors;
            const totalDisc = iface.inDiscards + iface.outDiscards;

            return (
              <tr key={i} className={iface.status === "down" ? "nd-table-row--down" : ""}>
                <td>
                  <strong>{iface.name}</strong>
                  {iface.description && (
                    <div className="nd-table-sub">{iface.description}</div>
                  )}
                </td>
                <td className="nd-mono">{iface.ip || "—"}</td>
                <td><StatusBadge status={iface.status} /></td>
                <td>{formatSpeed(iface.speed)}</td>
                <td className="nd-mono">
                  <FiArrowDown size={11} style={{ color: "#22c55e", marginRight: 3 }} />
                  {formatBps(iface.inBps)}
                </td>
                <td className="nd-mono">
                  <FiArrowUp size={11} style={{ color: "#3b82f6", marginRight: 3 }} />
                  {formatBps(iface.outBps)}
                </td>
                <td className={totalErr > 100 ? "crit" : ""}>{iface.inErrors || 0}</td>
                <td className={iface.outErrors > 50 ? "warn" : ""}>{iface.outErrors || 0}</td>
                <td className={totalDisc > 50 ? "warn" : ""}>{totalDisc || 0}</td>
                <td>
                  {iface.speed > 0 ? (
                    <div className="nd-usage-cell">
                      <div className="nd-usage-bar">
                        <div
                          className={`nd-usage-fill nd-usage-fill--${cls}`}
                          style={{ width: `${maxPct}%` }}
                        />
                      </div>
                      <span className={`nd-usage-pct ${cls}`}>{maxPct}%</span>
                    </div>
                  ) : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// Table de routage
function RouteTable({ routes }) {
  if (!routes.length) return (
    <div className="nd-empty-small">
      Aucune route disponible — les items de routage SNMP ne sont peut-être pas configurés dans le template Zabbix.
    </div>
  );

  return (
    <div className="nd-table-wrap">
      <table className="nd-table">
        <thead>
          <tr>
            <th>Destination</th>
            <th>Passerelle</th>
            <th>Interface</th>
            <th>Métrique</th>
            <th>Type</th>
          </tr>
        </thead>
        <tbody>
          {routes.map((r, i) => (
            <tr key={i}>
              <td className="nd-mono"><strong>{r.destination}</strong></td>
              <td className="nd-mono nd-route-gw">{r.gateway}</td>
              <td>{r.interface}</td>
              <td>
                <span className={`nd-metric ${r.metric === 0 ? "nd-metric--zero" : r.metric <= 10 ? "nd-metric--low" : "nd-metric--high"}`}>
                  {r.metric}
                </span>
              </td>
              <td>
                <span className="nd-badge nd-badge--info">{r.type || "static"}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Diagnostics
function DiagnosticsPanel({ diagnostics }) {
  if (!diagnostics.length) return (
    <div className="nd-diag-ok">
      <FiCheckCircle size={20} />
      <span>Aucun problème détecté — tous les indicateurs sont normaux.</span>
    </div>
  );

  const crits = diagnostics.filter(d => d.level === "critical");
  const warns = diagnostics.filter(d => d.level === "warning");

  return (
    <div className="nd-diag-list">
      {[...crits, ...warns].map((d, i) => (
        <div key={i} className={`nd-diag-item nd-diag-item--${d.level}`}>
          <div className="nd-diag-icon">
            {d.level === "critical"
              ? <FiAlertTriangle size={16} />
              : <FiAlertCircle   size={16} />}
          </div>
          <div className="nd-diag-body">
            <div className="nd-diag-title">{d.title}</div>
            <div className="nd-diag-detail">{d.detail}</div>
            {d.usage !== undefined && (
              <div className="nd-diag-bar">
                <div className="nd-bar-bg">
                  <div
                    className={`nd-bar-fill nd-bar-fill--${d.level === "critical" ? "crit" : "warn"}`}
                    style={{ width: `${d.usage}%` }}
                  />
                </div>
                <span className={d.level === "critical" ? "crit" : "warn"}>{d.usage}%</span>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────
export default function NetworkDeviceTab({ device }) {
  const [activeSection, setActiveSection] = useState("interfaces");
  const { interfaces, routes, diagnostics, summary } = buildData(device);

  const hasData = interfaces.length > 0 || routes.length > 0 || diagnostics.length > 0;

  if (!hasData) return (
    <div className="nd-wrap">
      {device.status === "offline" && <OfflineBanner lastSeen={device.lastSeen} />}
      <div className="nd-empty">
        Aucune donnée SNMP disponible — vérifiez que le template Zabbix SNMP est bien appliqué et que l'équipement répond.
      </div>
    </div>
  );

  // Niveaux KPI
  const cpuLevel  = summary.cpuUsage  >= 90 ? "crit" : summary.cpuUsage  >= 70 ? "warn" : "good";
  const ramLevel  = summary.ramUsage  >= 90 ? "crit" : summary.ramUsage  >= 70 ? "warn" : "good";
  const portLevel = summary.portsDown > 0   ? "warn" : "good";
  const diagLevel = summary.errorCount > 0  ? "crit" : summary.warnCount > 0 ? "warn" : "good";

  const sections = [
    { key: "interfaces", label: `Interfaces (${interfaces.length})` },
    { key: "ports",      label: `Vue ports`                         },
    { key: "routes",     label: `Table de routage (${routes.length})` },
    { key: "diag",       label: `Diagnostics (${diagnostics.length})` },
  ];

  return (
    <div className="nd-wrap">
      {device.status === "offline" && <OfflineBanner lastSeen={device.lastSeen} />}

      {/* ── KPI ── */}
      <div className="nd-kpi-grid">
        <KpiCard
          icon={<FiWifi />}
          label="Ports actifs"
          value={`${summary.portsUp} / ${summary.portsTotal}`}
          sub={summary.portsDown > 0 ? `${summary.portsDown} port(s) inactif(s)` : "Tous actifs"}
          level={portLevel}
        />
        <KpiCard
          icon={<FiCpu />}
          label="CPU switch"
          value={`${summary.cpuUsage}%`}
          sub="Charge processeur"
          level={cpuLevel}
        />
        <KpiCard
          icon={<FiDatabase />}
          label="Mémoire"
          value={`${summary.ramUsage}%`}
          sub={summary.ramTotal > 0 ? `${Math.round(summary.ramTotal / 1e6)} Mo total` : "Utilisation"}
          level={ramLevel}
        />
        <KpiCard
          icon={<FiAlertTriangle />}
          label="Problèmes"
          value={summary.errorCount + summary.warnCount}
          sub={`${summary.errorCount} critique(s) · ${summary.warnCount} warning(s)`}
          level={diagLevel}
        />
      </div>

      {/* ── Sous-navigation ── */}
      <div className="nd-subnav">
        {sections.map(s => (
          <button
            key={s.key}
            className={`nd-subnav-btn ${activeSection === s.key ? "active" : ""}`}
            onClick={() => setActiveSection(s.key)}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* ── Contenu selon section ── */}
      {activeSection === "interfaces" && (
        <div className="nd-card">
          <div className="nd-card-title">
            <FiActivity /> Interfaces réseau
          </div>
          <div className="nd-card-desc">
            Toutes les interfaces remontées par SNMP avec trafic, erreurs et utilisation en temps réel.
          </div>
          <InterfaceTable interfaces={interfaces} />
        </div>
      )}

      {activeSection === "ports" && (
        <div className="nd-card">
          <div className="nd-card-title">
            <FiServer /> Vue des ports physiques
          </div>
          <div className="nd-card-desc">
            Représentation visuelle de chaque port. Survolez un port pour voir les détails.
          </div>
          <PortGrid interfaces={interfaces} />
        </div>
      )}

      {activeSection === "routes" && (
        <div className="nd-card">
          <div className="nd-card-title">
            <FiGlobe /> Table de routage
          </div>
          <div className="nd-card-desc">
            Routes actives sur l'équipement. Une métrique basse = priorité haute. Les routes via une interface DOWN sont isolées.
          </div>
          <RouteTable routes={routes} />
          {routes.length === 0 && (
            <div className="nd-info-box">
              <FiInfo size={14} />
              Pour activer la table de routage, ajoutez les OIDs <code>ipRouteNextHop</code> et <code>ipRouteMetric1</code> dans votre template SNMP Zabbix.
            </div>
          )}
        </div>
      )}

      {activeSection === "diag" && (
        <div className="nd-card">
          <div className="nd-card-title">
            <FiAlertTriangle /> Diagnostics automatiques
          </div>
          <div className="nd-card-desc">
            Problèmes détectés automatiquement depuis les données SNMP : interfaces DOWN, saturation, erreurs CRC, paquets perdus, routes inaccessibles.
          </div>
          <DiagnosticsPanel diagnostics={diagnostics} />
        </div>
      )}
    </div>
  );
}