import useGestionCategorias from "../../hooks/admin/useGestionCategorias";
import TituloRedondeado from "../atoms/TituloRedondeado";
import Descripcion from "../atoms/Descripcion";
import TablaCategorias from "../organisms/admin/TablaCategorias";
import FormularioCategoria from "../organisms/admin/FormularioCategoria";

const AdminCategoriasTemplate = () => {
  const gestion = useGestionCategorias();

  return (
    <div>
      <div className="mb-4">
        <TituloRedondeado texto="Categorías del catálogo" />
        <Descripcion texto="Administra las categorías disponibles en el catálogo." />
      </div>

      <FormularioCategoria
        key={gestion.categoriaEditando?.id ?? "nueva-categoria"}
        categoriaEditando={gestion.categoriaEditando}
        onGuardar={gestion.guardarCategoria}
        onCancelar={gestion.cancelarEdicion}
        procesando={gestion.procesando}
      />

      {gestion.errorOperacion && (
        <div className="alert alert-danger" role="alert">
          {gestion.errorOperacion}
        </div>
      )}

      {gestion.mensaje && (
        <div className="alert alert-success" role="status">
          {gestion.mensaje}
        </div>
      )}

      <div className="card shadow-sm border-0 mb-4">
        <div className="card-body py-3 px-4">
          <span className="text-muted small d-block">Total de categorías</span>
          <span className="fs-3 fw-bold">{gestion.totalCategorias}</span>
        </div>
      </div>

      {gestion.cargando && (
        <p role="status">Cargando categorías...</p>
      )}

      {gestion.error && (
        <div className="alert alert-danger" role="alert">
          <p>{gestion.error}</p>
          <button
            type="button"
            className="btn btn-outline-danger"
            onClick={gestion.cargarCategorias}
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
          onEditar={gestion.iniciarEdicion}
          onEliminar={gestion.borrarCategoria}
          procesando={gestion.procesando}
        />
      )}
    </div>
  );
};

export default AdminCategoriasTemplate;
