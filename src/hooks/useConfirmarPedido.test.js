
import {
    describe,
    it,
    expect,
    vi,
    beforeEach,
} from "vitest";

import { renderHook, act } from "@testing-library/react";

import { useConfirmarPedido } from "./useConfirmarPedido";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CarritoContext";
import { useProductos } from "../context/ProductoContext";
import { crearPedido } from "../services/pedidos";

vi.mock("../context/AuthContext", () => ({
    useAuth: vi.fn(),
}));

vi.mock("../context/CarritoContext", () => ({
    useCart: vi.fn(),
}));

vi.mock("../context/ProductoContext", () => ({
    useProductos: vi.fn(),
}));

vi.mock("../services/pedidos", () => ({
    crearPedido: vi.fn(),
}));

const vaciarCarritoMock = vi.fn();
const cargarProductosMock = vi.fn();

const usuarioMock = {
    id: 3,
    nombre: "Cliente Prueba",
    rol: "cliente",
};

const carritoMock = [
    {
        id: "GA002",
        nombre: "Guitarra Acústica Dreadnought",
        precio: 189990,
        cantidad: 2,
        stock: 5,
    },
];

const pedidoMock = {
    id: 2,
    estado: "Pendiente",
    total: 379980,
};

const crearErrorStock = () =>
    Object.assign(new Error("Stock insuficiente"), {
        response: {
            status: 409,
            data: {
                error: "Stock insuficiente para GA002",
            },
        },
    });

const crearPromesaPendiente = () => {
    let resolver;

    const promesa = new Promise((resolve) => {
        resolver = resolve;
    });

    return { promesa, resolver };
};

