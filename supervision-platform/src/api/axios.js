import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
});

// Token JWT automatique
api.interceptors.request.use(config => {
  const token = localStorage.getItem("netctrl_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Gestion globale des erreurs
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      localStorage.removeItem("netctrl_auth");
      localStorage.removeItem("netctrl_token");
      localStorage.removeItem("netctrl_user");
      window.location.href = "/login";
    }
    // On enrichit l'erreur avec le message du back ou un fallback
    error.message = error.response?.data?.error || "Une erreur est survenue";
    return Promise.reject(error);
  }
);

export default api;