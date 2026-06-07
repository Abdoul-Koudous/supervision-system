import api from "../axios";

export const getReportsService = async () => {
  const res = await api.get("/reports");
  return {
    data:    res.data,
    message: "Rapports récupérés"
  };
};

export const generateReportService = async () => {
  const res = await api.post("/reports/generate");
  return {
    data:    res.data,
    message: res.data?.message || "Rapport généré"
  };
};

export const downloadReportService = async (id, title) => {
  const res = await api.get(`/reports/${id}/download`, {
    responseType: "blob"
  });
  // Créer un lien temporaire et déclencher le téléchargement
  const url  = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement("a");
  link.href  = url;
  link.setAttribute("download", `${title}.pdf`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export const deleteReportService = async (id) => {
  const res = await api.delete(`/reports/${id}`);
  return { message: res.data?.message || "Rapport supprimé" };
};