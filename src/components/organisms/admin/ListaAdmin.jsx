import React, { useState } from "react";
import { useProductos } from "../../../context/ProductoContext";
import { useCategorias } from "../../../context/CategoriaContext";
import TablaProductos from "./TablaProductos";
import FormularioProducto from "./FormularioProducto";

const estadoInicialFormulario = {
  id: "",
  nombre: "",
  marca: "",
  modelo: "",
  categoria: "",
  categoriaSlug: "",
  precio: "",
  stock: "",
  imagen: "",
  descripcion: ""
};

// Componente padre: es el dueño de los datos del formulario. Decide cuándo
// se muestra, con qué datos, y qué pasa al guardar. FormularioProducto solo
// los muestra y valida.
const ListaAdmin = () => {
  const {
    productos = [],
    agregarProducto,
    editarProducto,
    eliminarProducto
  } = useProductos();
  const { categorias } = useCategorias();

  const [modalFormulario, setModalFormulario] = useState(false);
  const [esEdicion, setEsEdicion] = useState(false);
  const [idProductoEdicion, setIdProductoEdicion] = useState(null); 
  const [formData, setFormData] = useState(estadoInicialFormulario);
  const [datosOriginales, setDatosOriginales] = useState(null); 

  // Modal de confirmación
  const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);
  const [mensajeConfirmacion, setMensajeConfirmacion] = useState("");
  const [errorAccion, setErrorAccion] = useState("");
  const [procesando, setProcesando] = useState(false);

  const handleChangeForm = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  // Llevar al usuario hasta el formulario
  const irAlFormulario = () => {
    setTimeout(() => {
      const formulario = document.getElementById("formulario-producto");

      if (formulario) {
        formulario.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      }
    }, 100);
  };

  // Agregar producto
  const handleNuevoProducto = () => {
    setEsEdicion(false);
    setIdProductoEdicion(null);
    setFormData(estadoInicialFormulario);
    setDatosOriginales(null);
    setModalFormulario(true);

    irAlFormulario();
  };

  // Editar producto
  const handleEditar = (producto) => {
    setEsEdicion(true);
    setIdProductoEdicion(producto.id);

    const datos = {
      id: producto.id,
      nombre: producto.nombre || "",
      marca: producto.marca || "",
      modelo: producto.modelo || "",
      categoria: producto.categoria || "",
      categoriaSlug: producto.categoriaSlug || "",
      precio: producto.precio ?? 0,
      stock: producto.stock ?? 0,
      imagen: producto.imagen || "",
      descripcion: producto.descripcion || "",
    };

    setFormData(datos);
    setDatosOriginales(datos);

    setModalFormulario(true);
    irAlFormulario();
  };

  // Guardar producto
  const handleSubmitForm = async (e) => {
    e.preventDefault();

    const categoriaSeleccionada = categorias.find(
      (categoria) => categoria.slug === formData.categoriaSlug
    );

    const productoData = {
      ...formData,
      id: String(formData.id).trim().toUpperCase(),
      categoria: categoriaSeleccionada?.titulo || "",
      categoriaSlug: formData.categoriaSlug,
      marca: String(formData.marca).trim(),
      precio: Number(formData.precio),
      stock: Number(formData.stock)
    };

    setProcesando(true);
    setErrorAccion("");

    try {
      if (esEdicion) {
        await editarProducto(idProductoEdicion, productoData);
        setMensajeConfirmacion(
          `Producto "${productoData.nombre}" modificado correctamente.`
        );
      } else {
        await agregarProducto(productoData);
        setMensajeConfirmacion(
          `Producto "${productoData.nombre}" añadido correctamente.`
        );
      }

      setModalFormulario(false);
      setFormData(estadoInicialFormulario);
      setMostrarConfirmacion(true);
    } catch (error) {
      setErrorAccion(
        error.response?.data?.error || "No se pudo guardar el producto."
      );
    } finally {
      setProcesando(false);
    }
  };

  const handleEliminar = async (id) => {
    setErrorAccion("");
    try {
      await eliminarProducto(id);
      return true;
    } catch (error) {
      setErrorAccion(
        error.response?.data?.error || "No se pudo eliminar el producto."
      );
      return false;
    }
  };

  // Cerrar confirmación
  const cerrarConfirmacion = () => {
    setMostrarConfirmacion(false);
    setMensajeConfirmacion("");
  };

  const camposEditables = [
    "id", "nombre", "marca", "modelo", "categoriaSlug",
    "precio", "stock", "imagen", "descripcion"
  ];

  const hayCambios =
    !datosOriginales ||
    camposEditables.some(
      (campo) =>
        String(formData[campo] ?? "") !== String(datosOriginales[campo] ?? "")
  );

  return (
    <div className="mt-4">
      {errorAccion && (
        <div className="alert alert-danger" role="alert">
          {errorAccion}
        </div>
      )}

      {/* Tabla de productos */}
      <TablaProductos
        productos={productos}
        onEditar={handleEditar}
        onEliminar={handleEliminar}
        onNuevoProducto={handleNuevoProducto}
      />

      {/* Formulario */}
      {modalFormulario && (
      <FormularioProducto
        mostrar={modalFormulario}
        onCancel={() => setModalFormulario(false)}
        formData={formData}
        onChange={handleChangeForm}
        onSubmit={handleSubmitForm}
        esEdicion={esEdicion}
        sinCambios={esEdicion && !hayCambios}
        procesando={procesando}
      />
      )}
      
      {/* Modal de confirmación */}
      {mostrarConfirmacion && (
        <>
          <div
            className="modal fade show d-block"
            tabIndex="-1"
            role="dialog"
            aria-modal="true"
          >
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content">

                <div className="modal-header">
                  <h5 className="modal-title">
                    Operación exitosa
                  </h5>

                  <button
                    type="button"
                    className="btn-close"
                    onClick={cerrarConfirmacion}
                    aria-label="Cerrar"
                  ></button>
                </div>

                <div className="modal-body text-center">
                  <div className="fs-1 mb-3">
                    ✓
                  </div>

                  <p className="mb-0">
                    {mensajeConfirmacion}
                  </p>
                </div>

                <div className="modal-footer justify-content-center">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={cerrarConfirmacion}
                  >
                    Aceptar
                  </button>
                </div>

              </div>
            </div>
          </div>

          <div
            className="modal-backdrop fade show"
            onClick={cerrarConfirmacion}
          ></div>
        </>
      )}

    </div>
  );
};

export default ListaAdmin;