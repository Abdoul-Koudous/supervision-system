import OfflineBanner from "../OfflineBanner/OfflineBanner";
import "./ProcessTab.scss";

// ─── Helpers ─────────────────────────────────
function getClass(v) {
  if (v >= 50) return "crit";
  if (v >= 20) return "warn";
  return "good";
}

function formatUptime(startTime) {
  if (!startTime) return "—";

  // startTime est au format "HH:MM" (aujourd'hui) ou "MonDD" (autre jour)
  const now = new Date();

  // Format HH:MM → calcul depuis aujourd'hui
  if (/^\d{2}:\d{2}$/.test(startTime)) {
    const [h, m] = startTime.split(":").map(Number);
    const start = new Date();
    start.setHours(h, m, 0, 0);
    // Si l'heure est dans le futur → c'était hier
    if (start > now) start.setDate(start.getDate() - 1);
    const diff = Math.floor((now - start) / 1000);
    if (diff < 3600) return `${Math.floor(diff / 60)} min`;
    return `${Math.floor(diff / 3600)}h${String(Math.floor((diff % 3600) / 60)).padStart(2, "0")}`;
  }

  // Format "May31", "Jun01" → date sans heure
  return startTime;
}
function formatBytes(mb) {
  if (!mb || mb === 0) return "—";
  if (mb >= 1024) return `${(mb / 1024).toFixed(1)} Go`;
  return `${mb} Mo`;
}

// ✅ Nouveau helper — nom court depuis chemin complet
function shortName(fullPath) {
  if (!fullPath) return "—";
  // Threads kernel [kworker/...] → on garde tel quel
  if (fullPath.startsWith("[")) return fullPath;
  // Chemins complets → dernier segment
  return fullPath.split("/").pop() || fullPath;
}

function buildProcessData(device) {
  const raw = Array.isArray(device.processes)
    ? device.processes
    : device.processes?.processes || [];

  const summary = !Array.isArray(device.processes)
    ? device.processes?.summary || null
    : null;

  const processes = raw.map(p => ({
    name:      p.name,
    cpu:       parseFloat(p.cpu    ?? 0),
    ram:       parseFloat(p.memory ?? p.ram ?? 0),
    memoryMB:  p.memoryMB  || 0,
    user:      p.user      || "—",
    pid:       p.pid       || "—",
    threads:   p.threads   || 1,
    status:    p.status    || "running",
    openFiles: p.openFiles || 0,
    startTime: p.startTime || null,
    command:   p.command   || p.name,
  }));

  const services = processes.map(p => ({
    name:   p.name,
    status: p.status === "running" ? "active" : "inactive",
    user:   p.user,
    cpu:    p.cpu,
  }));

  return { processes, services, summary };
}

