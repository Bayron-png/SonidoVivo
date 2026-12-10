import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "../services/api";
import imagenesCategorias from "../data/imagenesCategorias";

const CategoriasContext = createContext();

const normalizarCategoria = (categoria) => {
  const titulo = categoria.nombre ?? categoria.titulo ?? categoria.name;
  const slug = categoria.slug ?? categoria.categoria_slug;

  if (categoria.id == null || !titulo || !slug) {
    throw new Error("La API devolvió una categoría con datos incompletos");
  }

  return {
    ...categoria,
    id: categoria.id,
    nombre: titulo,
    titulo,
    slug,
    src: categoria.imagen ?? categoria.src ?? imagenesCategorias[slug],
  };
};

const obtenerListaCategorias = (data) => {
  const categorias = Array.isArray(data) ? data : data?.categorias;

  if (!Array.isArray(categorias)) {
    throw new Error("La API no devolvió una lista de categorías");
  }

  return categorias.map(normalizarCategoria);
};

export const CategoriasProvider = ({ children }) => {
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargarCategorias = useCallback(async () => {
    setCargando(true);
    setError("");

    try {
      const { data } = await api.get("/categorias");
      setCategorias(obtenerListaCategorias(data));
      return true;
    } catch (errorCarga) {
      setError(
        errorCarga.response?.data?.error ||
          errorCarga.response?.data?.message ||
          errorCarga.message ||
          "No se pudieron cargar las categorías",
      );
      return false;
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarCategorias();
  }, [cargarCategorias]);

  const crearCategoria = (categoria) =>
    api.post("/categorias", {
      nombre: categoria.nombre.trim(),
      slug: categoria.slug.trim(),
    });

  const editarCategoria = (id, categoria) => {
    if (id == null) {
      throw new Error("La categoría no tiene un ID válido");
    }

    return api.put(`/categorias/${encodeURIComponent(id)}`, {
      nombre: categoria.nombre.trim(),
      slug: categoria.slug.trim(),
    });
  };

  const eliminarCategoria = (id) => {
    if (id == null) {
      throw new Error("La categoría no tiene un ID válido");
    }

    return api.delete(`/categorias/${encodeURIComponent(id)}`);
  };

  return (
    <CategoriasContext.Provider
      value={{
        categorias,
        totalCategorias: categorias.length,
        cargando,
        error,
        cargarCategorias,
        crearCategoria,
        editarCategoria,
        eliminarCategoria,
      }}
    >
      {children}
    </CategoriasContext.Provider>
  );
};

export const useCategorias = () => useContext(CategoriasContext);

export default CategoriasProvider;
