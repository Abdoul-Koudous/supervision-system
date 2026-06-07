import api from '../axios';

// ─────────────────────────────────────────────
// LOGS GLOBAUX
// ─────────────────────────────────────────────
export const getLogsService = async (params = {}) => {
  const res = await api.get('/logs', { params });
  return res.data.data;
};

// ─────────────────────────────────────────────
// LOGS PAR ÉQUIPEMENT
// ─────────────────────────────────────────────
export const getDeviceLogsService = async (id, params = {}) => {
  const res = await api.get(`/logs/${id}`, { params });
  return res.data.data;
};

// ─────────────────────────────────────────────
// RECHERCHE DANS LES LOGS
// ─────────────────────────────────────────────
export const searchLogsService = async (params = {}) => {
  const res = await api.get('/logs/search', { params });
  return res.data.data;
};

// ─────────────────────────────────────────────
// EXPORT CSV
// ─────────────────────────────────────────────
export const exportLogsService = async (hours = 24) => {
  const res = await api.get('/logs/export', {
    params:       { hours },
    responseType: 'blob',
  });

  // Télécharger automatiquement le fichier
  const url  = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement('a');
  link.href  = url;
  link.setAttribute('download',
    `logs_${new Date().toISOString().split('T')[0]}.csv`
  );
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};
