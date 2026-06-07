import api from "../axios";

export const getSettingsService = async () => {
  const res = await api.get("/settings");
  return { data: res.data };
};

export const saveGeneralService = async (data) => {
  const res = await api.put("/settings/general", data);
  return { data: res.data, message: res.data?.message };
};

export const saveThresholdsService = async (data) => {
  const res = await api.put("/settings/thresholds", data);
  return { data: res.data, message: res.data?.message };
};

export const saveZabbixService = async (data) => {
  const res = await api.put("/settings/zabbix", data);
  return { data: res.data, message: res.data?.message };
};

export const saveReportsService = async (data) => {
  const res = await api.put("/settings/reports", data);
  return { data: res.data, message: res.data?.message };
};