describe("useConfirmarPedido", () => {
    beforeEach(() => {
        vi.resetAllMocks();

        useAuth.mockReturnValue({
            usuario: usuarioMock,
        });

        useCart.mockReturnValue({
            carrito: carritoMock,
            tipoEnvio: "retiro",
            vaciarCarrito: vaciarCarritoMock,
        });

        useProductos.mockReturnValue({
            cargarProductos: cargarProductosMock,
        });

        cargarProductosMock.mockResolvedValue(undefined);

        crearPedido.mockResolvedValue({
            pedido: pedidoMock,
        });
    });

    it("Inicia sin errores ni pedidos confirmados", () => {
        const { result } = renderHook(useConfirmarPedido);

        expect(result.current.confirmando).toBe(false);
        expect(result.current.errorPedido).toBe("");
        expect(result.current.pedidoCreado).toBe(false);
    });

    it("Impide comprar sin iniciar sesión", async () => {
        useAuth.mockReturnValue({
            usuario: null,
        });

        const { result } = renderHook(useConfirmarPedido);

        await act(async () => {
            await result.current.onConfirmarPedido();
        });

        expect(result.current.errorPedido).toBe(
            "Debes iniciar sesión para comprar.",
        );

        expect(crearPedido).not.toHaveBeenCalled();
    });

    it("Impide realizar pedidos como administrador", async () => {
        useAuth.mockReturnValue({
            usuario: { rol: "administrador" },
        });

        const { result } = renderHook(useConfirmarPedido);

        await act(async () => {
            await result.current.onConfirmarPedido();
        });

        expect(result.current.errorPedido).toBe(
            "Solo los clientes pueden realizar pedidos.",
        );

        expect(crearPedido).not.toHaveBeenCalled();
    });

    it("Impide realizar pedidos como vendedor", async () => {
        useAuth.mockReturnValue({
            usuario: { rol: "vendedor" },
        });

        const { result } = renderHook(useConfirmarPedido);

        await act(async () => {
            await result.current.onConfirmarPedido();
        });

        expect(result.current.errorPedido).toBe(
            "Solo los clientes pueden realizar pedidos.",
        );

        expect(crearPedido).not.toHaveBeenCalled();
    });

    it("No envía pedidos cuando el carrito está vacío", async () => {
        useCart.mockReturnValue({
            carrito: [],
            tipoEnvio: "retiro",
            vaciarCarrito: vaciarCarritoMock,
        });

        const { result } = renderHook(useConfirmarPedido);

        await act(async () => {
            await result.current.onConfirmarPedido();
        });

        expect(crearPedido).not.toHaveBeenCalled();
        expect(result.current.pedidoCreado).toBe(false);
        expect(result.current.confirmando).toBe(false);
    });

    it("Confirma correctamente un pedido válido", async () => {
        const { result } = renderHook(useConfirmarPedido);

        await act(async () => {
            await result.current.onConfirmarPedido();
        });

        expect(result.current.pedidoCreado).toBe(true);
        expect(result.current.errorPedido).toBe("");
        expect(result.current.confirmando).toBe(false);
    });

    it("Envía el carrito y el tipo de envío correctos", async () => {
        useCart.mockReturnValue({
            carrito: carritoMock,
            tipoEnvio: "domicilio",
            vaciarCarrito: vaciarCarritoMock,
        });

        const { result } = renderHook(useConfirmarPedido);

        await act(async () => {
            await result.current.onConfirmarPedido();
        });

        expect(crearPedido).toHaveBeenCalledWith(
            carritoMock,
            "domicilio",
        );
    });

    it("Vacía el carrito después de una compra exitosa", async () => {
        const { result } = renderHook(useConfirmarPedido);

        await act(async () => {
            await result.current.onConfirmarPedido();
        });

        expect(vaciarCarritoMock).toHaveBeenCalledTimes(1);
    });

    it("Actualiza el catálogo después de confirmar el pedido", async () => {
        const { result } = renderHook(useConfirmarPedido);

        await act(async () => {
            await result.current.onConfirmarPedido();
        });

        expect(cargarProductosMock).toHaveBeenCalledTimes(1);
    });

    it("Muestra el mensaje del backend cuando no hay stock suficiente", async () => {
        crearPedido.mockRejectedValueOnce(crearErrorStock());

        const { result } = renderHook(useConfirmarPedido);

        await act(async () => {
            await result.current.onConfirmarPedido();
        });

        expect(result.current.errorPedido).toBe(
            "Stock insuficiente para GA002",
        );

        expect(result.current.pedidoCreado).toBe(false);
        expect(result.current.confirmando).toBe(false);
    });

    it("No vacía el carrito cuando el pedido es rechazado", async () => {
        crearPedido.mockRejectedValueOnce(crearErrorStock());

        const { result } = renderHook(useConfirmarPedido);

        await act(async () => {
            await result.current.onConfirmarPedido();
        });

        expect(vaciarCarritoMock).not.toHaveBeenCalled();
        expect(cargarProductosMock).toHaveBeenCalledTimes(1);
    });

    it("Muestra un mensaje genérico ante un error de conexión", async () => {
        crearPedido.mockRejectedValueOnce(
            new Error("Network Error"),
        );

        const { result } = renderHook(useConfirmarPedido);

        await act(async () => {
            await result.current.onConfirmarPedido();
        });

        expect(result.current.errorPedido).toBe(
            "No fue posible confirmar el pedido.",
        );

        expect(result.current.confirmando).toBe(false);
        expect(vaciarCarritoMock).not.toHaveBeenCalled();
    });

    it("Mantiene el estado de carga mientras la petición está pendiente", async () => {
        const { promesa, resolver } = crearPromesaPendiente();

        crearPedido.mockReturnValueOnce(promesa);

        const { result } = renderHook(useConfirmarPedido);

        let operacion;

        act(() => {
            operacion = result.current.onConfirmarPedido();
        });

        expect(result.current.confirmando).toBe(true);
        expect(result.current.pedidoCreado).toBe(false);

        await act(async () => {
            resolver({ pedido: pedidoMock });
            await operacion;
        });

        expect(result.current.confirmando).toBe(false);
        expect(result.current.pedidoCreado).toBe(true);
    });

    it("Evita otra confirmación mientras existe una petición en curso", async () => {
        const { promesa, resolver } = crearPromesaPendiente();

        crearPedido.mockReturnValueOnce(promesa);

        const { result } = renderHook(useConfirmarPedido);

        let operacion;

        act(() => {
            operacion = result.current.onConfirmarPedido();
        });

        expect(result.current.confirmando).toBe(true);

        await act(async () => {
            await result.current.onConfirmarPedido();
        });

        expect(crearPedido).toHaveBeenCalledTimes(1);

        await act(async () => {
            resolver({ pedido: pedidoMock });
            await operacion;
        });

        expect(result.current.confirmando).toBe(false);
        expect(result.current.pedidoCreado).toBe(true);
    });
});
