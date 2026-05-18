import { useEffect, useRef } from "react";
import Chart from "chart.js/auto";
import "./HistoryTab.scss";
import OfflineBanner from "../OfflineBanner/OfflineBanner";

function LoadChart({ data }) {
  const ref = useRef(null);
  const chart = useRef(null);

  useEffect(() => {
    if (!ref.current) return;
    const isDark = matchMedia("(prefers-color-scheme: dark)").matches;
    const grid = isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
    const tc   = isDark ? "#888" : "#999";
    if (chart.current) chart.current.destroy();
    chart.current = new Chart(ref.current, {
      type: "line",
      data: {
        labels: data.map(d => d.day),
        datasets: [
          {
            label: "CPU",
            data: data.map(d => d.cpu),
            borderColor: "#E24B4A",
            backgroundColor: "rgba(226,75,74,0.08)",
            borderWidth: 2,
            pointRadius: 4,
            pointBackgroundColor: "#E24B4A",
            tension: 0.4,
            fill: true,
          },
          {
            label: "RAM",
            data: data.map(d => d.ram),
            borderColor: "#378ADD",
            backgroundColor: "rgba(55,138,221,0.08)",
            borderWidth: 2,
            pointRadius: 4,
            pointBackgroundColor: "#378ADD",
            tension: 0.4,
            fill: true,
          },
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { labels: { color: tc, font: { size: 11 }, boxWidth: 12 } } },
        scales: {
          x: { ticks: { color: tc, font: { size: 11 } }, grid: { color: grid } },
          y: { min: 0, max: 100, ticks: { color: tc, font: { size: 11 }, callback: v => v + "%" }, grid: { color: grid } }
        }
      }
    });
    return () => chart.current?.destroy();
  }, [data]);

  return (
    <div style={{ position: "relative", height: 180 }}>
      <canvas ref={ref} role="img" aria-label="Charge CPU et RAM sur 7 jours" />
    </div>
  );
}

function getRecommendations(device) {
  const avgCpu = Math.round(device.loadHistory.reduce((s, d) => s + d.cpu, 0) / device.loadHistory.length);
  const avgRam = Math.round(device.loadHistory.reduce((s, d) => s + d.ram, 0) / device.loadHistory.length);
  const recs = [];

  if (avgCpu >= 70) recs.push({ level: "crit", title: "CPU critique", text: `Charge moyenne ${avgCpu}% sur 7j. Vérifier les processus et envisager un scale-up.` });
  else if (avgCpu >= 50) recs.push({ level: "warn", title: "CPU élevé", text: `Charge moyenne ${avgCpu}% sur 7j. À surveiller.` });
  else recs.push({ level: "good", title: "CPU stable", text: `Charge moyenne ${avgCpu}% — aucune action requise.` });

  if (avgRam >= 80) recs.push({ level: "crit", title: "RAM critique", text: `RAM moyenne ${avgRam}% — risque de swap. Augmenter la capacité.` });
  else if (avgRam >= 60) recs.push({ level: "warn", title: "RAM sous tension", text: `RAM moyenne ${avgRam}% — libérer de la mémoire si possible.` });
  else recs.push({ level: "good", title: "RAM stable", text: `RAM moyenne ${avgRam}% — aucune action requise.` });

  recs.push({ level: "good", title: "Réseau stable", text: "Aucune anomalie réseau détectée cette semaine." });

  return recs;
}

const levelColor = { crit: "#E24B4A", warn: "#BA7517", good: "#639922" };
const levelBg    = { crit: "rgba(239,68,68,0.05)", warn: "rgba(245,158,11,0.05)", good: "rgba(34,197,94,0.05)" };

