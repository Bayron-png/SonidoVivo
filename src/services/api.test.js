
import {
    describe,
    it,
    expect,
    vi,
    beforeEach,
    afterEach,
} from "vitest";

import api, { SESION_KEY } from "./api";

const adapterMock = vi.fn(async (config) => ({
    data: { ok: true },
    status: 200,
    statusText: "OK",
    headers: {},
    config,
}));

const guardarSesion = (token) => {
    sessionStorage.setItem(
        SESION_KEY,
        JSON.stringify({
            token,
            usuario: {
                id: 1,
                rol: "administrador",
            },
        }),
    );
};

const ejecutarPeticion = async (headers = {}) => {
    await api.get("/catalogo", {
        adapter: adapterMock,
        headers,
    });

    return adapterMock.mock.lastCall[0];
};

describe("Configuración de Axios", () => {
    beforeEach(() => {
        sessionStorage.clear();
        vi.clearAllMocks();
    });

    afterEach(() => {
        sessionStorage.clear();
    });

    it("Utiliza la URL base de la API", () => {
        expect(api.defaults.baseURL).toBe("/api/v1");
    });

    it("Configura un timeout de 10000 milisegundos", () => {
        expect(api.defaults.timeout).toBe(10000);
    });

    it("Utiliza la clave correcta para almacenar la sesión", () => {
        expect(SESION_KEY).toBe("sonidovivo_sesion");
    });
});

describe("Interceptor de autenticación de Axios", () => {
    beforeEach(() => {
        sessionStorage.clear();
        vi.clearAllMocks();
    });

    afterEach(() => {
        sessionStorage.clear();
    });

    it("Agrega el JWT al encabezado Authorization", async () => {
        guardarSesion("token-de-prueba");

        const config = await ejecutarPeticion();

        expect(config.headers.get("Authorization")).toBe(
            "Bearer token-de-prueba",
        );
    });

    it("Permite realizar peticiones sin una sesión almacenada", async () => {
        const config = await ejecutarPeticion();

        expect(
            config.headers.has("Authorization"),
        ).toBe(false);

        expect(adapterMock).toHaveBeenCalledTimes(1);
    });

    it("No agrega Authorization cuando la sesión no contiene token", async () => {
        sessionStorage.setItem(
            SESION_KEY,
            JSON.stringify({
                usuario: {
                    id: 1,
                    rol: "cliente",
                },
            }),
        );

        const config = await ejecutarPeticion();

        expect(
            config.headers.has("Authorization"),
        ).toBe(false);
    });

    it("No agrega Authorization cuando el token está vacío", async () => {
        guardarSesion("");

        const config = await ejecutarPeticion();

        expect(
            config.headers.has("Authorization"),
        ).toBe(false);
    });

    it("Elimina una sesión corrupta y permite continuar la petición", async () => {
        sessionStorage.setItem(
            SESION_KEY,
            "JSON inválido",
        );

        const config = await ejecutarPeticion();

        expect(
            sessionStorage.getItem(SESION_KEY),
        ).toBeNull();

        expect(
            config.headers.has("Authorization"),
        ).toBe(false);

        expect(adapterMock).toHaveBeenCalledTimes(1);
    });

    it("Permite continuar cuando la sesión almacenada es null", async () => {
        sessionStorage.setItem(
            SESION_KEY,
            "null",
        );

        const config = await ejecutarPeticion();

        expect(
            config.headers.has("Authorization"),
        ).toBe(false);
    });

    it("Conserva los encabezados existentes al incorporar el JWT", async () => {
        guardarSesion("token-de-prueba");

        const config = await ejecutarPeticion({
            "Content-Type": "application/json",
            "X-Test-Header": "valor-de-prueba",
        });

        expect(
            config.headers.get("Authorization"),
        ).toBe("Bearer token-de-prueba");

        expect(
            config.headers.get("Content-Type"),
        ).toBe("application/json");

        expect(
            config.headers.get("X-Test-Header"),
        ).toBe("valor-de-prueba");
    });

    it("Utiliza el token más reciente de sessionStorage", async () => {
        guardarSesion("token-anterior");

        const primeraPeticion =
            await ejecutarPeticion();

        expect(
            primeraPeticion.headers.get("Authorization"),
        ).toBe("Bearer token-anterior");

        guardarSesion("token-nuevo");

        const segundaPeticion =
            await ejecutarPeticion();

        expect(
            segundaPeticion.headers.get("Authorization"),
        ).toBe("Bearer token-nuevo");

        expect(adapterMock).toHaveBeenCalledTimes(2);
    });

    it("Deja de incorporar el JWT cuando se elimina la sesión", async () => {
        guardarSesion("token-de-prueba");

        const primeraPeticion =
            await ejecutarPeticion();

        expect(
            primeraPeticion.headers.get("Authorization"),
        ).toBe("Bearer token-de-prueba");

        sessionStorage.removeItem(SESION_KEY);

        const segundaPeticion =
            await ejecutarPeticion();

        expect(
            segundaPeticion.headers.has("Authorization"),
        ).toBe(false);
    });
});


