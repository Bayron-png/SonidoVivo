import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function RutaProtegida({ rolPermitido }) {
  const {
    usuario,
    verificandoSesion,
    errorSesion,
    revalidarSesion,
    cerrarSesion,
  } = useAuth();

  if (verificandoSesion) {
    return (
      <section className="container text-center py-5">
        <span
          className="spinner-border text-primary"
          role="status"
          aria-hidden="true"
        />

        <p className="mt-3">
          Verificando sesión...
        </p>
      </section>
    );
  }

  if (errorSesion) {
    return (
      <section className="container py-5">
        <p className="alert alert-warning" role="alert">
          {errorSesion}
        </p>

        <button
          type="button"
          className="btn btn-primary me-2"
          onClick={() => revalidarSesion()}
        >
          Reintentar
        </button>

        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={cerrarSesion}
        >
          Cerrar sesión
        </button>
      </section>
    );
  }

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  if (usuario.rol !== rolPermitido) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;

}


export default RutaProtegida;