export default function HistoryTab({ device }) {
  const { incidents, loadHistory } = device;

  const avgCpu  = Math.round(loadHistory.reduce((s, d) => s + d.cpu, 0) / loadHistory.length);
  const avgRam  = Math.round(loadHistory.reduce((s, d) => s + d.ram, 0) / loadHistory.length);
  const peakCpu = Math.max(...loadHistory.map(d => d.cpu));
  const peakDay = loadHistory.find(d => d.cpu === peakCpu)?.day;
  const critCount = incidents.filter(i => i.level === "critical").length;
  const recommendations = getRecommendations(device);

  const cpuTrend = loadHistory[loadHistory.length - 1].cpu > loadHistory[0].cpu ? "haussière" : "baissière";

  return (
    <div className="history-wrap">
      {device.status === "offline" && <OfflineBanner lastSeen={device.lastSeen} />}

      {/* KPI */}
      <div className="hist-kpi-grid">
        <div className="hist-kpi-card">
          <span className="hist-kpi-label">Incidents (7j)</span>
          <span className={`hist-kpi-value ${critCount > 0 ? "crit" : "good"}`}>{incidents.length}</span>
          <span className="hist-kpi-sub">Dont {critCount} critique{critCount > 1 ? "s" : ""}</span>
        </div>
        <div className="hist-kpi-card">
          <span className="hist-kpi-label">CPU moyen (7j)</span>
          <span className={`hist-kpi-value ${avgCpu >= 70 ? "crit" : avgCpu >= 50 ? "warn" : "good"}`}>{avgCpu}%</span>
          <span className="hist-kpi-sub">Tendance {cpuTrend}</span>
        </div>
        <div className="hist-kpi-card">
          <span className="hist-kpi-label">RAM moyenne (7j)</span>
          <span className={`hist-kpi-value ${avgRam >= 80 ? "crit" : avgRam >= 60 ? "warn" : "good"}`}>{avgRam}%</span>
          <span className="hist-kpi-sub">Stable cette semaine</span>
        </div>
        <div className="hist-kpi-card">
          <span className="hist-kpi-label">Pic CPU (7j)</span>
          <span className={`hist-kpi-value ${peakCpu >= 90 ? "crit" : peakCpu >= 70 ? "warn" : "good"}`}>{peakCpu}%</span>
          <span className="hist-kpi-sub">Atteint {peakDay}</span>
        </div>
      </div>

      {/* LOAD CHART */}
      <div className="hist-card">
        <div className="hist-card-title">Charge système — 7 derniers jours</div>
        <div className="hist-card-desc">
          Évolution de la charge CPU et RAM sur la semaine. Permet d'identifier les tendances et d'anticiper les saturations futures.
        </div>
        <LoadChart data={loadHistory} />
        <div className={`hist-insight ${avgCpu >= 70 ? "crit" : "warn"}`}>
          CPU en tendance {cpuTrend} depuis le début de la semaine. {avgCpu >= 70 ? "Risque de saturation — intervention recommandée." : "À surveiller de près."}
        </div>
      </div>

      {/* INCIDENTS + RECOMMANDATIONS */}
      <div className="hist-two-col">

        <div className="hist-card">
          <div className="hist-card-title">Incidents récents</div>
          <div className="hist-card-desc">
            Historique des événements détectés. Les incidents critiques nécessitent une intervention rapide.
          </div>
          <div className="incident-list">
            {incidents.map((inc, i) => (
              <div key={i} className="incident-row">
                <span className={`inc-dot dot-${inc.level}`} />
                <div className="inc-body">
                  <span className="inc-title">{inc.title}</span>
                  <span className="inc-time">{inc.time}</span>
                </div>
                <span className={`inc-badge badge-${inc.level}`}>
                  {inc.level === "critical" ? "Critique" : "Warning"}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="hist-card">
          <div className="hist-card-title">Analyse & recommandations</div>
          <div className="hist-card-desc">
            Synthèse automatique basée sur les métriques de la semaine.
          </div>
          <div className="recs-list">
            {recommendations.map((rec, i) => (
              <div key={i} className="rec-item" style={{
                borderLeftColor: levelColor[rec.level],
                background: levelBg[rec.level],
              }}>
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