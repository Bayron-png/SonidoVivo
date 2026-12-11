
import { describe, it, expect, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import CarritoProvider, { useCart } from "./CarritoContext";

const { productosMock } = vi.hoisted(() => ({
  productosMock: [
    {
      id: "GA001",
      nombre: "Guitarra acústica",
      precio: 100000,
      stock: 3,
    },
    {
      id: "GA002",
      nombre: "Guitarra eléctrica",
      precio: 150000,
      stock: 2,
    },
    {
      id: "GA003",
      nombre: "Producto agotado",
      precio: 50000,
      stock: 0,
    },
  ],
}));

vi.mock("./ProductoContext", () => ({
  useProductos: () => ({
    productosTodos: productosMock,
  }),
}));

const renderCarrito = () =>
  renderHook(() => useCart(), {
    wrapper: CarritoProvider,
  });

describe("CarritoContext", () => {
  it("Inicia con el carrito vacío y total cero", () => {
    const { result } = renderCarrito();

    expect(result.current.carrito).toEqual([]);
    expect(result.current.subtotal).toBe(0);
    expect(result.current.total).toBe(0);
    expect(result.current.tipoEnvio).toBe("retiro");
  });

  it("Agrega un producto al carrito", () => {
    const { result } = renderCarrito();

    act(() => {
      result.current.agregarAlCarrito("GA001");
    });

    expect(result.current.carrito).toHaveLength(1);
    expect(result.current.carrito[0].id).toBe("GA001");
    expect(result.current.carrito[0].cantidad).toBe(1);
  });

  it("Incrementa la cantidad de un producto existente", () => {
    const { result } = renderCarrito();

    act(() => {
      result.current.agregarAlCarrito("GA001");
      result.current.agregarAlCarrito("GA001");
    });

    expect(result.current.carrito).toHaveLength(1);
    expect(result.current.carrito[0].cantidad).toBe(2);
  });

  it("Impide superar el stock disponible", () => {
    const { result } = renderCarrito();

    act(() => {
      for (let i = 0; i < 4; i++) {
        result.current.agregarAlCarrito("GA001");
      }
    });

    expect(result.current.carrito[0].cantidad).toBe(3);
    expect(result.current.obtenerStockDisponible("GA001")).toBe(0);
  });

  it("No agrega un producto inexistente", () => {
    const { result } = renderCarrito();

    act(() => {
      result.current.agregarAlCarrito("INEXISTENTE");
    });

    expect(result.current.carrito).toHaveLength(0);
  });

  it("No agrega un producto agotado", () => {
    const { result } = renderCarrito();

    act(() => {
      result.current.agregarAlCarrito("GA003");
    });

    expect(result.current.carrito).toHaveLength(0);
  });

  it("Calcula el stock restante considerando el carrito", () => {
    const { result } = renderCarrito();

    act(() => {
      result.current.agregarAlCarrito("GA001");
      result.current.agregarAlCarrito("GA001");
    });

    expect(result.current.obtenerStockDisponible("GA001")).toBe(1);
  });

  it("Devuelve stock cero para un producto inexistente", () => {
    const { result } = renderCarrito();

    expect(
      result.current.obtenerStockDisponible("INEXISTENTE"),
    ).toBe(0);
  });

  it("Disminuye la cantidad de un producto", () => {
    const { result } = renderCarrito();

    act(() => {
      result.current.agregarAlCarrito("GA001");
      result.current.agregarAlCarrito("GA001");
    });

    act(() => {
      result.current.disminuirCantidad("GA001");
    });

    expect(result.current.carrito[0].cantidad).toBe(1);
    expect(result.current.obtenerStockDisponible("GA001")).toBe(2);
  });

  it("Elimina el producto cuando su cantidad llega a cero", () => {
    const { result } = renderCarrito();

    act(() => {
      result.current.agregarAlCarrito("GA001");
    });

    act(() => {
      result.current.disminuirCantidad("GA001");
    });

    expect(result.current.carrito).toHaveLength(0);
  });

  it("Elimina completamente un producto del carrito", () => {
    const { result } = renderCarrito();

    act(() => {
      result.current.agregarAlCarrito("GA001");
      result.current.agregarAlCarrito("GA002");
    });

    act(() => {
      result.current.eliminarDelCarrito("GA001");
    });

    expect(result.current.carrito).toHaveLength(1);
    expect(result.current.carrito[0].id).toBe("GA002");
  });

  it("Calcula correctamente el subtotal de varios productos", () => {
    const { result } = renderCarrito();

    act(() => {
      result.current.agregarAlCarrito("GA001");
      result.current.agregarAlCarrito("GA001");
      result.current.agregarAlCarrito("GA002");
    });

    expect(result.current.subtotal).toBe(350000);
    expect(result.current.total).toBe(350000);
  });

  it("Aplica el costo de envío a domicilio", () => {
    const { result } = renderCarrito();

    act(() => {
      result.current.agregarAlCarrito("GA001");
      result.current.setTipoEnvio("domicilio");
    });

    expect(result.current.subtotal).toBe(100000);
    expect(result.current.costoEnvio).toBe(3500);
    expect(result.current.total).toBe(103500);
  });

  it("No aplica costo de envío al retirar en tienda", () => {
    const { result } = renderCarrito();

    act(() => {
      result.current.agregarAlCarrito("GA001");
      result.current.setTipoEnvio("retiro");
    });

    expect(result.current.costoEnvio).toBe(0);
    expect(result.current.total).toBe(100000);
  });

  it("Vacía el carrito y restablece el tipo de envío", () => {
    const { result } = renderCarrito();

    act(() => {
      result.current.agregarAlCarrito("GA001");
      result.current.setTipoEnvio("domicilio");
    });

    act(() => {
      result.current.vaciarCarrito();
    });

    expect(result.current.carrito).toEqual([]);
    expect(result.current.tipoEnvio).toBe("retiro");
    expect(result.current.subtotal).toBe(0);
    expect(result.current.costoEnvio).toBe(0);
    expect(result.current.total).toBe(0);
  });
});
