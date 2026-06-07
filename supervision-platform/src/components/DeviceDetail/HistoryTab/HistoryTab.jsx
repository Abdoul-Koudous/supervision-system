import { useEffect, useRef } from "react";
import Chart from "chart.js/auto";
import "./HistoryTab.scss";
import OfflineBanner from "../OfflineBanner/OfflineBanner";

// ─────────────────────────────────────────────
// HELPERS (inchangés)
// ─────────────────────────────────────────────
function toMs(raw) {
  if (!raw) return null;
  if (typeof raw === "number") return raw < 1e12 ? raw * 1000 : raw;
  const n = Number(raw);
  if (!isNaN(n)) return n < 1e12 ? n * 1000 : n;
  const d = new Date(raw);
  return isNaN(d) ? null : d.getTime();
}

function formatTimestamp(raw, isShortRange = false) {
  const ms = toMs(raw);
  if (!ms) return null;
  const d = new Date(ms);
  if (isNaN(d)) return null;
  if (isShortRange) return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  return d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" });
}

function formatRelative(raw) {
  if (!raw) return null;
  const ms = typeof raw === "number" && raw < 1e12 ? raw * 1000 : Number(raw);
  const d = new Date(ms);
  if (isNaN(d)) return String(raw);
  const diff = Math.floor((Date.now() - d) / 1000);
  if (diff < 3600)  return `Il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `Il y a ${Math.floor(diff / 3600)}h`;
  return `Il y a ${Math.floor(diff / 86400)}j`;
}

function normalizeSeverity(raw) {
  if (!raw && raw !== 0) return "warning";
  if (typeof raw === "number" || /^\d$/.test(String(raw))) {
    const n = parseInt(raw);
    if (n >= 4) return "critical";
    if (n >= 2) return "warning";
    return "good";
  }
  const s = String(raw).toLowerCase();
  if (["critical", "disaster", "high"].includes(s)) return "critical";
  if (["warning", "average"].includes(s))           return "warning";
  if (["info", "information", "good"].includes(s))  return "good";
  return "warning";
}

function aggregateByHour(points) {
  if (points.length <= 48) return points;
  const isShortRange = points.length <= 300;
  const buckets = {};
  points.forEach(p => {
    const ms = p._rawTs;
    if (!ms) return;
    const d = new Date(ms);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${d.getHours()}`;
    if (!buckets[key]) {
      buckets[key] = {
        day: isShortRange
          ? d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
          : d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" }),
        cpuSum: 0, ramSum: 0, diskSum: 0, tempSum: 0, count: 0,
        sortKey: ms,
      };
    }
    buckets[key].cpuSum  += p.cpu;
    buckets[key].ramSum  += p.ram;
    buckets[key].diskSum += p.disk  || 0;
    buckets[key].tempSum += p.temp  || 0;
    buckets[key].count++;
  });

  return Object.values(buckets)
    .sort((a, b) => a.sortKey - b.sortKey)
    .map(b => ({
      day:  b.day,
      cpu:  parseFloat((b.cpuSum  / b.count).toFixed(1)),
      ram:  parseFloat((b.ramSum  / b.count).toFixed(1)),
      disk: parseFloat((b.diskSum / b.count).toFixed(1)),
      temp: parseFloat((b.tempSum / b.count).toFixed(1)),
    }));
}

// ─────────────────────────────────────────────
// buildHistoryData — enrichi avec disk + temp
// ─────────────────────────────────────────────
function buildHistoryData(device) {
  const raw = device.metricsHistory || device.loadHistory || [];
  const isShortRange = raw.length <= 300;

  const points = raw.map(d => {
    const rawTs = toMs(d.timestamp) || toMs(d.clock) || null;
    return {
      _rawTs: rawTs,
      day:  d.day
         || formatTimestamp(d.timestamp, isShortRange)
         || formatTimestamp(d.clock,     isShortRange)
         || "—",
      cpu:  parseFloat(d.cpu    ?? d.value ?? 0),
      ram:  parseFloat(d.ram    ?? d.memory ?? 0),
      disk: parseFloat(d.disk   ?? 0),            // ✅ nouveau
      temp: parseFloat(d.temperature ?? 0),        // ✅ nouveau
    };
  });

  const history = aggregateByHour(points);

  const rawInc = device.incidents || [];
  const incidents = rawInc.map(i => ({
    title: i.title || i.type || i.name || i.description || "Incident",
    time:  i.time  || formatRelative(i.timestamp) || formatRelative(i.clock) || "—",
    level: i.level || normalizeSeverity(i.severity) || normalizeSeverity(i.priority) || "warning",
    status: i.status || "active",
  }));

  // Disponibilité depuis device.availability (simulateur)
  const avail = device.availability || null;

  return { history, incidents, avail };
}

