
import { createContext, useContext, useMemo } from "react";
import { useProductos } from "./ProductoContext";
import imagenesCategorias from "../data/imagenesCategorias";

const CategoriasContext = createContext();

export const CategoriasProvider = ({ children }) => {
  const { productosTodos, cargando, error } = useProductos();
  const categorias = useMemo(
    () =>
      Array.from(
        new Map(
          productosTodos
            .filter((producto) => producto.categoriaSlug && producto.categoria)
            .map((producto) => [
              producto.categoriaSlug,
              {
                id: producto.categoriaSlug,
                titulo: producto.categoria,
                slug: producto.categoriaSlug,
                src: imagenesCategorias[producto.categoriaSlug],
              },
            ]),
        ).values(),
      ),
    [productosTodos],
  );

  return (
    <CategoriasContext.Provider
      value={{
        categorias,
        totalCategorias: categorias.length,
        cargando,
        error,
      }}
    >
      {children}
    </CategoriasContext.Provider>
  );
};

export const useCategorias = () => useContext(CategoriasContext);

export default CategoriasProvider;