// ─── Sous-composants ─────────────────────────
function HBarChart({ processes, metric }) {
  const max = Math.max(...processes.map(p => p[metric]));
  return (
    <div className="hbar-chart">
      {processes
        .slice()
        .sort((a, b) => b[metric] - a[metric])
        .slice(0, 8)
        .map((p, i) => {
          const val = p[metric];
          const cls = getClass(val);
          const width = max > 0 ? (val / max) * 100 : 0;
          return (
            <div key={i} className="hbar-item">
              <div className="hbar-top">
                {/* ✅ Nom court dans les barres */}
                <span className="hbar-name">{shortName(p.name)}</span>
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
  if (!top) return { text: "Aucun processus.", level: "good" };
  // ✅ Nom court dans les messages
  const name = shortName(top.name);
  if (top.cpu >= 50) return { text: `${name} consomme ${top.cpu}% du CPU — processus anormal. Action recommandée.`, level: "crit" };
  if (top.cpu >= 20) return { text: `${name} consomme ${top.cpu}% du CPU — à surveiller.`, level: "warn" };
  return { text: "Tous les processus sont dans des niveaux normaux.", level: "good" };
}

function getInsightRam(processes) {
  const top = [...processes].sort((a, b) => b.ram - a.ram)[0];
  if (!top) return { text: "Aucun processus.", level: "good" };
  const name = shortName(top.name);
  if (top.ram >= 20) return { text: `${name} consomme ${top.ram}% de la RAM — vérifier une éventuelle fuite mémoire.`, level: "warn" };
  return { text: `${name} consomme ${top.ram}% — normal pour ce type de service.`, level: "good" };
}

// ─── Composant principal ─────────────────────
export default function ProcessTab({ device }) {
  const { processes, services, summary } = buildProcessData(device);

  if (!processes || processes.length === 0) {
  return (
    <div className="process-wrap">
      {device.status === "offline" && <OfflineBanner lastSeen={device.lastSeen} />}
      <div className="proc-empty">
        {device.status === "offline"
          ? "Équipement hors ligne — données indisponibles."
          : "Aucun processus disponible — les UserParameters proc.top ne sont pas configurés sur cet agent."}
      </div>
    </div>
  );
}

  const activeServices   = services.filter(s => s.status === "active").length;
  const inactiveServices = services.filter(s => s.status === "inactive").length;
  const topFiles         = [...processes].sort((a, b) => b.openFiles - a.openFiles)[0];
  const cpuInsight       = getInsightCpu(processes);
  const ramInsight       = getInsightRam(processes);
  const inactiveList     = services.filter(s => s.status === "inactive").map(s => shortName(s.name)).join(", ");
  const totalRamUsedMB   = processes.reduce((s, p) => s + (p.memoryMB || 0), 0);
  const totalOpenFiles   = processes.reduce((s, p) => s + (p.openFiles || 0), 0);

  return (
    <div className="process-wrap">
      {device.status === "offline" && <OfflineBanner lastSeen={device.lastSeen} />}

      {/* KPI */}
      <div className="proc-kpi-grid">
        <div className="proc-kpi-card">
          <span className="proc-kpi-label">Processus actifs</span>
          <span className="proc-kpi-value">{summary?.running ?? processes.length}</span>
          <span className="proc-kpi-sub">
            {summary
              ? `Total : ${summary.total} · Dormants : ${summary.sleeping}`
              : "En cours d'exécution"}
          </span>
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
          <span className="proc-kpi-label">RAM utilisée</span>
          <span className="proc-kpi-value">{formatBytes(totalRamUsedMB)}</span>
          <span className="proc-kpi-sub">Répartie sur {processes.length} processus</span>
        </div>
        <div className="proc-kpi-card">
          <span className="proc-kpi-label">Fichiers ouverts</span>
          <span className={`proc-kpi-value ${topFiles?.openFiles > 400 ? "warn" : "good"}`}>
            {totalOpenFiles}
          </span>
          {/* ✅ Nom court dans le KPI */}
          <span className="proc-kpi-sub">Max : {shortName(topFiles?.name)} ({topFiles?.openFiles})</span>
        </div>
      </div>

      {/* HBAR CPU + RAM */}
      <div className="proc-two-col">
        <div className="proc-card">
          <div className="proc-card-title">Top processus — CPU</div>
          <div className="proc-card-desc">
            Classement par consommation CPU. Un processus dominant peut expliquer une charge élevée.
          </div>
          <HBarChart processes={processes} metric="cpu" />
          <div className={`proc-insight ${cpuInsight.level}`}>{cpuInsight.text}</div>
        </div>

        <div className="proc-card">
          <div className="proc-card-title">Top processus — RAM</div>
          <div className="proc-card-desc">
            Classement par occupation mémoire. Aide à identifier les fuites mémoire ou surconsommations.
          </div>
          <HBarChart processes={processes} metric="ram" />
          <div className={`proc-insight ${ramInsight.level}`}>{ramInsight.text}</div>
        </div>
      </div>

      {/* SERVICES */}
      <div className="proc-card">
        <div className="proc-card-title">Services système</div>
        <div className="proc-card-desc">
          État des services configurés. Un service inactif peut indiquer un arrêt inattendu ou volontaire.
        </div>
        <div className="service-list">
          {services.map((s, i) => (
            <div key={i} className="service-row">
              <span className={`service-dot ${s.status === "active" ? "dot-active" : "dot-inactive"}`} />
              {/* ✅ Nom court dans les services */}
              <span className="service-name">{shortName(s.name)}</span>
              <span className={`service-badge ${s.status === "active" ? "badge-active" : "badge-inactive"}`}>
                {s.status === "active" ? "Actif" : "Inactif"}
              </span>
            </div>
          ))}
        </div>
        {inactiveServices > 0 && (
          <div className="proc-insight warn">
            {inactiveList} {inactiveServices > 1 ? "sont inactifs" : "est inactif"}. Vérifiez si c'est intentionnel.
          </div>
        )}
        {inactiveServices === 0 && (
          <div className="proc-insight good">Tous les services sont actifs. Aucune anomalie détectée.</div>
        )}
      </div>

      {/* TABLEAU DÉTAILLÉ */}
      <div className="proc-card">
        <div className="proc-card-title">Détail des processus</div>
        <div className="proc-table-wrap">
          <table className="proc-table">
            <thead>
              <tr>
                <th>PID</th>
                <th>Nom / Commande</th>
                <th>Utilisateur</th>
                <th>CPU %</th>
                <th>RAM %</th>
                <th>RAM réelle</th>
                <th>Threads</th>
                <th>Fichiers</th>
                <th>Actif depuis</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {processes.slice(0, 20).map((p, i) => (
                <tr key={i}>
                  <td className="proc-table-pid">{p.pid}</td>
                  <td>
                    {/* ✅ Nom court en gras + chemin complet en dessous */}
                    <strong>{shortName(p.name)}</strong>
                    {p.name && p.name.includes("/") && (
                      <div className="proc-command">{p.name}</div>
                    )}
                  </td>
                  <td>{p.user}</td>
                  <td className={getClass(p.cpu)}>{p.cpu}%</td>
                  <td className={getClass(p.ram)}>{p.ram}%</td>
                  <td className="proc-table-mono">{formatBytes(p.memoryMB)}</td>
                  <td>{p.threads}</td>
                  <td className={p.openFiles > 400 ? "warn" : ""}>{p.openFiles || 0}</td>
                  <td className="proc-table-mono">{formatUptime(p.startTime)}</td>
                  <td>
                    <span className={`service-badge ${p.status === "running" ? "badge-active" : "badge-inactive"}`}>
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}