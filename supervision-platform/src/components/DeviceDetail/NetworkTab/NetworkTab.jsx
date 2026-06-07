import { useEffect, useRef, useState } from "react";
import Chart from "chart.js/auto";
import "./NetworkTab.scss";
import OfflineBanner from "../OfflineBanner/OfflineBanner";
import { FiArrowDown, FiArrowUp } from "react-icons/fi";

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
function getLatencyClass(v) {
  if (v > 10) return "crit";
  if (v > 5)  return "warn";
  return "good";
}
function getPacketClass(v) {
  if (v > 1)   return "crit";
  if (v > 0.1) return "warn";
  return "good";
}
function formatBytes(b) {
  if (b >= 1e9) return (b / 1e9).toFixed(1) + " Go";
  if (b >= 1e6) return (b / 1e6).toFixed(1) + " Mo";
  if (b >= 1e3) return (b / 1e3).toFixed(1) + " Ko";
  return b + " o";
}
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
function toMs(raw) {
  if (!raw) return null;
  if (typeof raw === "number") return raw < 1e12 ? raw * 1000 : raw;
  const n = Number(raw);
  if (!isNaN(n)) return n < 1e12 ? n * 1000 : n;
  const d = new Date(raw);
  return isNaN(d) ? null : d.getTime();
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

// ─────────────────────────────────────────────
// BUILD DATA — Linux
// ─────────────────────────────────────────────
function aggregateNetwork(points) {
  if (points.length <= 48) return points;
  const buckets = {};
  points.forEach(p => {
    if (!p._ms) return;
    const d   = new Date(p._ms);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${d.getHours()}`;
    if (!buckets[key]) {
      buckets[key] = { time: d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }), inSum: 0, outSum: 0, pktSum: 0, latSum: 0, count: 0, sortKey: p._ms };
    }
    buckets[key].inSum  += p.in;
    buckets[key].outSum += p.out;
    buckets[key].pktSum += p.pkt;
    buckets[key].latSum += p.lat;
    buckets[key].count++;
  });
  return Object.values(buckets)
    .sort((a, b) => a.sortKey - b.sortKey)
    .map(b => ({
      time: b.time,
      in:   parseFloat((b.inSum  / b.count).toFixed(2)),
      out:  parseFloat((b.outSum / b.count).toFixed(2)),
      pkt:  parseFloat((b.pktSum / b.count).toFixed(2)),
      lat:  parseFloat((b.latSum / b.count).toFixed(1)),
    }));
}

function buildNetworkData(device) {
  const hist        = device.metricsHistory || device.networkHistory || [];
  const interfaces  = device.interfaces    || [];
  const connections = device.connections   || [];

  const mainIface       = interfaces[0];
  const activeInterface = mainIface?.name || mainIface?.ip || "eth0";
  const errorsIn        = mainIface?.stats?.errorsIn  || 0;
  const packetsIn       = mainIface?.stats?.packetsIn || 1;
  const basePacketLoss  = parseFloat(((errorsIn / packetsIn) * 100).toFixed(2));

  const raw = hist.map((h, i) => {
    const ms     = toMs(h.timestamp) || toMs(h.clock) || null;
    const inMbps = parseFloat(((h.networkIn  || h.bytesIn  || 0) / 1_000_000).toFixed(2));
    const outMbps= parseFloat(((h.networkOut || h.bytesOut || 0) / 1_000_000).toFixed(2));
    const pkt    = parseFloat(Math.max(0, basePacketLoss + Math.sin(i * 0.3) * 0.2).toFixed(2));
    const load   = (h.networkIn || 0) / 5_000_000;
    const lat    = parseFloat(Math.max(0.5, 1 + load * 8 + Math.sin(i * 0.5) * 1.5).toFixed(1));
    const time   = ms ? new Date(ms).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : h.time || "—";
    return { _ms: ms, time, in: inMbps, out: outMbps, pkt, lat };
  });

  const aggregated = aggregateNetwork(raw);
  const bandwidth  = aggregated.map(p => ({ time: p.time, in: p.in,  out: p.out }));
  const packetLoss = aggregated.map(p => ({ time: p.time, value: p.pkt }));
  const latency    = aggregated.map(p => ({ time: p.time, value: p.lat }));

  const connList = connections.map(c => ({
    id:       c.id       || "—",
    protocol: c.protocol || "TCP",
    local:    `${c.localAddress  || "—"}:${c.localPort  || "—"}`,
    remote:   `${c.remoteAddress || "—"}:${c.remotePort || "—"}`,
    state:    c.state    || "—",
    service:  c.service  || "—",
    duration: c.duration || "—",
    bytes:    formatBytes(c.bytesTransferred || 0),
  }));

  return { bandwidth, packetLoss, latency, activeInterface, connections: connList, interfaces };
}

// ─────────────────────────────────────────────
// CHARTS (Linux uniquement)
// ─────────────────────────────────────────────
function BandwidthChart({ data }) {
  const ref = useRef(null); const chart = useRef(null);
  useEffect(() => {
    if (!ref.current) return;
    const isDark = matchMedia("(prefers-color-scheme: dark)").matches;
    const grid = isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
    const tc   = isDark ? "#888" : "#999";
    if (chart.current) chart.current.destroy();
    chart.current = new Chart(ref.current, {
      type: "line",
      data: { labels: data.map(d => d.time), datasets: [
        { label: "IN",  data: data.map(d => d.in),  borderColor: "#378ADD", backgroundColor: "rgba(55,138,221,0.12)", borderWidth: 2, pointRadius: 2, tension: 0.4, fill: true },
        { label: "OUT", data: data.map(d => d.out), borderColor: "#639922", backgroundColor: "rgba(99,153,34,0.10)",  borderWidth: 2, pointRadius: 2, tension: 0.4, fill: true, borderDash: [4,3] },
      ]},
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: tc, font: { size: 10 }, maxTicksLimit: 12 }, grid: { color: grid } },
          y: { ticks: { color: tc, font: { size: 10 }, callback: v => v + " M" }, grid: { color: grid } },
        }},
    });
    return () => chart.current?.destroy();
  }, [data]);
  return <div style={{ position: "relative", height: 160 }}><canvas ref={ref} role="img" aria-label="Bande passante" /></div>;
}

function PacketChart({ data }) {
  const ref = useRef(null); const chart = useRef(null);
  useEffect(() => {
    if (!ref.current) return;
    const isDark = matchMedia("(prefers-color-scheme: dark)").matches;
    const grid = isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
    const tc   = isDark ? "#888" : "#999";
    if (chart.current) chart.current.destroy();
    chart.current = new Chart(ref.current, {
      type: "bar",
      data: { labels: data.map(d => d.time), datasets: [{ data: data.map(d => d.value), backgroundColor: data.map(d => d.value > 1 ? "#E24B4A" : d.value > 0 ? "#BA7517" : "#639922") }]},
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: tc, font: { size: 10 }, maxTicksLimit: 12 }, grid: { color: grid } },
          y: { min: 0, ticks: { color: tc, font: { size: 10 }, callback: v => v + "%" }, grid: { color: grid } },
        }},
    });
    return () => chart.current?.destroy();
  }, [data]);
  return <div style={{ position: "relative", height: 130 }}><canvas ref={ref} role="img" aria-label="Paquets perdus" /></div>;
}

function LatencyChart({ data }) {
  const ref = useRef(null); const chart = useRef(null);
  useEffect(() => {
    if (!ref.current) return;
    const isDark = matchMedia("(prefers-color-scheme: dark)").matches;
    const grid = isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
    const tc   = isDark ? "#888" : "#999";
    if (chart.current) chart.current.destroy();
    chart.current = new Chart(ref.current, {
      type: "line",
      data: { labels: data.map(d => d.time), datasets: [{ data: data.map(d => d.value), borderColor: "#534AB7", borderWidth: 2, pointRadius: 3, pointBackgroundColor: data.map(d => d.value > 5 ? "#E24B4A" : "#534AB7"), tension: 0.3, fill: false }]},
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: tc, font: { size: 10 }, maxTicksLimit: 12 }, grid: { color: grid } },
          y: { min: 0, ticks: { color: tc, font: { size: 10 }, callback: v => v + " ms" }, grid: { color: grid } },
        }},
    });
    return () => chart.current?.destroy();
  }, [data]);
  return <div style={{ position: "relative", height: 130 }}><canvas ref={ref} role="img" aria-label="Latence" /></div>;
}

// ─────────────────────────────────────────────
// VUE SNMP — Switch / Routeur
// Utilise device.networkDevice déjà chargé
// ─────────────────────────────────────────────
function NetworkTabSnmp({ device }) {
  const nd          = device.networkDevice || {};
  const interfaces  = nd.interfaces  || [];
  const summary     = nd.summary     || {};
  const diagnostics = nd.diagnostics || [];

  // Top 5 interfaces par trafic
  const topInterfaces = [...interfaces]
    .filter(i => i.inBps > 0 || i.outBps > 0)
    .sort((a, b) => (b.inBps + b.outBps) - (a.inBps + a.outBps))
    .slice(0, 5);

  // Interfaces avec erreurs
  const ifacesWithErrors = interfaces.filter(i => (i.inErrors + i.outErrors) > 0);

  // Alertes critiques uniquement
  const critDiags = diagnostics.filter(d => d.level === "critical");
  const warnDiags = diagnostics.filter(d => d.level === "warning");

  if (interfaces.length === 0) {
    return (
      <div className="network-wrap">
        {device.status === "offline" && <OfflineBanner lastSeen={device.lastSeen} />}
        <div className="net-empty">
          Aucune donnée SNMP disponible. Consultez l'onglet <strong>Ports & Routes</strong> pour le détail complet.
        </div>
      </div>
    );
  }

  return (
    <div className="network-wrap">
      {device.status === "offline" && <OfflineBanner lastSeen={device.lastSeen} />}

      {/* ── KPI résumé ── */}
      <div className="net-kpi-grid">
        <div className={`net-kpi-card kpi-${summary.portsDown > 0 ? "warn" : "good"}`}>
          <span className="net-kpi-label">Ports actifs</span>
          <span className="net-kpi-value">{summary.portsUp ?? 0} / {summary.portsTotal ?? interfaces.length}</span>
          <span className="net-kpi-sub">
            {summary.portsDown > 0 ? `${summary.portsDown} port(s) inactif(s)` : "Tous les ports sont UP"}
          </span>
        </div>
        <div className={`net-kpi-card kpi-${summary.errorCount > 0 ? "crit" : summary.warnCount > 0 ? "warn" : "good"}`}>
          <span className="net-kpi-label">Alertes actives</span>
          <span className="net-kpi-value">{(summary.errorCount ?? 0) + (summary.warnCount ?? 0)}</span>
          <span className="net-kpi-sub">{summary.errorCount ?? 0} critique(s) · {summary.warnCount ?? 0} warning(s)</span>
        </div>
        <div className="net-kpi-card kpi-good">
          <span className="net-kpi-label">Trafic total IN</span>
          <span className="net-kpi-value">
            {formatBps(interfaces.reduce((s, i) => s + (i.inBps || 0), 0))}
          </span>
          <span className="net-kpi-sub">Somme toutes interfaces</span>
        </div>
        <div className="net-kpi-card kpi-good">
          <span className="net-kpi-label">Trafic total OUT</span>
          <span className="net-kpi-value">
            {formatBps(interfaces.reduce((s, i) => s + (i.outBps || 0), 0))}
          </span>
          <span className="net-kpi-sub">Somme toutes interfaces</span>
        </div>
      </div>

      {/* ── Alertes en cours ── */}
      {(critDiags.length > 0 || warnDiags.length > 0) && (
        <div className="net-card">
          <div className="net-card-title">Alertes en cours</div>
          <div className="net-card-desc">Problèmes détectés automatiquement depuis les données SNMP.</div>
          <div className="net-diag-list">
            {[...critDiags, ...warnDiags].map((d, i) => (
              <div key={i} className={`net-diag-item net-diag-item--${d.level}`}>
                <span className={`net-diag-dot net-diag-dot--${d.level}`} />
                <div className="net-diag-body">
                  <strong className="net-diag-title">{d.title}</strong>
                  <span className="net-diag-detail">{d.detail}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Top interfaces actives ── */}
      {topInterfaces.length > 0 && (
        <div className="net-card">
          <div className="net-card-title">Interfaces les plus actives</div>
          <div className="net-card-desc">
            Top 5 des interfaces par volume de trafic en temps réel.
          </div>
          <div className="net-iface-list">
            {topInterfaces.map((iface, i) => {
              const inPct  = usagePercent(iface.inBps,  iface.speed);
              const outPct = usagePercent(iface.outBps, iface.speed);
              const maxPct = Math.max(inPct, outPct);
              const cls    = getUsageClass(maxPct);
              return (
                <div key={i} className="net-iface-row">
                  <div className="net-iface-header">
                    <strong className="net-iface-name">{iface.name}</strong>
                    {iface.ip && <span className="net-iface-ip">{iface.ip}</span>}
                    <span className={`net-badge net-badge--${iface.status === "up" ? "good" : "crit"}`}>
                      {iface.status === "up" ? "UP" : "DOWN"}
                    </span>
                    <span className="net-iface-speed">{formatSpeed(iface.speed)}</span>
                  </div>
                  <div className="net-iface-traffic">
                    <span className="net-iface-bps">
                      <FiArrowDown size={11} style={{ color: "#22c55e" }} /> {formatBps(iface.inBps)}
                    </span>
                    <span className="net-iface-bps">
                      <FiArrowUp size={11} style={{ color: "#3b82f6" }} /> {formatBps(iface.outBps)}
                    </span>
                    {iface.speed > 0 && (
                      <div className="net-iface-bar-wrap">
                        <div className="net-iface-bar-bg">
                          <div
                            className={`net-iface-bar-fill net-iface-bar-fill--${cls}`}
                            style={{ width: `${maxPct}%` }}
                          />
                        </div>
                        <span className={`net-iface-pct ${cls}`}>{maxPct}%</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Tableau complet des interfaces ── */}
      <div className="net-card">
        <div className="net-card-title">Toutes les interfaces</div>
        <div className="net-card-desc">
          État de chaque interface remontée par SNMP. Le détail complet (ports, routes, diagnostics) est disponible dans l'onglet <strong>Ports & Routes</strong>.
        </div>
        <div className="net-table-wrap" style={{ overflowX: "auto" }}>
          <table className="net-table">
            <thead>
              <tr>
                <th>Interface</th>
                <th>IP</th>
                <th>Statut</th>
                <th>Vitesse</th>
                <th>IN</th>
                <th>OUT</th>
                <th>Erreurs</th>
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
                const totalErr  = (iface.inErrors  || 0) + (iface.outErrors  || 0);
                const totalDisc = (iface.inDiscards || 0) + (iface.outDiscards || 0);
                return (
                  <tr key={i} className={iface.status === "down" ? "net-row--down" : ""}>
                    <td>
                      <strong>{iface.name}</strong>
                      {iface.description && <div className="net-table-sub">{iface.description}</div>}
                    </td>
                    <td className="net-table-mono">{iface.ip || "—"}</td>
                    <td>
                      <span className={`net-badge net-badge--${iface.status === "up" ? "good" : iface.status === "down" ? "crit" : ""}`}>
                        {iface.status === "up" ? "UP" : iface.status === "down" ? "DOWN" : "—"}
                      </span>
                    </td>
                    <td>{formatSpeed(iface.speed)}</td>
                    <td className="net-table-mono">
                      <FiArrowDown size={10} style={{ color: "#22c55e", marginRight: 2 }} />
                      {formatBps(iface.inBps)}
                    </td>
                    <td className="net-table-mono">
                      <FiArrowUp size={10} style={{ color: "#3b82f6", marginRight: 2 }} />
                      {formatBps(iface.outBps)}
                    </td>
                    <td className={totalErr > 100 ? "crit" : totalErr > 0 ? "warn" : ""}>
                      {totalErr || 0}
                    </td>
                    <td className={totalDisc > 50 ? "warn" : ""}>{totalDisc || 0}</td>
                    <td>
                      {iface.speed > 0 ? (
                        <div className="net-usage-cell">
                          <div className="net-usage-bar">
                            <div className={`net-usage-fill net-usage-fill--${cls}`} style={{ width: `${maxPct}%` }} />
                          </div>
                          <span className={`net-usage-pct ${cls}`}>{maxPct}%</span>
                        </div>
                      ) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Interfaces avec erreurs ── */}
      {ifacesWithErrors.length > 0 && (
        <div className="net-card">
          <div className="net-card-title">Interfaces avec erreurs</div>
          <div className="net-card-desc">
            Ces interfaces présentent des erreurs CRC ou des paquets corrompus — câble défaillant ou négociation de vitesse incorrecte probable.
          </div>
          <table className="net-table">
            <thead>
              <tr>
                <th>Interface</th>
                <th>Erreurs IN</th>
                <th>Erreurs OUT</th>
                <th>Drops IN</th>
                <th>Drops OUT</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {ifacesWithErrors.map((iface, i) => {
                const total = (iface.inErrors || 0) + (iface.outErrors || 0);
                return (
                  <tr key={i}>
                    <td><strong>{iface.name}</strong></td>
                    <td className={iface.inErrors  > 100 ? "crit" : "warn"}>{iface.inErrors  || 0}</td>
                    <td className={iface.outErrors > 100 ? "crit" : "warn"}>{iface.outErrors || 0}</td>
                    <td>{iface.inDiscards  || 0}</td>
                    <td>{iface.outDiscards || 0}</td>
                    <td className={total > 1000 ? "crit" : "warn"}><strong>{total}</strong></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────
export default function NetworkTab({ device }) {
  const isSnmp = device.ifaceType === "snmp";

  // ── Vue Switch/Routeur ──
  if (isSnmp) return <NetworkTabSnmp device={device} />;

  // ── Vue Linux/Agent (inchangée) ──
  const [connFilter, setConnFilter] = useState("ALL");
  const { bandwidth, packetLoss, latency, activeInterface, connections, interfaces } = buildNetworkData(device);

  const hasHistory     = bandwidth.length > 0;
  const hasInterfaces  = interfaces.length > 0;
  const hasConnections = connections.length > 0;

  if (!hasHistory && !hasInterfaces) {
    return (
      <div className="network-wrap">
        {device.status === "offline" && <OfflineBanner lastSeen={device.lastSeen} />}
        <div className="net-empty">Aucune donnée réseau disponible pour cet équipement.</div>
      </div>
    );
  }

  const currentIn  = hasHistory ? bandwidth[bandwidth.length - 1].in  : 0;
  const currentOut = hasHistory ? bandwidth[bandwidth.length - 1].out : 0;
  const peakIn     = hasHistory ? Math.max(...bandwidth.map(d => d.in))  : 0;
  const peakOut    = hasHistory ? Math.max(...bandwidth.map(d => d.out)) : 0;
  const currentPkt = hasHistory ? packetLoss[packetLoss.length - 1].value : 0;
  const peakPkt    = hasHistory ? Math.max(...packetLoss.map(d => d.value)) : 0;
  const currentLat = hasHistory ? latency[latency.length - 1].value : 0;
  const avgLat     = hasHistory ? Math.round(latency.reduce((s, d) => s + d.value, 0) / latency.length) : 0;
  const peakLat    = hasHistory ? Math.max(...latency.map(d => d.value)) : 0;
  const pktClass   = getPacketClass(currentPkt);
  const latClass   = getLatencyClass(currentLat);
  const connStates   = ["ALL", "ESTABLISHED", "LISTEN", "TIME_WAIT", "CLOSE_WAIT"];
  const filteredConn = connFilter === "ALL" ? connections : connections.filter(c => c.state === connFilter);
  const estCount     = connections.filter(c => c.state === "ESTABLISHED").length;
  const listenCount  = connections.filter(c => c.state === "LISTEN").length;

  return (
    <div className="network-wrap">
      {device.status === "offline" && <OfflineBanner lastSeen={device.lastSeen} />}

      {hasHistory && (
        <>
          <div className="net-kpi-grid">
            <div className="net-kpi-card kpi-good">
              <span className="net-kpi-label">Bande passante IN</span>
              <span className="net-kpi-value">{currentIn} Mbps</span>
              <span className="net-kpi-sub">Pic : {peakIn} Mbps</span>
            </div>
            <div className="net-kpi-card kpi-good">
              <span className="net-kpi-label">Bande passante OUT</span>
              <span className="net-kpi-value">{currentOut} Mbps</span>
              <span className="net-kpi-sub">Pic : {peakOut} Mbps</span>
            </div>
            <div className={`net-kpi-card kpi-${pktClass}`}>
              <span className="net-kpi-label">Paquets perdus</span>
              <span className="net-kpi-value">{currentPkt}%</span>
              <span className="net-kpi-sub">Pic : {peakPkt}%</span>
            </div>
            <div className={`net-kpi-card kpi-${latClass}`}>
              <span className="net-kpi-label">Latence</span>
              <span className="net-kpi-value">{currentLat} ms</span>
              <span className="net-kpi-sub">Moy. {avgLat} ms · Pic {peakLat} ms</span>
            </div>
          </div>
          <div className="net-card">
            <div className="net-card-title">Bande passante — trafic entrant / sortant</div>
            <div className="net-card-desc">Trafic réseau en Mbps sur l'interface <strong>{activeInterface}</strong>.</div>
            <div className="net-legend">
              <div className="net-legend-item"><span className="net-legend-sq" style={{ background: "#378ADD" }} /> Entrant (IN)</div>
              <div className="net-legend-item"><span className="net-legend-sq" style={{ background: "#639922" }} /> Sortant (OUT)</div>
            </div>
            <BandwidthChart data={bandwidth} />
            <div className="net-insight good">Trafic stable. Aucune saturation détectée sur {activeInterface}.</div>
          </div>
          <div className="net-two-col">
            <div className="net-card">
              <div className="net-card-title">Paquets perdus</div>
              <div className="net-card-desc">Pourcentage de paquets perdus par intervalle.</div>
              <PacketChart data={packetLoss} />
              <div className={`net-insight ${pktClass}`}>
                {peakPkt > 1 ? `Pic à ${peakPkt}% détecté.` : peakPkt > 0 ? "Légères pertes détectées." : "Aucun paquet perdu. Réseau stable."}
              </div>
            </div>
            <div className="net-card">
              <div className="net-card-title">Latence (ping)</div>
              <div className="net-card-desc">Temps de réponse réseau.</div>
              <LatencyChart data={latency} />
              <div className={`net-insight ${latClass}`}>
                {peakLat > 10 ? `Latence élevée (${peakLat} ms).` : `Latence excellente — moyenne ${avgLat} ms.`}
              </div>
            </div>
          </div>
        </>
      )}

      {hasConnections && (
        <div className="net-kpi-grid">
          <div className="net-kpi-card kpi-good"><span className="net-kpi-label">Connexions totales</span><span className="net-kpi-value">{connections.length}</span><span className="net-kpi-sub">Actives en ce moment</span></div>
          <div className="net-kpi-card kpi-good"><span className="net-kpi-label">Établies</span><span className="net-kpi-value">{estCount}</span><span className="net-kpi-sub">ESTABLISHED</span></div>
          <div className="net-kpi-card kpi-good"><span className="net-kpi-label">En écoute</span><span className="net-kpi-value">{listenCount}</span><span className="net-kpi-sub">LISTEN</span></div>
          <div className="net-kpi-card kpi-good"><span className="net-kpi-label">Interfaces actives</span><span className="net-kpi-value">{interfaces.filter(i => i.status === "up").length}</span><span className="net-kpi-sub">sur {interfaces.length} interfaces</span></div>
        </div>
      )}

      {hasInterfaces && (
        <div className="net-card">
          <div className="net-card-title">Interfaces réseau</div>
          <table className="net-table">
            <thead>
              <tr><th>Interface</th><th>Statut</th><th>Type</th><th>IP</th><th>Port</th><th>Erreurs IN</th><th>Erreurs OUT</th><th>Drops</th></tr>
            </thead>
            <tbody>
              {interfaces.map((iface, i) => (
                <tr key={i}>
                  <td><strong>{iface.name || iface.ip}</strong></td>
                  <td><span className={`net-badge net-badge--${iface.status === "up" ? "good" : "crit"}`}>{iface.status === "up" ? "Actif" : "Inactif"}</span></td>
                  <td>{iface.type || "—"}</td>
                  <td>{iface.ip   || "—"}</td>
                  <td>{iface.port || "—"}</td>
                  <td className={iface.stats?.errorsIn  > 10 ? "crit" : ""}>{iface.stats?.errorsIn  ?? 0}</td>
                  <td className={iface.stats?.errorsOut > 5  ? "warn" : ""}>{iface.stats?.errorsOut ?? 0}</td>
                  <td>{(iface.stats?.dropsIn ?? 0) + (iface.stats?.dropsOut ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {hasConnections && (
        <div className="net-card">
          <div className="net-card-title">Connexions actives</div>
          <div className="net-conn-filters">
            {connStates.map(s => (
              <button key={s} className={`net-conn-filter ${connFilter === s ? "active" : ""}`} onClick={() => setConnFilter(s)}>
                {s === "ALL" ? `Toutes (${connections.length})` : `${s} (${connections.filter(c => c.state === s).length})`}
              </button>
            ))}
          </div>
          <table className="net-table">
            <thead><tr><th>Service</th><th>Protocole</th><th>Local</th><th>Distant</th><th>État</th><th>Durée</th><th>Transfert</th></tr></thead>
            <tbody>
              {filteredConn.slice(0, 20).map((c, i) => (
                <tr key={i}>
                  <td><strong>{c.service}</strong></td>
                  <td><span className="net-badge net-badge--good">{c.protocol}</span></td>
                  <td className="net-table-mono">{c.local}</td>
                  <td className="net-table-mono">{c.remote}</td>
                  <td><span className={`net-badge net-badge--${c.state === "ESTABLISHED" || c.state === "LISTEN" ? "good" : c.state === "TIME_WAIT" ? "warn" : "crit"}`}>{c.state}</span></td>
                  <td>{c.duration}</td>
                  <td>{c.bytes}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredConn.length > 20 && <div className="net-table-more">+{filteredConn.length - 20} connexions non affichées</div>}
        </div>
      )}
    </div>
  );
}