// ─────────────────────────────────────────────
// RECOMMANDATIONS (inchangées)
// ─────────────────────────────────────────────
function getRecommendations(history) {
  if (!history.length) return [];
  const avgCpu  = Math.round(history.reduce((s, d) => s + d.cpu,  0) / history.length);
  const avgRam  = Math.round(history.reduce((s, d) => s + d.ram,  0) / history.length);
  const avgDisk = Math.round(history.reduce((s, d) => s + d.disk, 0) / history.length);
  const avgTemp = Math.round(history.reduce((s, d) => s + d.temp, 0) / history.length);
  const recs = [];

  if (avgCpu >= 70)      recs.push({ level: "crit", title: "CPU critique",       text: `Charge moyenne ${avgCpu}% sur la période. Vérifier les processus et envisager un scale-up.` });
  else if (avgCpu >= 50) recs.push({ level: "warn", title: "CPU élevé",          text: `Charge moyenne ${avgCpu}% sur la période. À surveiller.` });
  else                   recs.push({ level: "good", title: "CPU stable",          text: `Charge moyenne ${avgCpu}% — aucune action requise.` });

  if (avgRam >= 80)      recs.push({ level: "crit", title: "RAM critique",        text: `RAM moyenne ${avgRam}% — risque de swap. Augmenter la capacité.` });
  else if (avgRam >= 60) recs.push({ level: "warn", title: "RAM sous tension",    text: `RAM moyenne ${avgRam}% — libérer de la mémoire si possible.` });
  else                   recs.push({ level: "good", title: "RAM stable",          text: `RAM moyenne ${avgRam}% — aucune action requise.` });

  if (avgDisk >= 85)     recs.push({ level: "crit", title: "Disque critique",     text: `Occupation disque moyenne ${avgDisk}%. Nettoyage ou extension nécessaire.` });
  else if (avgDisk >= 70)recs.push({ level: "warn", title: "Disque élevé",        text: `Occupation disque moyenne ${avgDisk}%. À surveiller.` });

  if (avgTemp >= 70)     recs.push({ level: "crit", title: "Température critique",text: `Température moyenne ${avgTemp}°C. Vérifier le refroidissement.` });
  else if (avgTemp >= 55)recs.push({ level: "warn", title: "Température élevée",  text: `Température moyenne ${avgTemp}°C. Surveillance recommandée.` });
  else if (avgTemp > 0)  recs.push({ level: "good", title: "Température normale", text: `Température moyenne ${avgTemp}°C — aucune action requise.` });

  return recs;
}

const levelColor = { crit: "#E24B4A", warn: "#BA7517", good: "#639922" };
const levelBg    = { crit: "rgba(239,68,68,0.05)", warn: "rgba(245,158,11,0.05)", good: "rgba(34,197,94,0.05)" };

