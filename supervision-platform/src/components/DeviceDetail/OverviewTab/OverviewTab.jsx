import { useEffect, useRef } from "react";
import { FiCpu, FiServer, FiDatabase, FiClock } from "react-icons/fi";
import "./OverviewTab.scss";
import Chart from "chart.js/auto";
import OfflineBanner from "../OfflineBanner/OfflineBanner";

function getClass(v) {
  if (v >= 90) return "crit";
  if (v >= 70) return "warn";
  return "good";
}

function KpiCard({ icon, label, value, sub, level }) {
  return (
    <div className={`kpi-card kpi-${level}`}>
      <span className="kpi-label">{icon} {label}</span>
      <span className="kpi-value">{value}</span>
      <span className="kpi-sub">{sub}</span>
    </div>
  );
}

function LineChart({ id, data, color, fill = false, ariaLabel }) {
  const ref = useRef(null);
  const chart = useRef(null);

  useEffect(() => {
    if (!ref.current) return;
    const isDark = matchMedia("(prefers-color-scheme: dark)").matches;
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
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: textColor, font: { size: 10 } }, grid: { color: gridColor } },
          y: { min: 0, max: 100, ticks: { color: textColor, font: { size: 10 }, callback: v => v + "%" }, grid: { color: gridColor } }
        }
      }
    });
    return () => chart.current?.destroy();
  }, [data]);

  return (
    <div style={{ position: "relative", height: 120 }}>
      <canvas ref={ref} id={id} role="img" aria-label={ariaLabel} />
    </div>
  );
}

function DonutChart({ id, used, total, color, ariaLabel }) {
  const ref = useRef(null);
  const chart = useRef(null);

  useEffect(() => {
    if (!ref.current) return;
    const isDark = matchMedia("(prefers-color-scheme: dark)").matches;
    if (chart.current) chart.current.destroy();
    chart.current = new Chart(ref.current, {
      type: "doughnut",
      data: {
        datasets: [{
          data: [used, total - used],
          backgroundColor: [color, isDark ? "#2a2a2a" : "#e8e8e8"],
          borderWidth: 0,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "72%",
        plugins: { legend: { display: false } }
      }
    });
    return () => chart.current?.destroy();
  }, [used, total]);

  return (
    <div style={{ position: "relative", width: 110, height: 110, flexShrink: 0 }}>
      <canvas ref={ref} id={id} role="img" aria-label={ariaLabel} />
    </div>
  );
}

export default function OverviewTab({ device }) {
  const cpuLevel  = getClass(device.cpu.current);
  const ramPct    = Math.round((device.ram.used / device.ram.total) * 100);
  const ramLevel  = getClass(ramPct);
  const diskPct   = Math.round((device.disk.used / device.disk.total) * 100);
  const diskLevel = getClass(diskPct);

  return (
    <div className="overview-wrap">
       {device.status === "offline" && <OfflineBanner lastSeen={device.lastSeen} />}

      {/* KPI */}
      <div className="kpi-grid">
        <KpiCard icon={<FiCpu />}      label="CPU"    value={`${device.cpu.current}%`}        sub={`Moy. ${device.cpu.average}% · Pic ${device.cpu.peak}%`}                        level={cpuLevel}  />
        <KpiCard icon={<FiServer />}   label="RAM"    value={`${device.ram.used} Go`}          sub={`sur ${device.ram.total} Go · ${ramPct}% utilisé`}                              level={ramLevel}  />
        <KpiCard icon={<FiDatabase />} label="Disque" value={`${device.disk.used} Go`}         sub={`sur ${device.disk.total} Go · ${diskPct}% utilisé`}                            level={diskLevel} />
        <KpiCard icon={<FiClock />}    label="Uptime" value={device.uptime.split(",")[0]}      sub={`Vu ${device.lastSeen}`}                                                         level="good"      />
      </div>

      {/* GRAPHS CPU + RAM */}
      <div className="ov-two-col">

        <div className="ov-card">
          <div className="ov-card-title">CPU — évolution</div>
          <div className={`ov-card-value ${cpuLevel}`}>
            {device.cpu.current}% <span className="ov-card-unit">actuel</span>
          </div>
          <LineChart
            id="cpuLine"
            data={device.cpu.history}
            color="#E24B4A"
            fill={false}
            ariaLabel="Courbe d'utilisation CPU sur 40 minutes"
          />
          <div className={`insight-box ${cpuLevel}`}>
            {cpuLevel === "crit"
              ? `CPU en zone critique. Pic à ${device.cpu.peak}% détecté. Vérifiez les processus actifs.`
              : cpuLevel === "warn"
              ? `CPU en hausse. Surveillance recommandée.`
              : `CPU stable. Aucune action requise.`}
          </div>
        </div>

        <div className="ov-card">
          <div className="ov-card-title">RAM — occupation</div>
          <div className={`ov-card-value ${ramLevel}`}>
            {ramPct}% <span className="ov-card-unit">utilisée</span>
          </div>
          <LineChart
            id="ramArea"
            data={device.ram.history}
            color="#E24B4A"
            fill={true}
            ariaLabel="Courbe d'occupation RAM sur 40 minutes"
          />
          <div className={`insight-box ${ramLevel}`}>
            {ramLevel === "crit"
              ? `RAM critique. Seulement ${device.ram.free} Go disponibles. Risque de swap actif.`
              : `RAM correcte. ${device.ram.free} Go disponibles.`}
          </div>
        </div>

      </div>

      {/* DISK + INFOS SYSTÈME */}
      <div className="ov-two-col">

        <div className="ov-card">
          <div className="ov-card-title">Disque — répartition</div>
          <div className="ov-donut-wrap">
            <DonutChart
              id="diskDonut"
              used={device.disk.used}
              total={device.disk.total}
              color={diskLevel === "crit" ? "#E24B4A" : diskLevel === "warn" ? "#BA7517" : "#639922"}
              ariaLabel={`Disque utilisé ${diskPct}%`}
            />
            <div>
              <div className="ov-legend">
                <div className="ov-legend-item">
                  <span className="ov-legend-dot" style={{ background: diskLevel === "crit" ? "#E24B4A" : "#BA7517" }} />
                  <span>Utilisé — {device.disk.used} Go ({diskPct}%)</span>
                </div>
                <div className="ov-legend-item">
                  <span className="ov-legend-dot" style={{ background: "#888" }} />
                  <span>Libre — {device.disk.free} Go ({100 - diskPct}%)</span>
                </div>
              </div>
              <div className="ov-partitions">
                {device.disk.partitions.map((p, i) => {
                  const pct = Math.round((p.used / p.total) * 100);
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

        <div className="ov-card">
          <div className="ov-card-title">Informations système</div>
          <div className="ov-sysinfo">
            {[
              { label: "OS",          value: device.os                       },
              { label: "CPU modèle",  value: device.cpu.model                },
              { label: "Cœurs",       value: `${device.cpu.cores} cœurs`     },
              { label: "RAM totale",  value: `${device.ram.total} Go`        },
              { label: "Cache",       value: `${device.ram.cached} Go`       },
              { label: "Uptime",      value: device.uptime, good: true       },
              { label: "Dernière vue",value: device.lastSeen, good: true     },
            ].map((row, i) => (
              <div key={i} className="ov-sysinfo-row">
                <span className="ov-sysinfo-label">{row.label}</span>
                <span className={`ov-sysinfo-value ${row.good ? "good" : ""}`}>{row.value}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}