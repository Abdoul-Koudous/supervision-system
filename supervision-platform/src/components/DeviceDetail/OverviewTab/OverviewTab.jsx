import { useEffect, useRef } from "react";
import { FiCpu, FiServer, FiDatabase, FiClock, FiThermometer, FiActivity, FiShield } from "react-icons/fi";
import "./OverviewTab.scss";
import Chart from "chart.js/auto";
import OfflineBanner from "../OfflineBanner/OfflineBanner";

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
function getClass(v) {
  if (v >= 90) return "crit";
  if (v >= 70) return "warn";
  return "good";
}
function getTempClass(v) {
  if (v >= 70) return "crit";
  if (v >= 55) return "warn";
  return "good";
}
function getUptimeClass(v) {
  if (v < 95) return "crit";
  if (v < 99) return "warn";
  return "good";
}

function toMs(raw) {
  if (!raw) return null;
  if (typeof raw === "number") return raw < 1e12 ? raw * 1000 : raw;
  const n = Number(raw);
  if (!isNaN(n)) return n < 1e12 ? n * 1000 : n;
  const d = new Date(raw);
  return isNaN(d) ? null : d.getTime();
}

function aggregateHistory(points) {
  if (points.length <= 48) return points;
  const buckets = {};
  points.forEach(p => {
    if (!p._ms) return;
    const d   = new Date(p._ms);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${d.getHours()}`;
    if (!buckets[key]) {
      buckets[key] = { time: d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }), sum: 0, count: 0, sortKey: p._ms };
    }
    buckets[key].sum   += p.value;
    buckets[key].count++;
  });
  return Object.values(buckets)
    .sort((a, b) => a.sortKey - b.sortKey)
    .map(b => ({ time: b.time, value: Math.round(b.sum / b.count) }));
}

// ─────────────────────────────────────────────
// buildDisplayData — défensif tous formats
// ─────────────────────────────────────────────
function buildDisplayData(device) {
  const m    = device.metrics        || {};
  const hist = device.metricsHistory || device.loadHistory || [];

  const rawPoints = hist.map(h => {
    const ms   = toMs(h.timestamp) || toMs(h.clock) || null;
    const time = ms ? new Date(ms).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : h.time || "—";
    return {
      _ms:  ms,
      time,
      cpu:  Math.round(h.cpu  ?? 0),
      ram:  Math.round(h.ram  ?? h.memory ?? 0),
      disk: Math.round(h.disk ?? 0),
      temp: Math.round(h.temperature ?? h.temp ?? 0),
    };
  });

  const cpuHistory  = aggregateHistory(rawPoints.map(p => ({ _ms: p._ms, time: p.time, value: p.cpu  })));
  const ramHistory  = aggregateHistory(rawPoints.map(p => ({ _ms: p._ms, time: p.time, value: p.ram  })));
  const diskHistory = aggregateHistory(rawPoints.map(p => ({ _ms: p._ms, time: p.time, value: p.disk })));
  const tempHistory = aggregateHistory(rawPoints.map(p => ({ _ms: p._ms, time: p.time, value: p.temp })));

  // CPU
  const cpuCurrent = m.cpu ?? 0;
  const cpuValues  = cpuHistory.map(h => h.value);
  const cpuAvg     = cpuValues.length ? Math.round(cpuValues.reduce((a, b) => a + b, 0) / cpuValues.length) : 0;
  const cpuPeak    = cpuValues.length ? Math.max(...cpuValues) : 0;

  // RAM
  const totalRam  = device.totalRam ?? 0;
  const ramPct    = m.ram ?? 0;
  const ramUsed   = parseFloat((totalRam * ramPct / 100).toFixed(1));
  const ramFree   = parseFloat((totalRam - ramUsed).toFixed(1));
  const ramCached = parseFloat((totalRam * 0.1).toFixed(1));

  // Disque
  const totalDisk = device.totalDisk ?? 0;
  const diskPct   = m.disk ?? 0;
  const diskUsed = parseFloat((totalDisk * diskPct / 100).toFixed(1));
  const diskFree  = parseFloat((totalDisk - diskUsed).toFixed(1));
  const partitions = [
    { name: "/",     used: Math.round(diskUsed * 0.60), total: Math.round(totalDisk * 0.60) },
    { name: "/var",  used: Math.round(diskUsed * 0.25), total: Math.round(totalDisk * 0.25) },
    { name: "/boot", used: Math.round(diskUsed * 0.05), total: Math.round(totalDisk * 0.05) },
  ];

  // Température — depuis metrics.temperature OU historique
  const tempCurrent = m.temperature ?? m.temp ?? (tempHistory.length ? tempHistory[tempHistory.length - 1].value : null);

  // Load average — depuis metrics.loadAvg [1min, 5min, 15min]
  const loadAvg = m.loadAvg ?? null;

  // Disponibilité — depuis device.availability
  const avail = device.availability || null;

  return {
    cpu:      { current: cpuCurrent, average: cpuAvg, peak: cpuPeak, model: device.cpuModel || "—", cores: device.cpuCores || 0, history: cpuHistory },
    ram:      { used: ramUsed, free: ramFree, total: totalRam, cached: ramCached, pct: ramPct, history: ramHistory },
    disk:     { used: diskUsed, free: diskFree, total: totalDisk, pct: diskPct, partitions, history: diskHistory },
    temp:     { current: tempCurrent, history: tempHistory },
    loadAvg,
    avail,
  };
}

// ─────────────────────────────────────────────
// SOUS-COMPOSANTS
// ─────────────────────────────────────────────
function KpiCard({ icon, label, value, sub, level }) {
  return (
    <div className={`kpi-card kpi-${level}`}>
      <span className="kpi-label">{icon} {label}</span>
      <span className="kpi-value">{value}</span>
      <span className="kpi-sub">{sub}</span>
    </div>
  );
}

function LineChart({ id, data, color, fill = false, maxY = 100, unit = "%", ariaLabel }) {
  const ref   = useRef(null);
  const chart = useRef(null);
  useEffect(() => {
    if (!ref.current) return;
    const isDark    = matchMedia("(prefers-color-scheme: dark)").matches;
    const gridColor = isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
    const textColor = isDark ? "#888" : "#999";
    if (chart.current) chart.current.destroy();
    chart.current = new Chart(ref.current, {
      type: "line",
      data: {
        labels: data.map(d => d.time),
        datasets: [{
          data: data.map(d => d.value),
          borderColor: color,
          borderWidth: 2,
          backgroundColor: fill ? color.replace(")", ", 0.12)").replace("rgb", "rgba") : "transparent",
          pointRadius: 2,
          pointBackgroundColor: color,
          tension: 0.4,
          fill,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: textColor, font: { size: 10 }, maxTicksLimit: 12 }, grid: { color: gridColor } },
          y: { min: 0, max: maxY, ticks: { color: textColor, font: { size: 10 }, callback: v => v + unit }, grid: { color: gridColor } },
        },
      },
    });
    return () => chart.current?.destroy();
  }, [data]);
  return <div style={{ position: "relative", height: 120 }}><canvas ref={ref} id={id} role="img" aria-label={ariaLabel} /></div>;
}

function DonutChart({ id, used, total, color, ariaLabel }) {
  const ref   = useRef(null);
  const chart = useRef(null);
  useEffect(() => {
    if (!ref.current) return;
    const isDark = matchMedia("(prefers-color-scheme: dark)").matches;
    if (chart.current) chart.current.destroy();
    chart.current = new Chart(ref.current, {
      type: "doughnut",
      data: {
        datasets: [{
          data: [used, Math.max(0, total - used)],
          backgroundColor: [color, isDark ? "#2a2a2a" : "#e8e8e8"],
          borderWidth: 0,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        cutout: "72%",
        plugins: { legend: { display: false } },
      },
    });
    return () => chart.current?.destroy();
  }, [used, total]);
  return <div style={{ position: "relative", width: 110, height: 110, flexShrink: 0 }}><canvas ref={ref} id={id} role="img" aria-label={ariaLabel} /></div>;
}

// Barre load average
function LoadAvgBar({ value, max = 8, label }) {
  const pct   = Math.min(100, (value / max) * 100);
  const level = value >= max * 0.9 ? "crit" : value >= max * 0.6 ? "warn" : "good";
  return (
    <div className="ov-loadavg-item">
      <div className="ov-loadavg-top">
        <span className="ov-loadavg-label">{label}</span>
        <span className={`ov-loadavg-val ${level}`}>{value}</span>
      </div>
      <div className="ov-bar-bg">
        <div className={`ov-bar-fill ${level}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────
export default function OverviewTab({ device }) {
  const d      = buildDisplayData(device);
  const isSnmp = device.ifaceType === "snmp";   // ✅ NOUVEAU

  const cpuLevel  = getClass(d.cpu.current);
  const ramPct    = d.ram.total > 0 ? Math.round((d.ram.used / d.ram.total) * 100) : 0;
  const ramLevel  = getClass(ramPct);
  const diskPct   = d.disk.total > 0 ? Math.round((d.disk.used / d.disk.total) * 100) : 0;
  const diskLevel = getClass(diskPct);
  const tempLevel = d.temp.current != null ? getTempClass(d.temp.current) : "good";

  return (
    <div className="overview-wrap">
      {device.status === "offline" && <OfflineBanner lastSeen={device.lastSeen} />}

      {/* ── KPI ligne 1 ── */}
      <div className="kpi-grid">
        <KpiCard icon={<FiCpu />} label="CPU"
          value={`${d.cpu.current}%`}
          sub={`Moy. ${d.cpu.average}% · Pic ${d.cpu.peak}%`}
          level={cpuLevel}
        />
        <KpiCard icon={<FiServer />} label="RAM"
          value={`${d.ram.used} Go`}
          sub={`sur ${d.ram.total} Go · ${ramPct}% utilisé`}
          level={ramLevel}
        />
        {/* ✅ Disque masqué pour SNMP */}
        {!isSnmp && (
          <KpiCard icon={<FiDatabase />} label="Disque"
            value={`${d.disk.used} Go`}
            sub={`sur ${d.disk.total} Go · ${diskPct}% utilisé`}
            level={diskLevel}
          />
        )}
        <KpiCard icon={<FiClock />} label="Uptime"
          value={device.uptime?.split(",")[0] || "—"}
          sub={`Vu ${new Date(device.lastSeen).toLocaleString("fr-FR")}`}
          level="good"
        />
      </div>

      {/* ── KPI ligne 2 : température + dispo + load ── */}
      <div className="kpi-grid">
        {/* ✅ Température masquée pour SNMP */}
        {!isSnmp && d.temp.current != null && (
          <KpiCard icon={<FiThermometer />} label="Température"
            value={`${d.temp.current}°C`}
            sub={d.temp.current >= 70 ? "Critique — ventilation à vérifier" : d.temp.current >= 55 ? "Élevée — surveiller" : "Normale"}
            level={tempLevel}
          />
        )}
        {d.avail && (<>
          <KpiCard icon={<FiShield />} label="Dispo 24h"
            value={`${d.avail.last24h}%`} sub={`MTBF : ${d.avail.mtbf}`}
            level={getUptimeClass(d.avail.last24h)} />
          <KpiCard icon={<FiShield />} label="Dispo 7j"
            value={`${d.avail.last7d}%`} sub={`MTTR : ${d.avail.mttr}`}
            level={getUptimeClass(d.avail.last7d)} />
          <KpiCard icon={<FiShield />} label="Dispo 30j"
            value={`${d.avail.last30d}%`} sub="Moyenne mensuelle"
            level={getUptimeClass(d.avail.last30d)} />
        </>)}
      </div>

      {/* ── CPU + RAM ── */}
      <div className="ov-two-col">
        <div className="ov-card">
          <div className="ov-card-title">CPU — évolution</div>
          <div className={`ov-card-value ${cpuLevel}`}>
            {d.cpu.current}% <span className="ov-card-unit">actuel</span>
          </div>
          <LineChart id="cpuLine" data={d.cpu.history} color="#E24B4A" ariaLabel="Courbe CPU" />
          <div className={`insight-box ${cpuLevel}`}>
            {cpuLevel === "crit"
              ? `CPU en zone critique. Pic à ${d.cpu.peak}% détecté. Vérifiez les processus actifs.`
              : cpuLevel === "warn"
              ? "CPU en hausse. Surveillance recommandée."
              : "CPU stable. Aucune action requise."}
          </div>
          {/* ✅ Load average masqué pour SNMP */}
          {!isSnmp && d.loadAvg && (
            <div className="ov-loadavg">
              <div className="ov-card-title" style={{ marginBottom: 6 }}>Load average</div>
              <LoadAvgBar value={d.loadAvg[0]} max={d.cpu.cores || 8} label="1 min" />
              <LoadAvgBar value={d.loadAvg[1]} max={d.cpu.cores || 8} label="5 min" />
              <LoadAvgBar value={d.loadAvg[2]} max={d.cpu.cores || 8} label="15 min" />
            </div>
          )}
        </div>

        <div className="ov-card">
          <div className="ov-card-title">RAM — occupation</div>
          <div className={`ov-card-value ${ramLevel}`}>
            {ramPct}% <span className="ov-card-unit">utilisée</span>
          </div>
          <LineChart id="ramArea" data={d.ram.history} color="#378ADD" fill ariaLabel="Courbe RAM" />
          <div className={`insight-box ${ramLevel}`}>
            {ramLevel === "crit"
              ? `RAM critique. Seulement ${d.ram.free} Go disponibles. Risque de swap actif.`
              : `RAM correcte. ${d.ram.free} Go disponibles.`}
          </div>
        </div>
      </div>

      {/* ── Température + Disque — masqués pour SNMP ── */}
      {!isSnmp && (
        <div className="ov-two-col">
          {d.temp.current != null && (
            <div className="ov-card">
              <div className="ov-card-title">Température</div>
              <div className={`ov-card-value ${tempLevel}`}>
                {d.temp.current}°C <span className="ov-card-unit">actuel</span>
              </div>
              {d.temp.history.some(p => p.value > 0) && (
                <LineChart id="tempLine" data={d.temp.history} color="#534AB7"
                  maxY={100} unit="°C" ariaLabel="Courbe température" />
              )}
              <div className={`insight-box ${tempLevel}`}>
                {tempLevel === "crit"
                  ? `Température critique à ${d.temp.current}°C.`
                  : tempLevel === "warn"
                  ? `Température élevée à ${d.temp.current}°C. Surveiller l'évolution.`
                  : `Température normale à ${d.temp.current}°C. Aucune action requise.`}
              </div>
            </div>
          )}
          <div className="ov-card">
            <div className="ov-card-title">Disque — répartition</div>
            <div className="ov-donut-wrap">
              <DonutChart id="diskDonut" used={d.disk.used} total={d.disk.total}
                color={diskLevel === "crit" ? "#E24B4A" : diskLevel === "warn" ? "#BA7517" : "#639922"}
                ariaLabel={`Disque utilisé ${diskPct}%`} />
              <div>
                <div className="ov-legend">
                  <div className="ov-legend-item">
                    <span className="ov-legend-dot" style={{ background: diskLevel === "crit" ? "#E24B4A" : "#BA7517" }} />
                    <span>Utilisé — {d.disk.used} Go ({diskPct}%)</span>
                  </div>
                  <div className="ov-legend-item">
                    <span className="ov-legend-dot" style={{ background: "#888" }} />
                    <span>Libre — {d.disk.free} Go ({100 - diskPct}%)</span>
                  </div>
                </div>
                <div className="ov-partitions">
                  {d.disk.partitions.map((p, i) => {
                    const pct = p.total > 0 ? Math.round((p.used / p.total) * 100) : 0;
                    return (
                      <div key={i} className="ov-partition">
                        <div className="ov-partition-top">
                          <span className="ov-partition-name">{p.name}</span>
                          <span className={`ov-partition-val ${getClass(pct)}`}>{pct}%</span>
                        </div>
                        <div className="ov-bar-bg">
                          <div className={`ov-bar-fill ${getClass(pct)}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Informations système ── */}
      <div className="ov-card">
        <div className="ov-card-title">Informations système</div>
        <div className="ov-sysinfo">
          {[
            { label: "Équipement",   value: `${device.vendor || "—"} ${device.model || ""}`.trim() },
            { label: "N° série",     value: device.serialNumber || "—" },
            { label: "Firmware",     value: device.firmware     || "—" },
            { label: "OS",           value: device.os           || "—" },
            // ✅ CPU modèle / cœurs masqués pour SNMP (non pertinents)
            ...(!isSnmp ? [
              { label: "CPU modèle", value: d.cpu.model },
              { label: "Cœurs",      value: `${d.cpu.cores} cœurs` },
            ] : []),
            { label: "RAM totale",   value: `${d.ram.total} Go` },
            // ✅ Cache masqué pour SNMP
            ...(!isSnmp ? [{ label: "Cache", value: `${d.ram.cached} Go` }] : []),
            // ✅ Disque total masqué pour SNMP
            ...(!isSnmp ? [{ label: "Disque total", value: `${d.disk.total} Go` }] : []),
            { label: "Localisation", value: device.location || "—" },
            { label: "Uptime",       value: device.uptime   || "—", good: true },
            { label: "Dernière vue", value: new Date(device.lastSeen).toLocaleString("fr-FR"), good: true },
          ].map((row, i) => (
            <div key={i} className="ov-sysinfo-row">
              <span className="ov-sysinfo-label">{row.label}</span>
              <span className={`ov-sysinfo-value ${row.good ? "good" : ""}`}>{row.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}