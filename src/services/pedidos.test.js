
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import api from "./api";

import {
  crearPedido,
  obtenerMisPedidos,
  obtenerPedidosAdmin,
  cambiarEstadoPedido,
  obtenerPedido,
} from "./pedidos";

vi.mock("./api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

const carritoMock = [
  {
    id: "GA001",
    nombre: "Guitarra acústica",
    precio: 100000,
    cantidad: 2,
    stock: 5,
  },
  {
    id: "GA002",
    nombre: "Guitarra eléctrica",
    precio: 150000,
    cantidad: 1,
    stock: 3,
  },
];

const pedidoMock = {
  id: 2,
  estado: "Pendiente",
  total: 350000,
};

const crearErrorHttp = (status, mensaje) =>
  Object.assign(new Error(mensaje), {
    response: {
      status,
      data: {
        error: mensaje,
      },
    },
  });

beforeEach(() => {
  vi.resetAllMocks();
});

describe("crearPedido", () => {
  it("Crea un pedido correctamente", async () => {
    api.post.mockResolvedValueOnce({
      data: {
        pedido: pedidoMock,
      },
    });

    await expect(
      crearPedido(carritoMock, "retiro"),
    ).resolves.toEqual({
      pedido: pedidoMock,
    });
  });

  it("Transforma los productos del carrito en items de la API", async () => {
    api.post.mockResolvedValueOnce({
      data: {
        pedido: pedidoMock,
      },
    });

    await crearPedido(carritoMock, "retiro");

    expect(api.post).toHaveBeenCalledWith(
      "/pedidos",
      {
        items: [
          {
            productoId: "GA001",
            cantidad: 2,
          },
          {
            productoId: "GA002",
            cantidad: 1,
          },
        ],
        tipoEnvio: "retiro",
      },
    );
  });

  it("Envía correctamente el retiro en tienda", async () => {
    api.post.mockResolvedValueOnce({
      data: {
        pedido: pedidoMock,
      },
    });

    await crearPedido(carritoMock, "retiro");

    expect(api.post).toHaveBeenCalledWith(
      "/pedidos",
      expect.objectContaining({
        tipoEnvio: "retiro",
      }),
    );
  });

  it("Envía correctamente el despacho a domicilio", async () => {
    api.post.mockResolvedValueOnce({
      data: {
        pedido: pedidoMock,
      },
    });

    await crearPedido(carritoMock, "domicilio");

    expect(api.post).toHaveBeenCalledWith(
      "/pedidos",
      expect.objectContaining({
        tipoEnvio: "domicilio",
      }),
    );
  });

  it("Propaga el conflicto 409 por stock insuficiente", async () => {
    const error = crearErrorHttp(
      409,
      "Stock insuficiente para GA001",
    );

    api.post.mockRejectedValueOnce(error);

    await expect(
      crearPedido(carritoMock, "retiro"),
    ).rejects.toBe(error);
  });

  it("Propaga el error 400 por datos inválidos", async () => {
    const error = crearErrorHttp(
      400,
      "El pedido debe contener entre 1 y 50 productos",
    );

    api.post.mockRejectedValueOnce(error);

    await expect(
      crearPedido([], "retiro"),
    ).rejects.toBe(error);
  });
});

describe("obtenerMisPedidos", () => {
  it("Obtiene los pedidos del cliente autenticado", async () => {
    api.get.mockResolvedValueOnce({
      data: {
        pedidos: [pedidoMock],
      },
    });

    await expect(
      obtenerMisPedidos(),
    ).resolves.toEqual([pedidoMock]);

    expect(api.get).toHaveBeenCalledWith(
      "/pedidos/mios",
    );
  });

  it("Devuelve un historial vacío cuando no existen pedidos", async () => {
    api.get.mockResolvedValueOnce({
      data: {
        pedidos: [],
      },
    });

    await expect(
      obtenerMisPedidos(),
    ).resolves.toEqual([]);
  });
});

describe("obtenerPedidosAdmin", () => {
  it("Obtiene todos los pedidos del administrador", async () => {
    api.get.mockResolvedValueOnce({
      data: {
        pedidos: [pedidoMock],
      },
    });

    await expect(
      obtenerPedidosAdmin(),
    ).resolves.toEqual([pedidoMock]);

    expect(api.get).toHaveBeenCalledWith(
      "/pedidos",
    );
  });

  it("Propaga el error 403 cuando no hay permisos suficientes", async () => {
    const error = crearErrorHttp(
      403,
      "Acceso denegado",
    );

    api.get.mockRejectedValueOnce(error);

    await expect(
      obtenerPedidosAdmin(),
    ).rejects.toBe(error);
  });
});

describe("obtenerPedido", () => {
  it("Obtiene el detalle de un pedido existente", async () => {
    api.get.mockResolvedValueOnce({
      data: {
        pedido: pedidoMock,
      },
    });

    await expect(
      obtenerPedido(2),
    ).resolves.toEqual(pedidoMock);

    expect(api.get).toHaveBeenCalledWith(
      "/pedidos/2",
    );
  });

  it("Propaga el error 404 cuando el pedido no existe", async () => {
    const error = crearErrorHttp(
      404,
      "Pedido no encontrado",
    );

    api.get.mockRejectedValueOnce(error);

    await expect(
      obtenerPedido(999999),
    ).rejects.toBe(error);
  });
});

describe("cambiarEstadoPedido", () => {
  it("Actualiza correctamente el estado de un pedido", async () => {
    const pedidoActualizado = {
      ...pedidoMock,
      estado: "Confirmado",
    };

    api.patch.mockResolvedValueOnce({
      data: {
        pedido: pedidoActualizado,
      },
    });

    await expect(
      cambiarEstadoPedido(2, "Confirmado"),
    ).resolves.toEqual(pedidoActualizado);

    expect(api.patch).toHaveBeenCalledWith(
      "/pedidos/2/estado",
      {
        estado: "Confirmado",
      },
    );
  });

  it("Propaga el conflicto 409 al reactivar sin stock suficiente", async () => {
    const error = crearErrorHttp(
      409,
      "Stock insuficiente para reactivar GA002",
    );

    api.patch.mockRejectedValueOnce(error);

    await expect(
      cambiarEstadoPedido(2, "Confirmado"),
    ).rejects.toBe(error);
  });

  it("Propaga el error 401 cuando no existe autenticación válida", async () => {
    const error = crearErrorHttp(
      401,
      "Usuario no autenticado",
    );

    api.patch.mockRejectedValueOnce(error);

    await expect(
      cambiarEstadoPedido(2, "Confirmado"),
    ).rejects.toBe(error);
  });

  it("Propaga los errores de conexión con el servidor", async () => {
    const error = new Error("Network Error");

    api.patch.mockRejectedValueOnce(error);

    await expect(
      cambiarEstadoPedido(2, "Confirmado"),
    ).rejects.toThrow("Network Error");
  });
});
