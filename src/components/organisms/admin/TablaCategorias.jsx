
import BarraBusqueda from "../../molecules/admin-productos/BarraBusqueda";

const TablaCategorias = ({
  categoriasFiltradas,
  busqueda,
  setBusqueda,
}) => {
  return (
    <div className="card shadow-sm border-0">
      <div className="card-body p-4">
        <h2 className="h5 fw-bold mb-3">
          Categorías registradas
        </h2>

        <div className="mb-3">
          <BarraBusqueda
            busqueda={busqueda}
            setBusqueda={setBusqueda}
          />
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Imagen</th>
                <th>Nombre</th>
                <th>Slug</th>
              </tr>
            </thead>

            <tbody>
              {categoriasFiltradas.map((categoria) => (
                <tr key={categoria.id}>
                  <td>
                    {categoria.src ? (
                      <img
                        src={categoria.src}
                        alt={categoria.titulo}
                        width="48"
                        height="48"
                        className="rounded border"
                        style={{ objectFit: "contain" }}
                      />
                    ) : (
                      <span className="text-muted">Sin imagen</span>
                    )}
                  </td>

                  <td className="fw-semibold">{categoria.titulo}</td>

                  <td>
                    <code>{categoria.slug}</code>
                  </td>
                </tr>
              ))}

              {categoriasFiltradas.length === 0 && (
                <tr>
                  <td colSpan="3" className="text-center py-4 text-muted">
                    No se encontraron categorías.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default TablaCategorias;