// ─────────────────────────────────────────────
// CHARTS
// ─────────────────────────────────────────────
function LoadChart({ data }) {
  const ref   = useRef(null);
  const chart = useRef(null);
  useEffect(() => {
    if (!ref.current || !data.length) return;
    const isDark = matchMedia("(prefers-color-scheme: dark)").matches;
    const grid = isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
    const tc   = isDark ? "#888" : "#999";
    if (chart.current) chart.current.destroy();
    chart.current = new Chart(ref.current, {
      type: "line",
      data: {
        labels: data.map(d => d.day),
        datasets: [
          { label: "CPU", data: data.map(d => d.cpu), borderColor: "#E24B4A", backgroundColor: "rgba(226,75,74,0.08)",  borderWidth: 2, pointRadius: 2, tension: 0.4, fill: true },
          { label: "RAM", data: data.map(d => d.ram), borderColor: "#378ADD", backgroundColor: "rgba(55,138,221,0.08)", borderWidth: 2, pointRadius: 2, tension: 0.4, fill: true },
        ],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { labels: { color: tc, font: { size: 11 }, boxWidth: 12 } } },
        scales: {
          x: { ticks: { color: tc, font: { size: 11 }, maxTicksLimit: 12 }, grid: { color: grid } },
          y: { min: 0, max: 100, ticks: { color: tc, font: { size: 11 }, callback: v => v + "%" }, grid: { color: grid } },
        },
      },
    });
    return () => chart.current?.destroy();
  }, [data]);
  return <div style={{ position: "relative", height: 180 }}><canvas ref={ref} role="img" aria-label="Charge CPU et RAM" /></div>;
}

// ✅ NOUVEAU — courbe disque
function DiskChart({ data }) {
  const ref   = useRef(null);
  const chart = useRef(null);
  useEffect(() => {
    if (!ref.current || !data.length) return;
    const isDark = matchMedia("(prefers-color-scheme: dark)").matches;
    const grid = isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
    const tc   = isDark ? "#888" : "#999";
    if (chart.current) chart.current.destroy();
    chart.current = new Chart(ref.current, {
      type: "line",
      data: {
        labels: data.map(d => d.day),
        datasets: [{
          label: "Disque",
          data: data.map(d => d.disk),
          borderColor: "#BA7517",
          backgroundColor: "rgba(186,117,23,0.1)",
          borderWidth: 2, pointRadius: 2, tension: 0.4, fill: true,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: tc, font: { size: 11 }, maxTicksLimit: 12 }, grid: { color: grid } },
          y: { min: 0, max: 100, ticks: { color: tc, font: { size: 11 }, callback: v => v + "%" }, grid: { color: grid } },
        },
      },
    });
    return () => chart.current?.destroy();
  }, [data]);
  return <div style={{ position: "relative", height: 140 }}><canvas ref={ref} role="img" aria-label="Occupation disque" /></div>;
}

// ✅ NOUVEAU — courbe température
function TempChart({ data }) {
  const ref   = useRef(null);
  const chart = useRef(null);
  useEffect(() => {
    if (!ref.current || !data.length) return;
    const isDark = matchMedia("(prefers-color-scheme: dark)").matches;
    const grid = isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
    const tc   = isDark ? "#888" : "#999";
    if (chart.current) chart.current.destroy();
    chart.current = new Chart(ref.current, {
      type: "line",
      data: {
        labels: data.map(d => d.day),
        datasets: [{
          label: "Température",
          data: data.map(d => d.temp),
          borderColor: "#534AB7",
          backgroundColor: "rgba(83,74,183,0.08)",
          borderWidth: 2, pointRadius: 2,
          pointBackgroundColor: data.map(d => d.temp >= 70 ? "#E24B4A" : d.temp >= 55 ? "#BA7517" : "#534AB7"),
          tension: 0.4, fill: true,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: tc, font: { size: 11 }, maxTicksLimit: 12 }, grid: { color: grid } },
          y: { ticks: { color: tc, font: { size: 11 }, callback: v => v + "°C" }, grid: { color: grid } },
        },
      },
    });
    return () => chart.current?.destroy();
  }, [data]);
  return <div style={{ position: "relative", height: 140 }}><canvas ref={ref} role="img" aria-label="Température" /></div>;
}

