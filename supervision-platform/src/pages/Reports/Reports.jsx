import { useState, useEffect } from "react";
import DashboardLayout from "../../layouts/DashboardLayout/DashboardLayout";
import {
  FiFilePlus,
  FiFileText,
  FiDownload,
  FiRefreshCw,
  FiLoader,
} from "react-icons/fi";
import {
  getReportsService,
  generateReportService,
  downloadReportService,
  deleteReportService,
} from "../../api/services/reportsService";
import useToast from "../../hooks/useToast";
import Toast from "../../components/Toast/Toast";
import { getSettingsService } from "../../api/services/settingsService";
import "./Reports.scss";

export default function Reports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const { toast, showToast } = useToast();
  const [nextReport, setNextReport] = useState(null);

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

  const handleDownload = async (id, title) => {
    try {
      await downloadReportService(id, title);
    } catch (err) {
      showToast("Erreur lors du téléchargement", "error");
    }
  };

  const handleRegenerate = async (id) => {
    try {
      // 1. Supprimer l'ancien
      await deleteReportService(id);
      // 2. Générer un nouveau
      await handleGenerate();
    } catch (err) {
      showToast("Erreur lors de la regénération", "error");
    }
  };

  const total = reports.length;
  const thisMonth = reports.filter((r) => {
    const date = new Date(r.created_at);
    const now = new Date();
    return (
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear()
    );
  }).length;

  // Formater la date
  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const dayMap = {
    monday: 1,
    tuesday: 2,
    wednesday: 3,
    thursday: 4,
    friday: 5,
    saturday: 6,
    sunday: 0,
  };

  const calcNextReport = (sendDay, sendTime) => {
    const now = new Date();
    const targetDay = dayMap[sendDay];
    const [h, m] = sendTime.split(":").map(Number);
    const currentDay = now.getDay();

    let daysLeft = targetDay - currentDay;

    // Si c'est aujourd'hui mais l'heure est déjà passée → semaine prochaine
    if (daysLeft === 0) {
      const targetDate = new Date();
      targetDate.setHours(h, m, 0, 0);
      if (now >= targetDate) daysLeft = 7;
    }

    // Si le jour est déjà passé cette semaine → semaine prochaine
    if (daysLeft < 0) daysLeft += 7;

    if (daysLeft === 0) return `Aujourd'hui à ${sendTime}`;
    if (daysLeft === 1) return `Demain à ${sendTime}`;
    return `Dans ${daysLeft} jours à ${sendTime}`;
  };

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

    const fetchSettings = async () => {
      try {
        const { data } = await getSettingsService();
        if (data.auto_send) {
          setNextReport(calcNextReport(data.send_day, data.send_time));
        } else {
          setNextReport("Désactivé");
        }
      } catch {
        setNextReport("—");
      }
    };

    fetchReports();
    fetchSettings();
  }, []);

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
          <span
            className="rs-value"
            style={{ fontSize: nextReport?.length > 8 ? "14px" : undefined }}
          >
            {nextReport || "—"}
          </span>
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
                <span className="r-title">
                  Nouveau rapport — en cours de génération
                </span>
                <div className="r-meta">
                  <span>Maintenant</span>
                </div>
              </div>
              <span className="r-size">—</span>
              <span className="badge-generating">En cours</span>
            </div>
          )}

          {reports.length === 0 && !generating && (
            <div className="reports-empty">
              Aucun rapport généré pour l'instant
            </div>
          )}

          {reports.map((report) => (
            <div key={report.id} className="report-row">
              <div className="r-icon icon-done">
                <FiFileText />
              </div>
              <div className="r-body">
                <span className="r-title">{report.title}</span>
                <div className="r-meta">
                  <span>{formatDate(report.created_at)}</span>
                  <span>·</span>
                  <span>
                    {report.envoye_par_email
                      ? "Envoyé par email"
                      : "Non envoyé"}
                  </span>
                </div>
              </div>
              <span className="r-size">{report.taille}</span>
              <div className="r-actions">
                <button
                  className="r-btn r-primary"
                  onClick={() => handleDownload(report.id, report.title)}
                >
                  <FiDownload /> Télécharger
                </button>
                <button
                  className="r-btn"
                  onClick={() => handleRegenerate(report.id)}
                >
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
