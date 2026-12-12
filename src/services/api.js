
import axios from "axios";

export const SESION_KEY = "sonidovivo_sesion";

const api = axios.create({
  baseURL: "/api/v1",
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  try {
    const guardado = sessionStorage.getItem(SESION_KEY);
    const sesion = guardado ? JSON.parse(guardado) : null;

    if (sesion?.token) {
      config.headers.Authorization = `Bearer ${sesion.token}`;
    }
  } catch {
    sessionStorage.removeItem(SESION_KEY);
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url;
    const authorization = error.config?.headers?.Authorization;

    if (
      status === 401 &&
      url !== "/auth/login" &&
      url !== "/auth/register" &&
      authorization
    ) {
      try {
        const guardado = sessionStorage.getItem(SESION_KEY);
        const sesion = guardado ? JSON.parse(guardado) : null;

        if (
          sesion?.token &&
          authorization === `Bearer ${sesion.token}`
        ) {
          sessionStorage.removeItem(SESION_KEY);

          window.dispatchEvent(
            new Event("sesion-expirada")
          );
        }
      } catch {
        sessionStorage.removeItem(SESION_KEY);

        window.dispatchEvent(
          new Event("sesion-expirada")
        );
      }
    }

    return Promise.reject(error);
  }
);

export default api;
