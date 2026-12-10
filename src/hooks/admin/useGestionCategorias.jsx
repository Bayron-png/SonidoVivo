import { useMemo, useState } from "react";
import { useCategorias } from "../../context/CategoriaContext";

const mensajeDeError = (error) =>
  error.response?.data?.error ||
  error.response?.data?.message ||
  error.message ||
  "No se pudo completar la operación";

const useGestionCategorias = () => {
  const {
    categorias,
    totalCategorias,
    cargando,
    error,
    cargarCategorias,
    crearCategoria,
    editarCategoria,
    eliminarCategoria,
  } = useCategorias();
  const [busqueda, setBusqueda] = useState("");
  const [categoriaEditando, setCategoriaEditando] = useState(null);
  const [procesando, setProcesando] = useState(false);
  const [errorOperacion, setErrorOperacion] = useState("");
  const [mensaje, setMensaje] = useState("");

  const categoriasFiltradas = useMemo(() => {
    const termino = busqueda.toLowerCase().trim();
    return categorias.filter((categoria) =>
      `${categoria.titulo} ${categoria.slug}`
        .toLowerCase()
        .includes(termino),
    );
  }, [busqueda, categorias]);

  const iniciarEdicion = (categoria) => {
    setErrorOperacion("");
    setMensaje("");
    setCategoriaEditando(categoria);
  };

  const cancelarEdicion = () => {
    setCategoriaEditando(null);
    setErrorOperacion("");
  };

  const guardarCategoria = async ({ nombre, slug }) => {
    const datos = {
      nombre: nombre.trim(),
      slug: slug.trim(),
    };

    if (!datos.nombre || !datos.slug) {
      setErrorOperacion("Completa el nombre y el slug de la categoría.");
      return false;
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(datos.slug)) {
      setErrorOperacion(
        "El slug solo puede contener minúsculas, números y guiones.",
      );
      return false;
    }

    const duplicada = categorias.some(
      (categoria) =>
        categoria.slug.toLowerCase() === datos.slug.toLowerCase() &&
        categoria.id !== categoriaEditando?.id,
    );
    if (duplicada) {
      setErrorOperacion("Ya existe una categoría con ese slug.");
      return false;
    }

    setProcesando(true);
    setErrorOperacion("");
    setMensaje("");

    try {
      if (categoriaEditando) {
        await editarCategoria(categoriaEditando.id, datos);
      } else {
        await crearCategoria(datos);
      }

      const actualizadas = await cargarCategorias();
      if (!actualizadas) {
        setErrorOperacion(
          "El cambio se guardó, pero no se pudo actualizar la lista. Intenta recargarla.",
        );
        return false;
      }

      setCategoriaEditando(null);
      setMensaje(
        categoriaEditando
          ? "Categoría actualizada correctamente."
          : "Categoría creada correctamente.",
      );
      return true;
    } catch (errorGuardar) {
      setErrorOperacion(mensajeDeError(errorGuardar));
      return false;
    } finally {
      setProcesando(false);
    }
  };

  const borrarCategoria = async (categoria) => {
    if (!window.confirm(`¿Eliminar la categoría "${categoria.titulo}"?`)) {
      return false;
    }

    setProcesando(true);
    setErrorOperacion("");
    setMensaje("");

    try {
      await eliminarCategoria(categoria.id);
      const actualizadas = await cargarCategorias();
      if (!actualizadas) {
        setErrorOperacion(
          "La categoría se eliminó, pero no se pudo actualizar la lista. Intenta recargarla.",
        );
        return false;
      }

      setMensaje("Categoría eliminada correctamente.");
      return true;
    } catch (errorEliminar) {
      setErrorOperacion(mensajeDeError(errorEliminar));
      return false;
    } finally {
      setProcesando(false);
    }
  };

  return {
    categorias,
    totalCategorias,
    categoriasFiltradas,
    cargando,
    error,
    cargarCategorias,
    busqueda,
    setBusqueda,
    categoriaEditando,
    iniciarEdicion,
    cancelarEdicion,
    guardarCategoria,
    borrarCategoria,
    procesando,
    errorOperacion,
    mensaje,
  };
};

export default useGestionCategorias;
