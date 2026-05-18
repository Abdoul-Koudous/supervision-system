import api from "../axios";

export const loginService = async (email, password) => {
  const res = await api.post("/auth/login", { email, password });
  localStorage.setItem("netctrl_auth",  "true");
  localStorage.setItem("netctrl_token", res.data.token);
  localStorage.setItem("netctrl_user",  JSON.stringify(res.data.user));
  return {
    data: res.data,
    message: res.data?.message || "Connexion réussie"
  };
};

export const logoutService = () => {
  localStorage.removeItem("netctrl_auth");
  localStorage.removeItem("netctrl_token");
  localStorage.removeItem("netctrl_user");
  return { message: "Déconnecté avec succès" };
};

export const getMeService = async () => {
  const res = await api.get("/auth/me");
  return {
    data: res.data,
    message: res.data?.message || "Profil récupéré"
  };
};