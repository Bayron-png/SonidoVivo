
import { useMemo, useState } from "react";
import { useCategorias } from "../../context/CategoriaContext";

const useGestionCategorias = () => {
  const { categorias, totalCategorias, cargando, error } = useCategorias();
  const [busqueda, setBusqueda] = useState("");
  const categoriasFiltradas = useMemo(() => {
    const termino = busqueda.toLowerCase().trim();
    return categorias.filter((categoria) =>
      `${categoria.titulo} ${categoria.slug}`
        .toLowerCase()
        .includes(termino),
    );
  }, [busqueda, categorias]);

  return {
    categorias,
    totalCategorias,
    categoriasFiltradas,
    cargando,
    error,
    busqueda,
    setBusqueda,
  };
};

export default useGestionCategorias;
