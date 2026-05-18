import api from "../axios";

export const getDevicesService = async () => {
  const res = await api.get("/devices");
  return {
    data: res.data,
    message: "Équipements récupérés"
  };
};

export const getDeviceService = async (id) => {
  const res = await api.get(`/devices/${id}`);
  return {
    data: res.data,
    message: "Équipement récupéré"
  };
};

export const getDeviceMetricsService = async (id) => {
  const res = await api.get(`/devices/${id}/metrics`);
  return {
    data: res.data,
    message: "Métriques récupérées"
  };
};