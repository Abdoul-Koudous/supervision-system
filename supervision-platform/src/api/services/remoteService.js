import api from "../axios";

export const remoteService = {
  // Récupère la liste des équipements
  getDevices: async () => {
    const response = await api.get("/devices");
    // ✅ Le backend retourne directement un tableau, on le wrappe ici
    return { 
      success: true, 
      data: response.data 
    };
  },

  // Récupère la session SSH d'un équipement
  getSession: async (hostname) => {
    const response = await api.get(`/remote/session/${hostname}`);
    return response.data; // Retourne { success: true, data: [...] }
  },
};