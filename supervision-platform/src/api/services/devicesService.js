import api from '../axios';

// ─────────────────────────────────────────────
// LISTE & DEVICE SIMPLE
// ─────────────────────────────────────────────
export const getDevicesService = async () => {
  const res = await api.get('/devices');
  return {
    data:    res.data,
    message: 'Équipements récupérés'
  };
};

export const getDeviceService = async (id) => {
  const res = await api.get(`/devices/${id}`);
  return {
    data:    res.data,
    message: 'Équipement récupéré'
  };
};

// ─────────────────────────────────────────────
// MÉTRIQUES SIMPLES (Dashboard, DeviceTable)
// retourne directement { cpu, ram, disk, network }
// ─────────────────────────────────────────────
export const getDeviceMetricsService = async (id) => {
  const res = await api.get(`/devices/${id}/metrics`);
  return res.data;
};

// ─────────────────────────────────────────────
// DEVICE DETAIL — 4 onglets
// retourne directement res.data.data
// ─────────────────────────────────────────────
export const getDeviceDetailsService = async (id) => {
  const res = await api.get(`/devices/${id}/details`);
  return res.data.data;
};

export const getDeviceMetricsHistoryService = async (id, hours = 24) => {
  const res = await api.get(`/devices/${id}/metrics/history`, { params: { hours } });
  return res.data.data;
};

export const getDeviceNetworkService = async (id) => {
  const res = await api.get(`/devices/${id}/network`);
  return res.data.data;
};

export const getDeviceProcessesService = async (id) => {
  const res = await api.get(`/devices/${id}/processes`);
  return res.data.data;
};

export const getDeviceIncidentsService = async (id) => {
  const res = await api.get(`/devices/${id}/incidents`);
  return res.data.data;
};

// ─────────────────────────────────────────────
// ACTIONS (reboot, shutdown, ping, etc.)
// retourne directement res.data
// ─────────────────────────────────────────────
export const executeDeviceActionService = async (id, action, body = {}) => {
  const res = await api.post(`/devices/${id}/action/${action}`, body);
  return res.data;
};

export const getNetworkDeviceDetailsService = async (id) => {
  const res = await api.get(`/devices/${id}/network-device`);
  return res.data.data;
};