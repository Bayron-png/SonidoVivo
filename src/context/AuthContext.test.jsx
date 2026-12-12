
import {
    describe,
    it,
    expect,
    vi,
    beforeEach,
    afterEach,
} from "vitest";
import {
    renderHook,
    act,
    cleanup,
} from "@testing-library/react";
import AuthProvider, { useAuth } from "./AuthContext";
import api, { SESION_KEY } from "../services/api";

vi.mock("../services/api", () => ({
    SESION_KEY: "sonidovivo_sesion",
    default: {
        post: vi.fn(),
    },
}));

const usuarioMock = {
    id: 1,
    nombre: "Administrador Prueba",
    correo: "admin@sonidovivo.local",
    rol: "Administrador",
};

const crearToken = (segundos = 3600) => {
    const header = btoa(
        JSON.stringify({
            alg: "HS256",
            typ: "JWT",
        }),
    );

    const payload = btoa(
        JSON.stringify({
            exp: Math.floor(Date.now() / 1000) + segundos,
        }),
    );

    return `${header}.${payload}.firma_simulada`;
};

const renderAuth = () =>
    renderHook(() => useAuth(), {
        wrapper: AuthProvider,
    });

const simularLogin = (usuario = usuarioMock, token = crearToken()) => {
    api.post.mockResolvedValueOnce({
        data: {
            token,
            usuario,
        },
    });
};

const guardarSesion = (token = crearToken()) => {
    const sesion = {
        token,
        usuario: {
            ...usuarioMock,
            rol: "administrador",
        },
    };

    sessionStorage.setItem(
        SESION_KEY,
        JSON.stringify(sesion),
    );

    return sesion;
};

