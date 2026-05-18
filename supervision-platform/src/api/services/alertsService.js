import api from "../axios";

export const getAlertsService = async () => {
  const res = await api.get("/alerts");
  return {
    data: res.data,
    message: "Alertes récupérées"
  };
};

export const acknowledgeAlertService = async (id) => {
  const res = await api.put(`/alerts/${id}/acknowledge`);
  return {
    data: res.data,
    message: res.data?.message || "Alerte reconnue"
  };
};

export const resolveAlertService = async (id) => {
  const res = await api.put(`/alerts/${id}/resolve`);
  return {
    data: res.data,
    message: res.data?.message || "Alerte résolue"
  };
};