describe("Interceptor de respuesta de Axios", () => {
    let eventoMock;

    const adapterError = (status) =>
        vi.fn(async (config) => {
            throw Object.assign(new Error(`HTTP ${status}`), {
                config,
                response: {
                    status,
                    data: {
                        error: `Error HTTP ${status}`,
                    },
                    config,
                },
            });
        });

    beforeEach(() => {
        sessionStorage.clear();
        vi.clearAllMocks();

        guardarSesion("token-de-prueba");

        eventoMock = vi.fn();

        window.addEventListener(
            "sesion-expirada",
            eventoMock,
        );
    });

    afterEach(() => {
        window.removeEventListener(
            "sesion-expirada",
            eventoMock,
        );

        sessionStorage.clear();
    });

    it("Elimina la sesión cuando el servidor rechaza el JWT con un 401", async () => {
        await expect(
            api.get("/usuarios", {
                adapter: adapterError(401),
            }),
        ).rejects.toMatchObject({
            response: { status: 401 },
        });

        expect(
            sessionStorage.getItem(SESION_KEY),
        ).toBeNull();
    });

    it("Emite el evento sesion-expirada ante un 401 autenticado", async () => {
        await expect(
            api.get("/usuarios", {
                adapter: adapterError(401),
            }),
        ).rejects.toThrow("HTTP 401");

        expect(eventoMock).toHaveBeenCalledTimes(1);
    });

    it("Conserva la sesión cuando el login devuelve un 401", async () => {
        const sesionAnterior =
            sessionStorage.getItem(SESION_KEY);

        await expect(
            api.post(
                "/auth/login",
                {
                    correo: "cliente@example.com",
                    password: "Incorrecta",
                },
                {
                    adapter: adapterError(401),
                },
            ),
        ).rejects.toThrow("HTTP 401");

        expect(
            sessionStorage.getItem(SESION_KEY),
        ).toBe(sesionAnterior);

        expect(eventoMock).not.toHaveBeenCalled();
    });

    it("Conserva la sesión cuando el registro devuelve un 401", async () => {
        const sesionAnterior =
            sessionStorage.getItem(SESION_KEY);

        await expect(
            api.post(
                "/auth/register",
                {},
                {
                    adapter: adapterError(401),
                },
            ),
        ).rejects.toThrow("HTTP 401");

        expect(
            sessionStorage.getItem(SESION_KEY),
        ).toBe(sesionAnterior);

        expect(eventoMock).not.toHaveBeenCalled();
    });

    it("No emite el evento ante un 401 sin token", async () => {
        sessionStorage.removeItem(SESION_KEY);

        await expect(
            api.get("/usuarios", {
                adapter: adapterError(401),
            }),
        ).rejects.toThrow("HTTP 401");

        expect(eventoMock).not.toHaveBeenCalled();

        expect(
            sessionStorage.getItem(SESION_KEY),
        ).toBeNull();
    });

    it("Conserva una sesión nueva ante el 401 de una petición anterior", async () => {
        const adapterAnterior = async (config) => {
            expect(config.headers.get("Authorization")).toBe(
                "Bearer token-de-prueba",
            );

            guardarSesion("token-nuevo");

            throw Object.assign(new Error("HTTP 401"), {
                config,
                response: {
                    status: 401,
                    config,
                },
            });
        };

        await expect(
            api.get("/usuarios", {
                adapter: adapterAnterior,
            }),
        ).rejects.toThrow("HTTP 401");

        const sesion = JSON.parse(
            sessionStorage.getItem(SESION_KEY),
        );

        expect(sesion.token).toBe("token-nuevo");
        expect(eventoMock).not.toHaveBeenCalled();
    });

    it.each([400, 403, 404, 409, 500])(
        "Conserva la sesión ante un error HTTP %s",
        async (status) => {
            const sesionAnterior =
                sessionStorage.getItem(SESION_KEY);

            await expect(
                api.get("/usuarios", {
                    adapter: adapterError(status),
                }),
            ).rejects.toMatchObject({
                response: { status },
            });

            expect(
                sessionStorage.getItem(SESION_KEY),
            ).toBe(sesionAnterior);

            expect(eventoMock).not.toHaveBeenCalled();
        },
    );

    it("Conserva la sesión ante un error de conexión", async () => {
        const sesionAnterior =
            sessionStorage.getItem(SESION_KEY);

        const adapter = async (config) => {
            throw Object.assign(
                new Error("Network Error"),
                { config },
            );
        };

        await expect(
            api.get("/usuarios", { adapter }),
        ).rejects.toThrow("Network Error");

        expect(
            sessionStorage.getItem(SESION_KEY),
        ).toBe(sesionAnterior);

        expect(eventoMock).not.toHaveBeenCalled();
    });

    it("Elimina una sesión corrupta durante el procesamiento de un 401", async () => {
        const adapter = async (config) => {
            sessionStorage.setItem(
                SESION_KEY,
                "JSON inválido",
            );

            throw Object.assign(new Error("HTTP 401"), {
                config,
                response: {
                    status: 401,
                    config,
                },
            });
        };

        await expect(
            api.get("/usuarios", { adapter }),
        ).rejects.toThrow("HTTP 401");

        expect(
            sessionStorage.getItem(SESION_KEY),
        ).toBeNull();

        expect(eventoMock).toHaveBeenCalledTimes(1);
    });
});