describe("AuthContext", () => {
    beforeEach(() => {
        sessionStorage.clear();
        vi.resetAllMocks();
    });

    afterEach(() => {
        cleanup();
        vi.useRealTimers();
        sessionStorage.clear();
    });

    it("Inicia sin usuario cuando no existe una sesión", () => {
        const { result } = renderAuth();

        expect(result.current.usuario).toBeNull();
    });

    it("Inicia sesión correctamente con credenciales válidas", async () => {
        simularLogin();

        const { result } = renderAuth();

        await act(async () => {
            await result.current.iniciarSesion(
                "admin@sonidovivo.local",
                "Password123!",
            );
        });

        expect(result.current.usuario).not.toBeNull();
        expect(result.current.usuario.id).toBe(1);
        expect(result.current.usuario.nombre).toBe(
            "Administrador Prueba",
        );
    });

    it("Normaliza el correo antes de enviarlo al backend", async () => {
        simularLogin();

        const { result } = renderAuth();

        await act(async () => {
            await result.current.iniciarSesion(
                "  ADMIN@SONIDOVIVO.LOCAL  ",
                "Password123!",
            );
        });

        expect(api.post).toHaveBeenCalledWith(
            "/auth/login",
            {
                correo: "admin@sonidovivo.local",
                password: "Password123!",
            },
        );
    });

    it("Normaliza el rol del usuario a minúsculas", async () => {
        simularLogin();

        const { result } = renderAuth();

        await act(async () => {
            await result.current.iniciarSesion(
                usuarioMock.correo,
                "Password123!",
            );
        });

        expect(result.current.usuario.rol).toBe(
            "administrador",
        );
    });

    it("Guarda el token y el usuario en sessionStorage", async () => {
        const token = crearToken();

        simularLogin(usuarioMock, token);

        const { result } = renderAuth();

        await act(async () => {
            await result.current.iniciarSesion(
                usuarioMock.correo,
                "Password123!",
            );
        });

        const sesion = JSON.parse(
            sessionStorage.getItem(SESION_KEY),
        );

        expect(sesion.token).toBe(token);
        expect(sesion.usuario.rol).toBe("administrador");
        expect(sesion.usuario.id).toBe(1);
    });

    it("Recupera una sesión válida desde sessionStorage", () => {
        const sesion = guardarSesion();

        const { result } = renderAuth();

        expect(result.current.usuario).toEqual(
            sesion.usuario,
        );
    });

    it("Elimina una sesión cuyo token está expirado", () => {
        guardarSesion(crearToken(-3600));

        const { result } = renderAuth();

        expect(result.current.usuario).toBeNull();
        expect(
            sessionStorage.getItem(SESION_KEY),
        ).toBeNull();
    });

    it("Descarta una sesión con un token malformado", () => {
        guardarSesion("token-invalido");

        const { result } = renderAuth();

        expect(result.current.usuario).toBeNull();
        expect(
            sessionStorage.getItem(SESION_KEY),
        ).toBeNull();
    });

    it("Descarta información corrupta en sessionStorage", () => {
        sessionStorage.setItem(
            SESION_KEY,
            "JSON inválido",
        );

        const { result } = renderAuth();

        expect(result.current.usuario).toBeNull();
        expect(
            sessionStorage.getItem(SESION_KEY),
        ).toBeNull();
    });

    it("Rechaza una respuesta de login sin token", async () => {
        api.post.mockResolvedValueOnce({
            data: {
                usuario: usuarioMock,
            },
        });

        const { result } = renderAuth();

        await act(async () => {
            await expect(
                result.current.iniciarSesion(
                    usuarioMock.correo,
                    "Password123!",
                ),
            ).rejects.toThrow(
                "Respuesta de autenticación inválida",
            );
        });

        expect(result.current.usuario).toBeNull();
        expect(
            sessionStorage.getItem(SESION_KEY),
        ).toBeNull();
    });

    it("Rechaza una respuesta de login sin rol", async () => {
        simularLogin({
            id: 1,
            nombre: "Usuario sin rol",
        });

        const { result } = renderAuth();

        await act(async () => {
            await expect(
                result.current.iniciarSesion(
                    usuarioMock.correo,
                    "Password123!",
                ),
            ).rejects.toThrow(
                "Respuesta de autenticación inválida",
            );
        });

        expect(result.current.usuario).toBeNull();
    });

    it("Rechaza un token expirado recibido durante el login", async () => {
        simularLogin(
            usuarioMock,
            crearToken(-3600),
        );

        const { result } = renderAuth();

        await act(async () => {
            await expect(
                result.current.iniciarSesion(
                    usuarioMock.correo,
                    "Password123!",
                ),
            ).rejects.toThrow(
                "Respuesta de autenticación inválida",
            );
        });

        expect(result.current.usuario).toBeNull();
    });

    it("Propaga el error cuando las credenciales son incorrectas", async () => {
        const error = Object.assign(
            new Error("Credenciales incorrectas"),
            {
                response: {
                    status: 401,
                    data: {
                        error: "Credenciales incorrectas",
                    },
                },
            },
        );

        api.post.mockRejectedValueOnce(error);

        const { result } = renderAuth();

        await act(async () => {
            await expect(
                result.current.iniciarSesion(
                    usuarioMock.correo,
                    "Incorrecta",
                ),
            ).rejects.toMatchObject({
                response: {
                    status: 401,
                },
            });
        });

        expect(result.current.usuario).toBeNull();
        expect(
            sessionStorage.getItem(SESION_KEY),
        ).toBeNull();
    });

    it("Cierra la sesión y elimina los datos almacenados", () => {
        guardarSesion();

        const { result } = renderAuth();

        expect(result.current.usuario).not.toBeNull();

        act(() => {
            result.current.cerrarSesion();
        });

        expect(result.current.usuario).toBeNull();
        expect(
            sessionStorage.getItem(SESION_KEY),
        ).toBeNull();
    });

    it("Cierra automáticamente la sesión cuando expira el JWT", () => {
        vi.useFakeTimers();

        vi.setSystemTime(
            new Date("2026-12-11T12:00:00Z"),
        );

        guardarSesion(crearToken(60));

        const { result } = renderAuth();

        expect(result.current.usuario).not.toBeNull();

        act(() => {
            vi.advanceTimersByTime(59000);
        });

        expect(result.current.usuario).not.toBeNull();

        act(() => {
            vi.advanceTimersByTime(1000);
        });

        expect(result.current.usuario).toBeNull();
        expect(
            sessionStorage.getItem(SESION_KEY),
        ).toBeNull();
    });


    it("Cierra la sesión al recibir el evento sesion-expirada", () => {
        guardarSesion();

        const { result } = renderAuth();

        expect(result.current.usuario).not.toBeNull();

        act(() => {
            window.dispatchEvent(
                new Event("sesion-expirada"),
            );
        });

        expect(result.current.usuario).toBeNull();

        expect(
            sessionStorage.getItem(SESION_KEY),
        ).toBeNull();
    });

    it("Elimina el listener de sesion-expirada al desmontar el contexto", () => {
        const agregarListener = vi.spyOn(
            window,
            "addEventListener",
        );

        const eliminarListener = vi.spyOn(
            window,
            "removeEventListener",
        );

        try {
            guardarSesion();

            const { unmount } = renderAuth();

            const registro = agregarListener.mock.calls.find(
                ([evento]) => evento === "sesion-expirada",
            );

            expect(registro).toBeDefined();

            const manejador = registro[1];

            unmount();

            expect(eliminarListener).toHaveBeenCalledWith(
                "sesion-expirada",
                manejador,
            );
        } finally {
            agregarListener.mockRestore();
            eliminarListener.mockRestore();
        }
    });


});
