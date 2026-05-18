import OfflineBanner from "../OfflineBanner/OfflineBanner";
import "./ProcessTab.scss";

function getClass(v) {
  if (v >= 50) return "crit";
  if (v >= 20) return "warn";
  return "good";
}

function HBarChart({ processes, metric }) {
  const max = Math.max(...processes.map(p => p[metric]));
  return (
    <div className="hbar-chart">
      {processes
        .slice()
        .sort((a, b) => b[metric] - a[metric])
        .map((p, i) => {
          const val = p[metric];
          const cls = getClass(val);
          const width = max > 0 ? (val / max) * 100 : 0;
          return (
            <div key={i} className="hbar-item">
              <div className="hbar-top">
                <span className="hbar-name">{p.name}</span>
                <span className={`hbar-val ${cls}`}>{val}%</span>
              </div>
              <div className="hbar-bg">
                <div className={`hbar-fill fill-${cls}`} style={{ width: `${width}%` }} />
              </div>
            </div>
          );
        })}
    </div>
  );
}

function getInsightCpu(processes) {
  const top = [...processes].sort((a, b) => b.cpu - a.cpu)[0];
  if (top.cpu >= 50) return { text: `${top.name} consomme ${top.cpu}% du CPU — processus anormal. Action recommandée.`, level: "crit" };
  if (top.cpu >= 20) return { text: `${top.name} consomme ${top.cpu}% du CPU — à surveiller.`, level: "warn" };
  return { text: `Tous les processus sont dans des niveaux normaux.`, level: "good" };
}

function getInsightRam(processes) {
  const top = [...processes].sort((a, b) => b.ram - a.ram)[0];
  if (top.ram >= 20) return { text: `${top.name} consomme ${top.ram}% de la RAM — vérifier une éventuelle fuite mémoire.`, level: "warn" };
  return { text: `${top.name} consomme ${top.ram}% — normal pour ce type de service.`, level: "good" };
}


export default function ProcessTab({ device }) {
  const { processes, services } = device;

  if (!processes || processes.length === 0) {
    return (
      <div className="process-wrap">
        {device.status === "offline" && <OfflineBanner lastSeen={device.lastSeen} />}
        <div className="proc-empty">
          Aucun processus disponible — équipement hors ligne.
        </div>
      </div>
    );
  }

  const activeServices   = services.filter(s => s.status === "active").length;
  const inactiveServices = services.filter(s => s.status === "inactive").length;
  const topCpu = [...processes].sort((a, b) => b.cpu - a.cpu)[0];
  const topRam = [...processes].sort((a, b) => b.ram - a.ram)[0];

  const cpuInsight = getInsightCpu(processes);
  const ramInsight = getInsightRam(processes);

  const inactiveList = services.filter(s => s.status === "inactive").map(s => s.name).join(", ");

  return (
    <div className="process-wrap">
      {device.status === "offline" && <OfflineBanner lastSeen={device.lastSeen} />}

      {/* KPI */}
      <div className="proc-kpi-grid">
        <div className="proc-kpi-card">
          <span className="proc-kpi-label">Processus actifs</span>
          <span className="proc-kpi-value">{processes.length}</span>
          <span className="proc-kpi-sub">En cours d'exécution</span>
        </div>
        <div className="proc-kpi-card">
          <span className="proc-kpi-label">Services actifs</span>
          <span className={`proc-kpi-value ${inactiveServices > 0 ? "warn" : "good"}`}>
            {activeServices} / {services.length}
          </span>
          <span className="proc-kpi-sub">
            {inactiveServices > 0 ? `${inactiveServices} service(s) inactif(s)` : "Tous actifs"}
          </span>
        </div>
        <div className="proc-kpi-card">
          <span className="proc-kpi-label">CPU dominant</span>
          <span className={`proc-kpi-value ${getClass(topCpu.cpu)}`}>{topCpu.name}</span>
          <span className="proc-kpi-sub">{topCpu.cpu}% du CPU</span>
        </div>
        <div className="proc-kpi-card">
          <span className="proc-kpi-label">RAM dominante</span>
          <span className={`proc-kpi-value ${getClass(topRam.ram)}`}>{topRam.name}</span>
          <span className="proc-kpi-sub">{topRam.ram}% de la RAM</span>
        </div>
      </div>

      {/* HBAR CPU + RAM */}
      <div className="proc-two-col">
        <div className="proc-card">
          <div className="proc-card-title">Top processus — CPU</div>
          <div className="proc-card-desc">
            Classement des processus par consommation CPU. Un processus dominant peut expliquer une charge élevée.
          </div>
          <HBarChart processes={processes} metric="cpu" />
          <div className={`proc-insight ${cpuInsight.level}`}>{cpuInsight.text}</div>
        </div>

        <div className="proc-card">
          <div className="proc-card-title">Top processus — RAM</div>
          <div className="proc-card-desc">
            Classement des processus par occupation mémoire. Aide à identifier les fuites mémoire ou surconsommations.
          </div>
          <HBarChart processes={processes} metric="ram" />
          <div className={`proc-insight ${ramInsight.level}`}>{ramInsight.text}</div>
        </div>
      </div>

      {/* SERVICES */}
      <div className="proc-card">
        <div className="proc-card-title">Services système</div>
        <div className="proc-card-desc">
          État des services configurés sur cet équipement. Un service inactif peut indiquer un arrêt inattendu ou une désactivation volontaire.
        </div>
        <div className="service-list">
          {services.map((s, i) => (
            <div key={i} className="service-row">
              <span className={`service-dot ${s.status === "active" ? "dot-active" : "dot-inactive"}`} />
              <span className="service-name">{s.name}</span>
              <span className={`service-badge ${s.status === "active" ? "badge-active" : "badge-inactive"}`}>
                {s.status === "active" ? "Actif" : "Inactif"}
              </span>
            </div>
          ))}
        </div>
        {inactiveServices > 0 && (
          <div className="proc-insight warn">
            {inactiveList} {inactiveServices > 1 ? "sont inactifs" : "est inactif"}. Vérifiez si c'est intentionnel ou un arrêt inattendu.
          </div>
        )}
        {inactiveServices === 0 && (
          <div className="proc-insight good">
            Tous les services sont actifs. Aucune anomalie détectée.
          </div>
        )}
      </div>

    </div>
  );
}