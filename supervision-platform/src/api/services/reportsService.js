import api from "../axios";

export const getReportsService = async () => {
  const res = await api.get("/reports");
  return {
    data: res.data,
    message: "Rapports récupérés"
  };
};

export const generateReportService = async () => {
  const res = await api.post("/reports/generate");
  return {
    data: res.data,
    message: res.data?.message || "Rapport généré"
  };
};