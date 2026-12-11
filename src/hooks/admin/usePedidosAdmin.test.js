
import {
    describe,
    it,
    expect,
    vi,
    beforeEach,
} from "vitest";

import {
    renderHook,
    act,
    waitFor,
} from "@testing-library/react";

import { usePedidosAdmin } from "./usePedidosAdmin";

import {
    cambiarEstadoPedido,
    obtenerPedidosAdmin,
} from "../../services/pedidos";

vi.mock("../../services/pedidos", () => ({
    cambiarEstadoPedido: vi.fn(),
    obtenerPedidosAdmin: vi.fn(),
}));

const pedidosMock = [
    {
        id: 1,
        cliente_nombre: "Cliente Uno",
        estado: "Pendiente",
        total: 100000,
    },
    {
        id: 2,
        cliente_nombre: "Cliente Dos",
        estado: "Cancelado",
        total: 379980,
    },
];

const crearErrorHttp = (status, mensaje) =>
    Object.assign(new Error(mensaje), {
        response: {
            status,
            data: {
                error: mensaje,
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

describe("usePedidosAdmin", () => {
    beforeEach(() => {
        vi.resetAllMocks();

        obtenerPedidosAdmin.mockResolvedValue(
            pedidosMock,
        );
    });

    it("Carga los pedidos automáticamente al montar el hook", async () => {
        const { result } = renderHook(usePedidosAdmin);

        await waitFor(() => {
            expect(result.current.cargando).toBe(false);
        });

        expect(obtenerPedidosAdmin).toHaveBeenCalledTimes(1);
    });

    it("Almacena correctamente los pedidos recibidos", async () => {
        const { result } = renderHook(usePedidosAdmin);

        await waitFor(() => {
            expect(result.current.pedidos).toEqual(
                pedidosMock,
            );
        });

        expect(result.current.error).toBe("");
        expect(result.current.cargando).toBe(false);
    });

    it("Devuelve un listado vacío cuando no existen pedidos", async () => {
        obtenerPedidosAdmin.mockResolvedValueOnce([]);

        const { result } = renderHook(usePedidosAdmin);

        await waitFor(() => {
            expect(result.current.cargando).toBe(false);
        });

        expect(result.current.pedidos).toEqual([]);
        expect(result.current.error).toBe("");
    });

    it("Mantiene el estado de carga mientras la consulta está pendiente", async () => {
        const { promesa, resolver } =
            crearPromesaPendiente();

        obtenerPedidosAdmin.mockReturnValueOnce(
            promesa,
        );

        const { result } = renderHook(usePedidosAdmin);

        expect(result.current.cargando).toBe(true);
        expect(result.current.pedidos).toEqual([]);

        await act(async () => {
            resolver(pedidosMock);
            await promesa;
        });

        expect(result.current.cargando).toBe(false);
        expect(result.current.pedidos).toEqual(
            pedidosMock,
        );
    });

    it("Muestra el mensaje de error recibido desde el backend", async () => {
        obtenerPedidosAdmin.mockRejectedValueOnce(
            crearErrorHttp(403, "Acceso denegado"),
        );

        const { result } = renderHook(usePedidosAdmin);

        await waitFor(() => {
            expect(result.current.error).toBe(
                "Acceso denegado",
            );
        });

        expect(result.current.cargando).toBe(false);
        expect(result.current.pedidos).toEqual([]);
    });

    it("Muestra un mensaje genérico ante un error de conexión", async () => {
        obtenerPedidosAdmin.mockRejectedValueOnce(
            new Error("Network Error"),
        );

        const { result } = renderHook(usePedidosAdmin);

        await waitFor(() => {
            expect(result.current.error).toBe(
                "No se pudieron cargar los pedidos.",
            );
        });

        expect(result.current.cargando).toBe(false);
    });

    it("Actualiza el listado al volver a cargar los pedidos", async () => {
        const { result } = renderHook(usePedidosAdmin);

        await waitFor(() => {
            expect(result.current.cargando).toBe(false);
        });

        const nuevosPedidos = [
            ...pedidosMock,
            {
                id: 3,
                estado: "Pendiente",
                total: 50000,
            },
        ];

        obtenerPedidosAdmin.mockResolvedValueOnce(
            nuevosPedidos,
        );

        await act(async () => {
            await result.current.cargarPedidos();
        });

        expect(result.current.pedidos).toEqual(
            nuevosPedidos,
        );

        expect(obtenerPedidosAdmin).toHaveBeenCalledTimes(2);
    });

    it("Limpia el error anterior al reintentar correctamente", async () => {
        obtenerPedidosAdmin.mockRejectedValueOnce(
            new Error("Network Error"),
        );

        const { result } = renderHook(usePedidosAdmin);

        await waitFor(() => {
            expect(result.current.error).toBe(
                "No se pudieron cargar los pedidos.",
            );
        });

        await act(async () => {
            await result.current.cargarPedidos();
        });

        expect(result.current.error).toBe("");
        expect(result.current.pedidos).toEqual(
            pedidosMock,
        );
        expect(result.current.cargando).toBe(false);
    });

    it("Actualiza correctamente el estado de un pedido", async () => {
        const { result } = renderHook(usePedidosAdmin);

        await waitFor(() => {
            expect(result.current.cargando).toBe(false);
        });

        const pedidoActualizado = {
            id: 2,
            estado: "Confirmado",
        };

        cambiarEstadoPedido.mockResolvedValueOnce(
            pedidoActualizado,
        );

        await act(async () => {
            await expect(
                result.current.actualizarEstadoPedido(
                    2,
                    "Confirmado",
                ),
            ).resolves.toEqual(pedidoActualizado);
        });

        expect(cambiarEstadoPedido).toHaveBeenCalledWith(
            2,
            "Confirmado",
        );

        expect(
            result.current.pedidos.find(
                (pedido) => pedido.id === 2,
            ).estado,
        ).toBe("Confirmado");
    });

    it("Conserva los demás pedidos al actualizar uno", async () => {
        const { result } = renderHook(usePedidosAdmin);

        await waitFor(() => {
            expect(result.current.cargando).toBe(false);
        });

        cambiarEstadoPedido.mockResolvedValueOnce({
            id: 2,
            estado: "Confirmado",
        });

        await act(async () => {
            await result.current.actualizarEstadoPedido(
                2,
                "Confirmado",
            );
        });

        expect(
            result.current.pedidos.find(
                (pedido) => pedido.id === 1,
            ),
        ).toEqual(pedidosMock[0]);

        expect(result.current.pedidos).toHaveLength(2);
    });

    it("Conserva los campos originales ante una respuesta parcial", async () => {
        const { result } = renderHook(usePedidosAdmin);

        await waitFor(() => {
            expect(result.current.cargando).toBe(false);
        });

        cambiarEstadoPedido.mockResolvedValueOnce({
            id: 2,
            estado: "Confirmado",
        });

        await act(async () => {
            await result.current.actualizarEstadoPedido(
                2,
                "Confirmado",
            );
        });

        const pedido = result.current.pedidos.find(
            (item) => item.id === 2,
        );

        expect(pedido.estado).toBe("Confirmado");
        expect(pedido.total).toBe(379980);
        expect(pedido.cliente_nombre).toBe(
            "Cliente Dos",
        );
    });

    it("Propaga el conflicto 409 y conserva el estado del pedido", async () => {
        const { result } = renderHook(usePedidosAdmin);

        await waitFor(() => {
            expect(result.current.cargando).toBe(false);
        });

        const error = crearErrorHttp(
            409,
            "Stock insuficiente para reactivar GA002",
        );

        cambiarEstadoPedido.mockRejectedValueOnce(
            error,
        );

        await act(async () => {
            await expect(
                result.current.actualizarEstadoPedido(
                    2,
                    "Confirmado",
                ),
            ).rejects.toBe(error);
        });

        expect(result.current.pedidos).toEqual(
            pedidosMock,
        );

        expect(
            result.current.pedidos.find(
                (pedido) => pedido.id === 2,
            ).estado,
        ).toBe("Cancelado");
    });
});
