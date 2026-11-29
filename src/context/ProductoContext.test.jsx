import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import api from "../services/api";
import { ProductProvider, useProductos } from "./ProductoContext";

vi.mock("../services/api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    patch: vi.fn(),
  },
}));

const ErrorProducto = () => {
  const { error } = useProductos();
  return <p role="alert">{error}</p>;
};

const AjustadorStock = () => {
  const { productosTodos, ajustarStock } = useProductos();
  const producto = productosTodos[0];

  if (!producto) return null;

  return (
    <>
      <button onClick={() => ajustarStock(producto.id, 1)}>
        Aumentar stock
      </button>
      <p>Stock: {producto.stock}</p>
    </>
  );
};

const GestorProductos = () => {
  const { productosTodos, agregarProducto, editarProducto, eliminarProducto } =
    useProductos();

  return (
    <>
      <button
        onClick={() =>
          agregarProducto({
            id: "GTR2",
            nombre: "Guitarra nueva",
            categoria: "Guitarras",
            categoriaSlug: "guitarras",
            marca: "Marca",
            modelo: "Modelo",
            stock: 3,
            precio: 100,
            imagen: "/guitarra.png",
          })
        }
      >
        Crear
      </button>
      <button
        onClick={() =>
          editarProducto("GTR1", {
            nombre: "Guitarra actualizada",
            marca: "Marca",
            modelo: "Modelo",
            categoria: "Guitarras",
            categoriaSlug: "guitarras",
            stock: 4,
            precio: 200,
            imagen: "/guitarra.png",
          })
        }
      >
        Editar
      </button>
      <button onClick={() => eliminarProducto("GTR1")}>Eliminar</button>
      <output>{JSON.stringify(productosTodos)}</output>
    </>
  );
};

describe("ProductProvider", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("muestra un mensaje entendible cuando se agota el tiempo de espera", async () => {
    api.get.mockRejectedValueOnce({
      code: "ECONNABORTED",
      message: "timeout of 10000ms exceeded",
    });

    render(
      <ProductProvider>
        <ErrorProducto />
      </ProductProvider>,
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Error: no se pudieron cargar los productos",
      );
    });
  });

  it("conserva el mensaje original para otros errores", async () => {
    api.get.mockRejectedValueOnce(new Error("Error de conexión"));

    render(
      <ProductProvider>
        <ErrorProducto />
      </ProductProvider>,
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Error de conexión");
    });
  });

  it("persiste el ajuste de stock antes de actualizar el producto local", async () => {
    api.get.mockResolvedValueOnce({
      data: [{ id: "GTR1", nombre: "Guitarra", stock: 2 }],
    });
    api.patch.mockResolvedValueOnce({ data: {} });

    render(
      <ProductProvider>
        <AjustadorStock />
      </ProductProvider>,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Aumentar stock" }));

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith(
        "/catalogo/GTR1/stock",
        { stock: 3 },
      );
      expect(screen.getByText("Stock: 3")).toBeInTheDocument();
    });
  });

  it("persiste crear, editar y desactivar productos mediante la API", async () => {
    api.get.mockResolvedValueOnce({
      data: [{ id: "GTR1", nombre: "Guitarra", stock: 2 }],
    });
    api.post.mockResolvedValueOnce({
      data: {
        producto: {
          id: "GTR2",
          nombre: "Guitarra nueva",
          categoria_slug: "guitarras",
        },
      },
    });
    api.put.mockResolvedValueOnce({
      data: {
        producto: {
          id: "GTR1",
          nombre: "Guitarra actualizada",
          categoria_slug: "guitarras",
        },
      },
    });
    api.delete.mockResolvedValueOnce({ data: {} });

    render(
      <ProductProvider>
        <GestorProductos />
      </ProductProvider>,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Crear" }));
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        "/catalogo",
        expect.objectContaining({ id: "GTR2", marca: "Marca" }),
      );
      expect(screen.getByText(/GTR2/)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith(
        "/catalogo/GTR1",
        expect.objectContaining({ nombre: "Guitarra actualizada" }),
      );
      expect(screen.getByText(/Guitarra actualizada/)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Eliminar" }));
    await waitFor(() => {
      expect(api.delete).toHaveBeenCalledWith("/catalogo/GTR1");
      expect(screen.queryByText(/Guitarra actualizada/)).not.toBeInTheDocument();
    });
  });
});
