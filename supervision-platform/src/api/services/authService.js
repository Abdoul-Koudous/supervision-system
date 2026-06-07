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

export const updateProfileService = async (first_name, last_name, email) => {
  const res = await api.put("/auth/profile", { first_name, last_name, email });
  const stored = JSON.parse(localStorage.getItem("netctrl_user") || "{}");
  localStorage.setItem("netctrl_user", JSON.stringify({
    ...stored,
    name: `${first_name} ${last_name}`.trim(),
    first_name,
    last_name,
    email
  }));
  return { data: res.data, message: "Profil mis à jour" };
};

export const updatePasswordService = async (currentPassword, newPassword) => {
  try {
    const res = await api.put("/auth/password", { currentPassword, newPassword });
    return { data: res.data, message: res.data?.message || "Mot de passe changé" };
  } catch (err) {
    // ← propager l'erreur avec le message du backend
    throw err;
  }
};

export const getPreferencesService = async () => {
  const res = await api.get("/auth/preferences");
  return { data: res.data };
};

export const updatePreferencesService = async (prefs) => {
  const res = await api.put("/auth/preferences", prefs);
  return { data: res.data, message: "Préférences sauvegardées" };
};