// ✅ NOUVEAU — bloc disponibilité
function AvailabilityBlock({ avail }) {
  if (!avail) return null;

  const uptimeClass = (v) => v >= 99.5 ? "good" : v >= 98 ? "warn" : "crit";

  return (
    <div className="hist-card">
      <div className="hist-card-title">Disponibilité</div>
      <div className="hist-card-desc">
        Taux de disponibilité de l'équipement sur différentes périodes. MTBF = durée moyenne entre pannes, MTTR = durée moyenne de récupération.
      </div>

      <div className="avail-grid">
        <div className="avail-kpi">
          <span className="avail-label">Dernières 24h</span>
          <span className={`avail-value ${uptimeClass(avail.last24h)}`}>{avail.last24h}%</span>
        </div>
        <div className="avail-kpi">
          <span className="avail-label">7 derniers jours</span>
          <span className={`avail-value ${uptimeClass(avail.last7d)}`}>{avail.last7d}%</span>
        </div>
        <div className="avail-kpi">
          <span className="avail-label">30 derniers jours</span>
          <span className={`avail-value ${uptimeClass(avail.last30d)}`}>{avail.last30d}%</span>
        </div>
        <div className="avail-kpi">
          <span className="avail-label">MTBF</span>
          <span className="avail-value good">{avail.mtbf}</span>
        </div>
        <div className="avail-kpi">
          <span className="avail-label">MTTR</span>
          <span className={`avail-value ${avail.mttr?.includes("30") ? "warn" : "good"}`}>{avail.mttr}</span>
        </div>
      </div>

      {/* Barre de disponibilité 30j */}
      {avail.dailyStats?.length > 0 && (
        <div className="avail-bars">
          <div className="avail-bars-label">Disponibilité quotidienne (30 jours)</div>
          <div className="avail-bars-row">
            {avail.dailyStats.map((day, i) => (
              <div
                key={i}
                className={`avail-bar ${day.uptime >= 99 ? "bar-good" : day.uptime >= 95 ? "bar-warn" : "bar-crit"}`}
                title={`${day.date} — ${day.uptime}%`}
              />
            ))}
          </div>
          <div className="avail-bars-legend">
            <span className="bar-good-dot" /> Bonne
            <span className="bar-warn-dot" /> Dégradée
            <span className="bar-crit-dot" /> Indisponible
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────
export default function HistoryTab({ device }) {
  const { history, incidents, avail } = buildHistoryData(device);
  const isSnmp = device.ifaceType === "snmp";

  if (!history.length) {
    return (
      <div className="history-wrap">
        {device.status === "offline" && <OfflineBanner lastSeen={device.lastSeen} />}
        <div className="hist-empty">Aucune donnée historique disponible.</div>
      </div>
    );
  }

  const avgCpu  = Math.round(history.reduce((s, d) => s + d.cpu,  0) / history.length);
  const avgRam  = Math.round(history.reduce((s, d) => s + d.ram,  0) / history.length);
  const avgTemp = Math.round(history.reduce((s, d) => s + d.temp, 0) / history.length);
  const peakCpu = Math.max(...history.map(d => d.cpu));
  const peakDay = history.find(d => d.cpu === peakCpu)?.day || "—";

  const critCount = incidents.filter(i => i.level === "critical").length;
  const cpuTrend  = history[history.length - 1]?.cpu > history[0]?.cpu ? "haussière" : "baissière";

  const recommendations = getRecommendations(history);

  // Afficher disque et temp seulement si données non nulles
  const hasDisk = !isSnmp && history.some(d => d.disk > 0);   
  const hasTemp = !isSnmp && history.some(d => d.temp > 0);

  return (
    <div className="history-wrap">
      {device.status === "offline" && <OfflineBanner lastSeen={device.lastSeen} />}

      {/* KPI — enrichi avec temp */}
      <div className="hist-kpi-grid">
        <div className="hist-kpi-card">
          <span className="hist-kpi-label">Incidents</span>
          <span className={`hist-kpi-value ${critCount > 0 ? "crit" : "good"}`}>{incidents.length}</span>
          <span className="hist-kpi-sub">Dont {critCount} critique{critCount > 1 ? "s" : ""}</span>
        </div>
        <div className="hist-kpi-card">
          <span className="hist-kpi-label">CPU moyen</span>
          <span className={`hist-kpi-value ${avgCpu >= 70 ? "crit" : avgCpu >= 50 ? "warn" : "good"}`}>{avgCpu}%</span>
          <span className="hist-kpi-sub">Tendance {cpuTrend}</span>
        </div>
        <div className="hist-kpi-card">
          <span className="hist-kpi-label">RAM moyenne</span>
          <span className={`hist-kpi-value ${avgRam >= 80 ? "crit" : avgRam >= 60 ? "warn" : "good"}`}>{avgRam}%</span>
          <span className="hist-kpi-sub">Stable sur la période</span>
        </div>
        <div className="hist-kpi-card">
          <span className="hist-kpi-label">Pic CPU</span>
          <span className={`hist-kpi-value ${peakCpu >= 90 ? "crit" : peakCpu >= 70 ? "warn" : "good"}`}>{peakCpu}%</span>
          <span className="hist-kpi-sub">Atteint {peakDay}</span>
        </div>
        {hasTemp && (
          <div className="hist-kpi-card">
            <span className="hist-kpi-label">Temp. moyenne</span>
            <span className={`hist-kpi-value ${avgTemp >= 70 ? "crit" : avgTemp >= 55 ? "warn" : "good"}`}>{avgTemp}°C</span>
            <span className="hist-kpi-sub">Sur la période</span>
          </div>
        )}
      </div>

      {/* DISPONIBILITÉ ✅ */}
      <AvailabilityBlock avail={avail} />

      {/* CHART CPU + RAM (inchangé) */}
      <div className="hist-card">
        <div className="hist-card-title">Charge système — CPU & RAM</div>
        <div className="hist-card-desc">
          Évolution de la charge CPU et RAM. Permet d'identifier les tendances et d'anticiper les saturations.
        </div>
        <LoadChart data={history} />
        <div className={`hist-insight ${avgCpu >= 70 ? "crit" : "warn"}`}>
          CPU en tendance {cpuTrend}.{" "}
          {avgCpu >= 70 ? "Risque de saturation — intervention recommandée." : "À surveiller de près."}
        </div>
      </div>

      {/* DISQUE + TEMPÉRATURE ✅ — côte à côte si les deux dispo */}
      {(hasDisk || hasTemp) && (
        <div className="hist-two-col">
          {hasDisk && (
            <div className="hist-card">
              <div className="hist-card-title">Occupation disque</div>
              <div className="hist-card-desc">Évolution de l'espace disque utilisé sur la période.</div>
              <DiskChart data={history} />
            </div>
          )}
          {hasTemp && (
            <div className="hist-card">
              <div className="hist-card-title">Température</div>
              <div className="hist-card-desc">Évolution thermique. Les points rouges indiquent des pics critiques (≥70°C).</div>
              <TempChart data={history} />
            </div>
          )}
        </div>
      )}

      {/* INCIDENTS + RECOMMANDATIONS (inchangés) */}
      <div className="hist-two-col">
        <div className="hist-card">
          <div className="hist-card-title">Incidents récents</div>
          <div className="hist-card-desc">
            Historique des événements détectés. Les incidents critiques nécessitent une intervention rapide.
          </div>
          {incidents.length === 0 ? (
            <div className="hist-insight good">Aucun incident sur la période.</div>
          ) : (
            <div className="incident-list">
              {incidents.map((inc, i) => (
                <div key={i} className="incident-row">
                  <span className={`inc-dot dot-${inc.level}`} />
                  <div className="inc-body">
                    <span className="inc-title">{inc.title}</span>
                    <span className="inc-time">{inc.time}</span>
                  </div>
                  <span className={`inc-badge badge-${inc.level}`}>
                    {inc.level === "critical" ? "Critique" : inc.level === "good" ? "Info" : "Warning"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="hist-card">
          <div className="hist-card-title">Analyse & recommandations</div>
          <div className="hist-card-desc">Synthèse automatique basée sur les métriques de la période.</div>
          <div className="recs-list">
            {recommendations.map((rec, i) => (
              <div key={i} className="rec-item" style={{ borderLeftColor: levelColor[rec.level], background: levelBg[rec.level] }}>
                <strong style={{ color: levelColor[rec.level] }}>{rec.title}</strong>
                <span className="rec-text">{rec.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}