import { useEffect, useRef } from "react";
import Chart from "chart.js/auto";
import "./NetworkTab.scss";
import OfflineBanner from "../OfflineBanner/OfflineBanner";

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

function BandwidthChart({ data }) {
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
        labels: data.map(d => d.time),
        datasets: [
          { label: "IN",  data: data.map(d => d.in),  borderColor: "#378ADD", backgroundColor: "rgba(55,138,221,0.12)", borderWidth: 2, pointRadius: 2, tension: 0.4, fill: true },
          { label: "OUT", data: data.map(d => d.out), borderColor: "#639922", backgroundColor: "rgba(99,153,34,0.10)",  borderWidth: 2, pointRadius: 2, tension: 0.4, fill: true, borderDash: [4, 3] },
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: tc, font: { size: 10 } }, grid: { color: grid } },
          y: { ticks: { color: tc, font: { size: 10 }, callback: v => v + " M" }, grid: { color: grid } }
        }
      }
    });
    return () => chart.current?.destroy();
  }, [data]);
  return <div style={{ position: "relative", height: 160 }}><canvas ref={ref} role="img" aria-label="Bande passante IN et OUT" /></div>;
}

function PacketChart({ data }) {
  const ref = useRef(null);
  const chart = useRef(null);
  useEffect(() => {
    if (!ref.current) return;
    const isDark = matchMedia("(prefers-color-scheme: dark)").matches;
    const grid = isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
    const tc   = isDark ? "#888" : "#999";
    if (chart.current) chart.current.destroy();
    chart.current = new Chart(ref.current, {
      type: "bar",
      data: {
        labels: data.map(d => d.time),
        datasets: [{
          data: data.map(d => d.value),
          backgroundColor: data.map(d => d.value > 1 ? "#E24B4A" : d.value > 0 ? "#BA7517" : "#639922"),
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: tc, font: { size: 10 } }, grid: { color: grid } },
          y: { min: 0, ticks: { color: tc, font: { size: 10 }, callback: v => v + "%" }, grid: { color: grid } }
        }
      }
    });
    return () => chart.current?.destroy();
  }, [data]);
  return <div style={{ position: "relative", height: 130 }}><canvas ref={ref} role="img" aria-label="Paquets perdus" /></div>;
}

function LatencyChart({ data }) {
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
        labels: data.map(d => d.time),
        datasets: [{
          data: data.map(d => d.value),
          borderColor: "#534AB7",
          borderWidth: 2,
          pointRadius: 3,
          pointBackgroundColor: data.map(d => d.value > 5 ? "#E24B4A" : "#534AB7"),
          tension: 0.3,
          fill: false,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: tc, font: { size: 10 } }, grid: { color: grid } },
          y: { min: 0, ticks: { color: tc, font: { size: 10 }, callback: v => v + " ms" }, grid: { color: grid } }
        }
      }
    });
    return () => chart.current?.destroy();
  }, [data]);
  return <div style={{ position: "relative", height: 130 }}><canvas ref={ref} role="img" aria-label="Latence réseau" /></div>;
}

export default function NetworkTab({ device }) {
  const { bandwidth, packetLoss, latency, activeInterface } = device.network;

  const currentIn   = bandwidth[bandwidth.length - 1].in;
  const currentOut  = bandwidth[bandwidth.length - 1].out;
  const peakIn      = Math.max(...bandwidth.map(d => d.in));
  const peakOut     = Math.max(...bandwidth.map(d => d.out));
  const currentPkt  = packetLoss[packetLoss.length - 1].value;
  const peakPkt     = Math.max(...packetLoss.map(d => d.value));
  const currentLat  = latency[latency.length - 1].value;
  const avgLat      = Math.round(latency.reduce((s, d) => s + d.value, 0) / latency.length);
  const peakLat     = Math.max(...latency.map(d => d.value));

  const pktClass = getPacketClass(currentPkt);
  const latClass = getLatencyClass(currentLat);

  return (
    <div className="network-wrap">
       {device.status === "offline" && <OfflineBanner lastSeen={device.lastSeen} />}

      {/* KPI */}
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

      {/* BANDE PASSANTE */}
      <div className="net-card">
        <div className="net-card-title">Bande passante — trafic entrant / sortant</div>
        <div className="net-card-desc">
          Trafic réseau en Mbps sur l'interface <strong>{activeInterface}</strong>. Le trafic entrant (IN) représente les données reçues, le sortant (OUT) les données envoyées.
        </div>
        <div className="net-legend">
          <div className="net-legend-item"><span className="net-legend-sq" style={{ background: "#378ADD" }} /> Entrant (IN)</div>
          <div className="net-legend-item"><span className="net-legend-sq" style={{ background: "#639922" }} /> Sortant (OUT)</div>
        </div>
        <BandwidthChart data={bandwidth} />
        <div className="net-insight good">
          Trafic entrant élevé mais stable. Aucune saturation détectée sur {activeInterface}.
        </div>
      </div>

      {/* PAQUETS + LATENCE */}
      <div className="net-two-col">

        <div className="net-card">
          <div className="net-card-title">Paquets perdus</div>
          <div className="net-card-desc">
            Pourcentage de paquets perdus par intervalle. Un pic indique une instabilité réseau ponctuelle.
          </div>
          <PacketChart data={packetLoss} />
          <div className={`net-insight ${pktClass}`}>
            {peakPkt > 1
              ? `Pic à ${peakPkt}% détecté. Surveiller si récurrent.`
              : peakPkt > 0
              ? `Légères pertes détectées. Réseau globalement stable.`
              : `Aucun paquet perdu. Réseau parfaitement stable.`}
          </div>
        </div>

        <div className="net-card">
          <div className="net-card-title">Latence (ping)</div>
          <div className="net-card-desc">
            Temps de réponse réseau en millisecondes. Une latence stable indique un réseau sain. Les points rouges signalent des pics anormaux.
          </div>
          <LatencyChart data={latency} />
          <div className={`net-insight ${latClass}`}>
            {peakLat > 10
              ? `Latence élevée détectée (${peakLat} ms). Vérifier la connexion.`
              : `Latence excellente — moyenne ${avgLat} ms. Pic isolé à ${peakLat} ms.`}
          </div>
        </div>

      </div>

    </div>
  );
}