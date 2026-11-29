import useGestionCategorias from "../../hooks/admin/useGestionCategorias";
import TituloRedondeado from "../atoms/TituloRedondeado";
import Descripcion from "../atoms/Descripcion";
import TablaCategorias from "../organisms/admin/TablaCategorias";
import { useProductos } from "../../context/ProductoContext";

const AdminCategoriasTemplate = () => {
  const gestion = useGestionCategorias();
  const { cargarProductos } = useProductos();

  return (
    <div>
      <div className="mb-4">
        <TituloRedondeado texto="Categorías del catálogo" />
        <Descripcion texto="Categorías presentes en los productos del catálogo." />
      </div>

      <div className="alert alert-info" role="status">
        Las categorías se obtienen de los productos. La API actual no permite
        crearlas, editarlas ni eliminarlas.
      </div>

      <div className="card shadow-sm border-0 mb-4">
        <div className="card-body py-3 px-4">
          <span className="text-muted small d-block">Total de categorías</span>
          <span className="fs-3 fw-bold">{gestion.totalCategorias}</span>
        </div>
      </div>

      {gestion.cargando && (
        <p role="status">Cargando categorías desde el catálogo...</p>
      )}

      {gestion.error && (
        <div className="alert alert-danger" role="alert">
          <p>{gestion.error}</p>
          <button
            type="button"
            className="btn btn-outline-danger"
            onClick={cargarProductos}
          >
            Reintentar
          </button>
        </div>
      )}

      {!gestion.cargando && !gestion.error && (
        <TablaCategorias
          categoriasFiltradas={gestion.categoriasFiltradas}
          busqueda={gestion.busqueda}
          setBusqueda={gestion.setBusqueda}
        />
      )}
    </div>
  );
};

export default AdminCategoriasTemplate;
