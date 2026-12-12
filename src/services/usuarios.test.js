
import {
    describe,
    it,
    expect,
    vi,
    beforeEach,
} from "vitest";

import api from "./api";

import {
    listarUsuarios,
    obtenerUsuario,
    crearUsuario,
    actualizarUsuario,
    desactivarUsuario,
    activarUsuario,
} from "./usuarios";

vi.mock("./api", () => ({
    default: {
        get: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
        delete: vi.fn(),
        patch: vi.fn(),
    },
}));

const usuariosMock = [
    {
        id: 1,
        nombre: "Administrador Prueba",
        correo: "admin@example.com",
        rol: "Administrador",
        activo: true,
    },
    {
        id: 2,
        nombre: "Vendedor Prueba",
        correo: "vendedor@example.com",
        rol: "Vendedor",
        activo: true,
    },
    {
        id: 3,
        nombre: "Cliente Prueba",
        correo: "cliente@example.com",
        rol: "Cliente",
        activo: true,
    },
];

const datosUsuarioMock = {
    nombre: "Nuevo Cliente",
    correo: "nuevo@example.com",
    password: "ClavePrueba123!",
    rol_id: 3,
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

describe("listarUsuarios", () => {
    it("Obtiene correctamente el listado de usuarios", async () => {
        const respuesta = {
            usuarios: usuariosMock,
        };

        api.get.mockResolvedValueOnce({
            data: respuesta,
        });

        await expect(
            listarUsuarios(),
        ).resolves.toEqual(respuesta);

        expect(api.get).toHaveBeenCalledWith("/usuarios");
    });

    it("Devuelve un listado vacío cuando no existen usuarios", async () => {
        api.get.mockResolvedValueOnce({
            data: {
                usuarios: [],
            },
        });

        await expect(
            listarUsuarios(),
        ).resolves.toEqual({
            usuarios: [],
        });
    });

    it("Propaga el error 401 cuando no existe autenticación", async () => {
        const error = crearErrorHttp(
            401,
            "Usuario no autenticado",
        );

        api.get.mockRejectedValueOnce(error);

        await expect(
            listarUsuarios(),
        ).rejects.toBe(error);
    });

    it("Propaga el error 403 cuando no hay permisos suficientes", async () => {
        const error = crearErrorHttp(
            403,
            "Acceso denegado",
        );

        api.get.mockRejectedValueOnce(error);

        await expect(
            listarUsuarios(),
        ).rejects.toBe(error);
    });
});

describe("obtenerUsuario", () => {
    it("Obtiene correctamente un usuario por su ID", async () => {
        const respuesta = {
            usuario: usuariosMock[1],
        };

        api.get.mockResolvedValueOnce({
            data: respuesta,
        });

        await expect(
            obtenerUsuario(2),
        ).resolves.toEqual(respuesta);

        expect(api.get).toHaveBeenCalledWith(
            "/usuarios/2",
        );
    });

    it("Propaga el error 404 cuando el usuario no existe", async () => {
        const error = crearErrorHttp(
            404,
            "Usuario no encontrado",
        );

        api.get.mockRejectedValueOnce(error);

        await expect(
            obtenerUsuario(999999),
        ).rejects.toBe(error);
    });
});

describe("crearUsuario", () => {
    it("Envía los datos y crea correctamente un usuario", async () => {
        const respuesta = {
            usuario: {
                id: 4,
                nombre: datosUsuarioMock.nombre,
                correo: datosUsuarioMock.correo,
                rol_id: datosUsuarioMock.rol_id,
                activo: true,
            },
        };

        api.post.mockResolvedValueOnce({
            data: respuesta,
        });

        await expect(
            crearUsuario(datosUsuarioMock),
        ).resolves.toEqual(respuesta);

        expect(api.post).toHaveBeenCalledWith(
            "/usuarios",
            datosUsuarioMock,
        );
    });

    it("Propaga el error 400 cuando los datos son inválidos", async () => {
        const error = crearErrorHttp(
            400,
            "Datos de usuario inválidos",
        );

        api.post.mockRejectedValueOnce(error);

        await expect(
            crearUsuario({}),
        ).rejects.toBe(error);
    });

    it("Propaga el conflicto 409 cuando el correo ya existe", async () => {
        const error = crearErrorHttp(
            409,
            "El correo ya está registrado",
        );

        api.post.mockRejectedValueOnce(error);

        await expect(
            crearUsuario({
                ...datosUsuarioMock,
                correo: usuariosMock[0].correo,
            }),
        ).rejects.toBe(error);
    });
});

describe("actualizarUsuario", () => {
    it("Actualiza correctamente los datos de un usuario", async () => {
        const datos = {
            nombre: "Vendedor Actualizado",
            correo: "vendedor@example.com",
        };

        const respuesta = {
            usuario: {
                ...usuariosMock[1],
                ...datos,
            },
        };

        api.put.mockResolvedValueOnce({
            data: respuesta,
        });

        await expect(
            actualizarUsuario(2, datos),
        ).resolves.toEqual(respuesta);

        expect(api.put).toHaveBeenCalledWith(
            "/usuarios/2",
            datos,
        );
    });

    it("Propaga el error 404 al actualizar un usuario inexistente", async () => {
        const error = crearErrorHttp(
            404,
            "Usuario no encontrado",
        );

        api.put.mockRejectedValueOnce(error);

        await expect(
            actualizarUsuario(999999, {
                nombre: "Usuario inexistente",
            }),
        ).rejects.toBe(error);
    });
});

describe("desactivarUsuario", () => {
    it("Desactiva correctamente un usuario", async () => {
        const respuesta = {
            usuario: {
                ...usuariosMock[1],
                activo: false,
            },
        };

        api.delete.mockResolvedValueOnce({
            data: respuesta,
        });

        await expect(
            desactivarUsuario(2),
        ).resolves.toEqual(respuesta);

        expect(api.delete).toHaveBeenCalledWith(
            "/usuarios/2",
        );
    });

    it("Propaga el conflicto 409 ante una desactivación no permitida", async () => {
        const error = crearErrorHttp(
            409,
            "No se puede desactivar el usuario",
        );

        api.delete.mockRejectedValueOnce(error);

        await expect(
            desactivarUsuario(1),
        ).rejects.toBe(error);
    });
});

describe("activarUsuario", () => {
    it("Reactiva correctamente un usuario", async () => {
        const respuesta = {
            usuario: {
                ...usuariosMock[1],
                activo: true,
            },
        };

        api.patch.mockResolvedValueOnce({
            data: respuesta,
        });

        await expect(
            activarUsuario(2),
        ).resolves.toEqual(respuesta);

        expect(api.patch).toHaveBeenCalledWith(
            "/usuarios/2/activar",
        );
    });

    it("Propaga el error 404 al reactivar un usuario inexistente", async () => {
        const error = crearErrorHttp(
            404,
            "Usuario no encontrado",
        );

        api.patch.mockRejectedValueOnce(error);

        await expect(
            activarUsuario(999999),
        ).rejects.toBe(error);
    });
});

describe("Errores de conexión", () => {
    it("Propaga los errores de conexión con el servidor", async () => {
        const error = new Error("Network Error");

        api.get.mockRejectedValueOnce(error);

        await expect(
            listarUsuarios(),
        ).rejects.toBe(error);
    });
});
