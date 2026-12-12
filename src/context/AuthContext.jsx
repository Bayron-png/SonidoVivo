
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";

import api, { SESION_KEY } from "../services/api";

const AuthContext = createContext(null);

const obtenerExpiracion = (token) => {
  try {
    const parte = token.split(".")[1];

    const base64 = parte
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const payload = JSON.parse(atob(base64));

    return typeof payload.exp === "number"
      ? payload.exp * 1000
      : 0;
  } catch {
    return 0;
  }
};

const recuperarSesion = () => {
  try {
    const guardado = sessionStorage.getItem(SESION_KEY);
    const sesion = guardado ? JSON.parse(guardado) : null;

    if (
      sesion?.token &&
      sesion?.usuario &&
      obtenerExpiracion(sesion.token) > Date.now()
    ) {
      return sesion;
    }
  } catch {
    // Descartar sesiones inválidas.
  }

  sessionStorage.removeItem(SESION_KEY);
  return null;
};

function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(recuperarSesion);

  const [verificandoSesion, setVerificandoSesion] =
    useState(() => Boolean(sesion));

  const [errorSesion, setErrorSesion] = useState("");

  const versionSesion = useRef(0);

  const usuario =
    verificandoSesion || errorSesion
      ? null
      : sesion?.usuario ?? null;

  const cerrarSesion = useCallback(() => {
    versionSesion.current += 1;

    sessionStorage.removeItem(SESION_KEY);

    setSesion(null);
    setVerificandoSesion(false);
    setErrorSesion("");
  }, []);

  const iniciarSesion = async (correo, password) => {
    const { data } = await api.post("/auth/login", {
      correo: correo.trim().toLowerCase(),
      password,
    });

    if (
      !data.token ||
      !data.usuario?.rol ||
      obtenerExpiracion(data.token) <= Date.now()
    ) {
      throw new Error("Respuesta de autenticación inválida");
    }

    versionSesion.current += 1;

    const nuevaSesion = {
      token: data.token,
      usuario: {
        ...data.usuario,
        rol: data.usuario.rol.toLowerCase(),
      },
    };

    sessionStorage.setItem(
      SESION_KEY,
      JSON.stringify(nuevaSesion)
    );

    setSesion(nuevaSesion);
    setVerificandoSesion(false);
    setErrorSesion("");

    return nuevaSesion.usuario;
  };

  const revalidarSesion = useCallback(async () => {
    const sesionActual = recuperarSesion();

    if (!sesionActual) {
      cerrarSesion();
      return false;
    }

    const version = ++versionSesion.current;

    setVerificandoSesion(true);
    setErrorSesion("");

    try {
      const { data } = await api.get("/auth/me");

      if (version !== versionSesion.current) {
        return false;
      }

      if (obtenerExpiracion(sesionActual.token) <= Date.now()) {
        cerrarSesion();
        return false;
      }

      if (
        !data.usuario?.id ||
        typeof data.usuario?.rol !== "string" ||
        !data.usuario.rol.trim()
      ) {
        cerrarSesion();
        return false;
      }

      const sesionActualizada = {
        token: sesionActual.token,
        usuario: {
          ...data.usuario,
          rol: data.usuario.rol.toLowerCase(),
        },
      };

      sessionStorage.setItem(
        SESION_KEY,
        JSON.stringify(sesionActualizada)
      );

      setSesion(sesionActualizada);

      return true;
    } catch (error) {
      if (version !== versionSesion.current) {
        return false;
      }

      if (error.response?.status === 401) {
        cerrarSesion();
      } else {
        setErrorSesion(
          "No se pudo verificar la sesión. Intenta nuevamente."
        );
      }

      return false;
    } finally {
      if (version === versionSesion.current) {
        setVerificandoSesion(false);
      }
    }
  }, [cerrarSesion]);

  useEffect(() => {
    const manejarSesionExpirada = () => {
      cerrarSesion();
    };

    window.addEventListener(
      "sesion-expirada",
      manejarSesionExpirada
    );

    return () => {
      window.removeEventListener(
        "sesion-expirada",
        manejarSesionExpirada
      );
    };
  }, [cerrarSesion]);

  useEffect(() => {
    if (recuperarSesion()) {
      void revalidarSesion();
    }

    return () => {
      versionSesion.current += 1;
    };
  }, [revalidarSesion]);

  useEffect(() => {
    if (!sesion) return;

    const tiempoRestante =
      obtenerExpiracion(sesion.token) - Date.now();

    if (tiempoRestante <= 0) {
      cerrarSesion();
      return;
    }

    const temporizador = setTimeout(() => {
      cerrarSesion();
    }, tiempoRestante);

    return () => clearTimeout(temporizador);
  }, [sesion, cerrarSesion]);

  return (
    <AuthContext.Provider
      value={{
        usuario,
        iniciarSesion,
        cerrarSesion,
        verificandoSesion,
        errorSesion,
        revalidarSesion,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export default AuthProvider;