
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

import { useGestionUsuarios } from "./useGestionUsuarios";
import { useAuth } from "../../context/AuthContext";

import {
    listarUsuarios,
    crearUsuario,
    actualizarUsuario,
    desactivarUsuario,
    activarUsuario,
} from "../../services/usuarios";

vi.mock("../../context/AuthContext", () => ({
    useAuth: vi.fn(),
}));

vi.mock("../../services/usuarios", () => ({
    listarUsuarios: vi.fn(),
    crearUsuario: vi.fn(),
    actualizarUsuario: vi.fn(),
    desactivarUsuario: vi.fn(),
    activarUsuario: vi.fn(),
}));

const usuariosMock = [
    {
        id: 1,
        nombre: "Administrador Prueba",
        correo: "admin@example.com",
        rol: "administrador",
        activo: true,
    },
    {
        id: 2,
        nombre: "Vendedor Prueba",
        correo: "vendedor@example.com",
        rol: "vendedor",
        activo: true,
    },
    {
        id: 3,
        nombre: "Cliente Prueba",
        correo: "cliente@example.com",
        rol: "cliente",
        activo: false,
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

const crearPromesaPendiente = () => {
    let resolver;

    const promesa = new Promise((resolve) => {
        resolver = resolve;
    });

    return { promesa, resolver };
};

const renderGestionUsuarios = async () => {
    const hook = renderHook(useGestionUsuarios);

    await waitFor(() => {
        expect(hook.result.current.cargando).toBe(false);
    });

    return hook;
};

describe("useGestionUsuarios", () => {
    beforeEach(() => {
        vi.resetAllMocks();

        useAuth.mockReturnValue({
            usuario: usuariosMock[0],
        });

        listarUsuarios.mockResolvedValue(usuariosMock);

        crearUsuario.mockResolvedValue({});
        actualizarUsuario.mockResolvedValue({});
        desactivarUsuario.mockResolvedValue({});
        activarUsuario.mockResolvedValue({});
    });

    it("Carga automáticamente los usuarios al montar el hook", async () => {
        await renderGestionUsuarios();

        expect(listarUsuarios).toHaveBeenCalledTimes(1);
    });

    it("Almacena correctamente el listado de usuarios", async () => {
        const { result } = await renderGestionUsuarios();

        expect(result.current.usuarios).toEqual(
            usuariosMock,
        );

        expect(result.current.error).toBe("");
        expect(result.current.cargando).toBe(false);
    });

    it("Mantiene un listado vacío cuando no existen usuarios", async () => {
        listarUsuarios.mockResolvedValueOnce([]);

        const { result } = await renderGestionUsuarios();

        expect(result.current.usuarios).toEqual([]);
        expect(result.current.error).toBe("");
    });

    it("Mantiene el estado de carga mientras la consulta está pendiente", async () => {
        const { promesa, resolver } =
            crearPromesaPendiente();

        listarUsuarios.mockReturnValueOnce(promesa);

        const { result } = renderHook(useGestionUsuarios);

        expect(result.current.cargando).toBe(true);
        expect(result.current.usuarios).toEqual([]);

        await act(async () => {
            resolver(usuariosMock);
            await promesa;
        });

        expect(result.current.cargando).toBe(false);
        expect(result.current.usuarios).toEqual(
            usuariosMock,
        );
    });

    it("Muestra el error específico recibido desde el backend", async () => {
        listarUsuarios.mockRejectedValueOnce(
            crearErrorHttp(403, "Acceso denegado"),
        );

        const { result } = await renderGestionUsuarios();

        expect(result.current.error).toBe(
            "Acceso denegado",
        );

        expect(result.current.usuarios).toEqual([]);
    });

    it("Muestra un mensaje genérico ante errores de conexión", async () => {
        listarUsuarios.mockRejectedValueOnce(
            new Error("Network Error"),
        );

        const { result } = await renderGestionUsuarios();

        expect(result.current.error).toBe(
            "No se pudieron cargar los usuarios.",
        );

        expect(result.current.cargando).toBe(false);
    });

    it("Limpia el error anterior al recargar correctamente", async () => {
        listarUsuarios.mockRejectedValueOnce(
            new Error("Network Error"),
        );

        const { result } = await renderGestionUsuarios();

        expect(result.current.error).not.toBe("");

        await act(async () => {
            await result.current.cargarUsuarios();
        });

        expect(result.current.error).toBe("");
        expect(result.current.usuarios).toEqual(
            usuariosMock,
        );
    });

    it("Expone el ID del administrador autenticado", async () => {
        const { result } = await renderGestionUsuarios();

        expect(result.current.usuarioActualId).toBe(1);
    });

    it("Selecciona correctamente un usuario para editar", async () => {
        const { result } = await renderGestionUsuarios();

        act(() => {
            result.current.seleccionarUsuario(
                usuariosMock[1],
            );
        });

        expect(result.current.usuarioEditando).toEqual(
            usuariosMock[1],
        );
    });

    it("Cancela la edición del usuario", async () => {
        const { result } = await renderGestionUsuarios();

        act(() => {
            result.current.seleccionarUsuario(
                usuariosMock[1],
            );
        });

        act(() => {
            result.current.cancelarEdicion();
        });

        expect(result.current.usuarioEditando).toBeNull();
    });

    it("Crea correctamente un nuevo usuario", async () => {
        const { result } = await renderGestionUsuarios();

        await act(async () => {
            await expect(
                result.current.guardarUsuario(
                    datosUsuarioMock,
                ),
            ).resolves.toBe(true);
        });

        expect(crearUsuario).toHaveBeenCalledWith(
            datosUsuarioMock,
        );

        expect(actualizarUsuario).not.toHaveBeenCalled();

        expect(result.current.mensaje).toBe(
            "Usuario creado correctamente.",
        );

        expect(listarUsuarios).toHaveBeenCalledTimes(2);
        expect(result.current.procesando).toBe(false);
    });

    it("Actualiza correctamente un usuario seleccionado", async () => {
        const { result } = await renderGestionUsuarios();

        const datos = {
            nombre: "Vendedor Actualizado",
        };

        act(() => {
            result.current.seleccionarUsuario(
                usuariosMock[1],
            );
        });

        await act(async () => {
            await expect(
                result.current.guardarUsuario(datos),
            ).resolves.toBe(true);
        });

        expect(actualizarUsuario).toHaveBeenCalledWith(
            2,
            datos,
        );

        expect(crearUsuario).not.toHaveBeenCalled();

        expect(result.current.mensaje).toBe(
            "Usuario actualizado correctamente.",
        );

        expect(listarUsuarios).toHaveBeenCalledTimes(2);
    });

    it("Limpia la selección después de guardar exitosamente", async () => {
        const { result } = await renderGestionUsuarios();

        act(() => {
            result.current.seleccionarUsuario(
                usuariosMock[1],
            );
        });

        await act(async () => {
            await result.current.guardarUsuario({
                nombre: "Nombre actualizado",
            });
        });

        expect(result.current.usuarioEditando).toBeNull();
    });

    it("Conserva el usuario seleccionado cuando falla la actualización", async () => {
        actualizarUsuario.mockRejectedValueOnce(
            crearErrorHttp(400, "Datos inválidos"),
        );

        const { result } = await renderGestionUsuarios();

        act(() => {
            result.current.seleccionarUsuario(
                usuariosMock[1],
            );
        });

        await act(async () => {
            await expect(
                result.current.guardarUsuario({
                    nombre: "",
                }),
            ).resolves.toBe(false);
        });

        expect(result.current.usuarioEditando).toEqual(
            usuariosMock[1],
        );

        expect(result.current.errorAccion).toBe(
            "Datos inválidos",
        );

        expect(result.current.mensaje).toBe("");
        expect(listarUsuarios).toHaveBeenCalledTimes(1);
    });

    it("Muestra el conflicto 409 cuando el correo ya existe", async () => {
        crearUsuario.mockRejectedValueOnce(
            crearErrorHttp(
                409,
                "El correo ya está registrado",
            ),
        );

        const { result } = await renderGestionUsuarios();

        await act(async () => {
            await expect(
                result.current.guardarUsuario(
                    datosUsuarioMock,
                ),
            ).resolves.toBe(false);
        });

        expect(result.current.errorAccion).toBe(
            "El correo ya está registrado",
        );

        expect(result.current.mensaje).toBe("");
        expect(result.current.procesando).toBe(false);
    });

    it("Desactiva correctamente un usuario", async () => {
        const { result } = await renderGestionUsuarios();

        await act(async () => {
            await expect(
                result.current.desactivar(2),
            ).resolves.toBe(true);
        });

        expect(desactivarUsuario).toHaveBeenCalledWith(2);

        expect(result.current.mensaje).toBe(
            "Usuario desactivado correctamente.",
        );

        expect(listarUsuarios).toHaveBeenCalledTimes(2);
    });

    it("Impide que el administrador desactive su propia cuenta", async () => {
        const { result } = await renderGestionUsuarios();

        await act(async () => {
            await expect(
                result.current.desactivar("1"),
            ).resolves.toBe(false);
        });

        expect(
            desactivarUsuario,
        ).not.toHaveBeenCalled();

        expect(result.current.errorAccion).toBe(
            "No puedes desactivar tu propia cuenta.",
        );

        expect(listarUsuarios).toHaveBeenCalledTimes(1);
    });

    it("Reactiva correctamente un usuario", async () => {
        const { result } = await renderGestionUsuarios();

        await act(async () => {
            await expect(
                result.current.activar(3),
            ).resolves.toBe(true);
        });

        expect(activarUsuario).toHaveBeenCalledWith(3);

        expect(result.current.mensaje).toBe(
            "Usuario activado correctamente.",
        );

        expect(listarUsuarios).toHaveBeenCalledTimes(2);
    });

    it("Muestra un mensaje genérico cuando falla una operación", async () => {
        activarUsuario.mockRejectedValueOnce(
            new Error("Network Error"),
        );

        const { result } = await renderGestionUsuarios();

        await act(async () => {
            await expect(
                result.current.activar(3),
            ).resolves.toBe(false);
        });

        expect(result.current.errorAccion).toBe(
            "No se pudo completar la operación.",
        );

        expect(result.current.procesando).toBe(false);
        expect(result.current.mensaje).toBe("");
    });

    it("Evita ejecutar otra operación mientras existe una en curso", async () => {
        const { promesa, resolver } =
            crearPromesaPendiente();

        crearUsuario.mockReturnValueOnce(promesa);

        const { result } = await renderGestionUsuarios();

        let operacion;

        act(() => {
            operacion = result.current.guardarUsuario(
                datosUsuarioMock,
            );
        });

        expect(result.current.procesando).toBe(true);

        await act(async () => {
            await expect(
                result.current.guardarUsuario(
                    datosUsuarioMock,
                ),
            ).resolves.toBe(false);
        });

        expect(crearUsuario).toHaveBeenCalledTimes(1);

        await act(async () => {
            resolver({});
            await operacion;
        });

        expect(result.current.procesando).toBe(false);

        expect(result.current.mensaje).toBe(
            "Usuario creado correctamente.",
        );
    });
});
