import { useState, useEffect } from "react";
import DashboardLayout from "../../layouts/DashboardLayout/DashboardLayout";
import { FiFilePlus, FiFileText, FiDownload, FiRefreshCw, FiLoader } from "react-icons/fi";
import { getReportsService, generateReportService } from "../../api/services/reportsService";
import useToast from "../../hooks/useToast";
import Toast from "../../components/Toast/Toast";
import "./Reports.scss";

export default function Reports() {
  const [reports, setReports]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [generating, setGenerating] = useState(false);
  const { toast, showToast }      = useToast();

  // Charger les rapports depuis le backend
  useEffect(() => {
    const fetchReports = async () => {
      try {
        const result = await getReportsService();
        setReports(result.data);
      } catch (err) {
        showToast(err.message, "error");
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  const handleGenerate = async () => {
    if (generating) return;
    setGenerating(true);
    try {
      const result = await generateReportService();
      showToast(result.message, "success");
      // Recharger la liste
      const updated = await getReportsService();
      setReports(updated.data);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = (title) => {
    showToast(`Téléchargement : ${title}`, "info");
  };

  const handleRegenerate = async () => {
    showToast("Regénération en cours...", "info");
    await handleGenerate();
  };

  const total     = reports.length;
  const thisMonth = reports.filter(r => {
    const date = new Date(r.created_at);
    const now  = new Date();
    return date.getMonth() === now.getMonth() &&
           date.getFullYear() === now.getFullYear();
  }).length;

  // Formater la date
  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString("fr-FR", {
      day: "2-digit", month: "short", year: "numeric"
    });
  };

  return (
    <DashboardLayout>

      {/* TOP BAR */}
      <div className="reports-topbar">
        <span className="reports-title">Rapports PDF</span>
        <button
          className={`gen-btn ${generating ? "gen-loading" : ""}`}
          onClick={handleGenerate}
          disabled={generating}
        >
          {generating ? <FiLoader className="spin" /> : <FiFilePlus />}
          {generating ? "Génération..." : "Générer maintenant"}
        </button>
      </div>

      {/* RÉSUMÉ */}
      <div className="reports-summary">
        <div className="rs-card">
          <span className="rs-label">Total générés</span>
          <span className="rs-value">{total}</span>
          <span className="rs-sub">Depuis le début</span>
        </div>
        <div className="rs-card">
          <span className="rs-label">Ce mois</span>
          <span className="rs-value">{thisMonth}</span>
          <span className="rs-sub">Envoyés par email</span>
        </div>
        <div className="rs-card">
          <span className="rs-label">Prochain rapport</span>
          <span className="rs-value">Dans 3j</span>
          <span className="rs-sub">Envoi automatique</span>
        </div>
      </div>

      {/* LISTE */}
      <div className="reports-section-title">Historique</div>

      {loading ? (
        <div className="reports-empty">Chargement des rapports...</div>
      ) : (
        <div className="reports-list">

          {generating && (
            <div className="report-row is-generating">
              <div className="r-icon icon-generating">
                <FiLoader className="spin" />
              </div>
              <div className="r-body">
                <span className="r-title">Nouveau rapport — en cours de génération</span>
                <div className="r-meta"><span>Maintenant</span></div>
              </div>
              <span className="r-size">—</span>
              <span className="badge-generating">En cours</span>
            </div>
          )}

          {reports.length === 0 && !generating && (
            <div className="reports-empty">Aucun rapport généré pour l'instant</div>
          )}

          {reports.map(report => (
            <div key={report.id} className="report-row">
              <div className="r-icon icon-done">
                <FiFileText />
              </div>
              <div className="r-body">
                <span className="r-title">{report.title}</span>
                <div className="r-meta">
                  <span>{formatDate(report.created_at)}</span>
                  <span>·</span>
                  <span>{report.envoye_par_email ? "Envoyé par email" : "Non envoyé"}</span>
                </div>
              </div>
              <span className="r-size">{report.taille}</span>
              <div className="r-actions">
                <button className="r-btn r-primary" onClick={() => handleDownload(report.title)}>
                  <FiDownload /> Télécharger
                </button>
                <button className="r-btn" onClick={handleRegenerate}>
                  <FiRefreshCw /> Regénérer
                </button>
              </div>
            </div>
          ))}

        </div>
      )}

      <Toast toast={toast} />

    </DashboardLayout>
  );
}