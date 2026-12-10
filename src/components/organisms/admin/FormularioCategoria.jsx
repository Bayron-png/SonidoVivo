import { useState } from "react";

const FormularioCategoria = ({
  categoriaEditando,
  onGuardar,
  onCancelar,
  procesando,
}) => {
  const [nombre, setNombre] = useState(categoriaEditando?.titulo ?? "");
  const [slug, setSlug] = useState(categoriaEditando?.slug ?? "");

  const handleSubmit = (event) => {
    event.preventDefault();
    onGuardar({ nombre, slug });
  };

  return (
    <section className="card shadow-sm border-0 mb-4" aria-labelledby="formulario-categoria-titulo">
      <div className="card-body p-4">
        <h2 id="formulario-categoria-titulo" className="h5 fw-bold mb-3">
          {categoriaEditando ? "Editar categoría" : "Crear categoría"}
        </h2>
        <form onSubmit={handleSubmit}>
          <div className="row">
            <div className="col-md-6 mb-3">
              <label htmlFor="categoria-nombre" className="form-label fw-semibold">
                Nombre
              </label>
              <input
                id="categoria-nombre"
                className="form-control"
                value={nombre}
                onChange={(event) => setNombre(event.target.value)}
                placeholder="Ej: Guitarras eléctricas"
                maxLength={100}
                required
                disabled={procesando}
              />
            </div>
            <div className="col-md-6 mb-3">
              <label htmlFor="categoria-slug" className="form-label fw-semibold">
                Slug
              </label>
              <input
                id="categoria-slug"
                className="form-control"
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
                placeholder="Ej: guitarras-electricas"
                maxLength={100}
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                title="Usa minúsculas, números y guiones."
                required
                disabled={procesando}
              />
              <div className="form-text">
                Usa minúsculas, números y guiones, sin espacios ni tildes.
              </div>
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2">
            {categoriaEditando && (
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={onCancelar}
                disabled={procesando}
              >
                Cancelar
              </button>
            )}
            <button
              type="submit"
              className="btn btn-primary"
              disabled={procesando}
            >
              {procesando
                ? "Guardando..."
                : categoriaEditando
                  ? "Guardar cambios"
                  : "Crear categoría"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};

export default FormularioCategoria;
