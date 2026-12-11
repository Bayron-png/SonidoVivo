
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import ProductosLista from "./ProductosLista";

const { agregarAlCarritoMock } = vi.hoisted(() => ({
  agregarAlCarritoMock: vi.fn(),
}));

const { productosMock } = vi.hoisted(() => ({
  productosMock: [
    {
      id: "GA005",
      nombre: "Guitarra 3/4 Niños",
      categoria: "Guitarras Acústicas",
      categoriaSlug: "guitarras-acusticas",
      marca: "Yamaha",
      modelo: "JR1",
      stock: 6,
      precio: 79990,
      descripcion: "Tamaño reducido para niños de 6 a 10 años.",
      imagen: "/productos/guitarras-acusticas/ga005.png",
    },
  ],
}));

vi.mock("../../../context/ProductoContext", () => ({
  useProductos: () => ({
    productos: productosMock,
  }),
}));

vi.mock("../../../context/CarritoContext", () => ({
  useCart: () => ({
    agregarAlCarrito: agregarAlCarritoMock,
    obtenerStockDisponible: (productoId) =>
      productosMock.find((p) => p.id === productoId)?.stock ?? 0,
  }),
}));

describe("Pruebas del componente ProductosLista", () => {
  it("Muestra los productos recibidos", () => {
    render(
      <MemoryRouter>
        <ProductosLista />
      </MemoryRouter>,
    );

    expect(
      screen.getByText("Guitarra 3/4 Niños"),
    ).toBeInTheDocument();
  });

  it("No muestra un producto inexistente", () => {
    render(
      <MemoryRouter>
        <ProductosLista />
      </MemoryRouter>,
    );

    expect(
      screen.queryByText("Producto inexistente"),
    ).not.toBeInTheDocument();
  });

  it("Muestra un mensaje cuando no hay productos", () => {
    render(
      <MemoryRouter>
        <ProductosLista productos={[]} />
      </MemoryRouter>,
    );

    expect(
      screen.getByText(
        "No se encontraron productos con la búsqueda y los filtros seleccionados.",
      ),
    ).toBeInTheDocument();
  });

  it("Muestra el stock disponible del producto", () => {
    render(
      <MemoryRouter>
        <ProductosLista />
      </MemoryRouter>,
    );

    expect(
      screen.getByText("Stock disponible: 6"),
    ).toBeInTheDocument();
  });
});
