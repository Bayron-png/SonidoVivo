
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import RutaProtegida from "./RutaProtegida";
import { useAuth } from "../context/AuthContext";
import { fireEvent } from "@testing-library/react";

vi.mock("../context/AuthContext", () => ({
    useAuth: vi.fn(),
}));

const renderRuta = (usuario, rolPermitido) => {
    useAuth.mockReturnValue({ usuario });

    return render(
        <MemoryRouter initialEntries={["/protegida"]}>
            <Routes>
                <Route path="/" element={<h1>Página de inicio</h1>} />

                <Route path="/login" element={<h1>Iniciar sesión</h1>} />

                <Route
                    element={<RutaProtegida rolPermitido={rolPermitido} />}
                >
                    <Route
                        path="/protegida"
                        element={<h1>Contenido protegido</h1>}
                    />
                </Route>
            </Routes>
        </MemoryRouter>,
    );
};

describe("RutaProtegida", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    it("Redirige al login cuando no existe un usuario autenticado", () => {
        renderRuta(null, "administrador");

        expect(
            screen.getByText("Iniciar sesión"),
        ).toBeInTheDocument();

        expect(
            screen.queryByText("Contenido protegido"),
        ).not.toBeInTheDocument();
    });

    it("Permite el acceso a un administrador autorizado", () => {
        renderRuta({ rol: "administrador" }, "administrador");

        expect(
            screen.getByText("Contenido protegido"),
        ).toBeInTheDocument();
    });

    it("Permite el acceso a un vendedor autorizado", () => {
        renderRuta({ rol: "vendedor" }, "vendedor");

        expect(
            screen.getByText("Contenido protegido"),
        ).toBeInTheDocument();
    });

    it("Permite el acceso a un cliente autorizado", () => {
        renderRuta({ rol: "cliente" }, "cliente");

        expect(
            screen.getByText("Contenido protegido"),
        ).toBeInTheDocument();
    });

    it("Impide que un cliente acceda a una ruta administrativa", () => {
        renderRuta({ rol: "cliente" }, "administrador");

        expect(
            screen.getByText("Página de inicio"),
        ).toBeInTheDocument();

        expect(
            screen.queryByText("Contenido protegido"),
        ).not.toBeInTheDocument();
    });

    it("Impide que un vendedor acceda a una ruta administrativa", () => {
        renderRuta({ rol: "vendedor" }, "administrador");

        expect(
            screen.getByText("Página de inicio"),
        ).toBeInTheDocument();
    });

    it("Impide que un cliente acceda a una ruta del vendedor", () => {
        renderRuta({ rol: "cliente" }, "vendedor");

        expect(
            screen.getByText("Página de inicio"),
        ).toBeInTheDocument();
    });

    it("Impide acceder cuando el rol administrador no coincide con el requerido", () => {
        renderRuta({ rol: "administrador" }, "vendedor");

        expect(
            screen.getByText("Página de inicio"),
        ).toBeInTheDocument();
    });
});


describe("RutaProtegida durante la revalidación de sesión", () => {
    const revalidarSesionMock = vi.fn();
    const cerrarSesionMock = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();

        useAuth.mockReturnValue({
            usuario: null,
            verificandoSesion: false,
            errorSesion: "",
            revalidarSesion: revalidarSesionMock,
            cerrarSesion: cerrarSesionMock,
        });
    });

    const renderRuta = () =>
        render(
            <MemoryRouter initialEntries={["/admin"]}>
                <Routes>
                    <Route
                        element={
                            <RutaProtegida
                                rolPermitido="administrador"
                            />
                        }
                    >
                        <Route
                            path="/admin"
                            element={<h1>Panel administrativo</h1>}
                        />
                    </Route>

                    <Route
                        path="/login"
                        element={<h1>Iniciar sesión</h1>}
                    />

                    <Route
                        path="/"
                        element={<h1>Inicio</h1>}
                    />
                </Routes>
            </MemoryRouter>,
        );

    it("Muestra el indicador de carga mientras verifica la sesión", () => {
        useAuth.mockReturnValue({
            usuario: null,
            verificandoSesion: true,
            errorSesion: "",
        });

        renderRuta();

        expect(
            screen.getByText("Verificando sesión..."),
        ).toBeInTheDocument();

        expect(
            screen.queryByText("Panel administrativo"),
        ).not.toBeInTheDocument();

        expect(
            screen.queryByText("Iniciar sesión"),
        ).not.toBeInTheDocument();
    });

    it("Muestra el error y bloquea el contenido privado cuando falla la verificación", () => {
        useAuth.mockReturnValue({
            usuario: null,
            verificandoSesion: false,
            errorSesion:
                "No se pudo verificar la sesión. Intenta nuevamente.",
            revalidarSesion: revalidarSesionMock,
            cerrarSesion: cerrarSesionMock,
        });

        renderRuta();

        expect(screen.getByRole("alert")).toHaveTextContent(
            "No se pudo verificar la sesión. Intenta nuevamente.",
        );

        expect(
            screen.queryByText("Panel administrativo"),
        ).not.toBeInTheDocument();

        expect(
            screen.getByRole("button", {
                name: "Reintentar",
            }),
        ).toBeInTheDocument();
    });

    it("Ejecuta una nueva verificación al presionar Reintentar", () => {
        useAuth.mockReturnValue({
            usuario: null,
            verificandoSesion: false,
            errorSesion: "Error de conexión",
            revalidarSesion: revalidarSesionMock,
            cerrarSesion: cerrarSesionMock,
        });

        renderRuta();

        fireEvent.click(
            screen.getByRole("button", {
                name: "Reintentar",
            }),
        );

        expect(
            revalidarSesionMock,
        ).toHaveBeenCalledTimes(1);
    });

    it("Permite cerrar sesión después de una verificación fallida", () => {
        useAuth.mockReturnValue({
            usuario: null,
            verificandoSesion: false,
            errorSesion: "Error de conexión",
            revalidarSesion: revalidarSesionMock,
            cerrarSesion: cerrarSesionMock,
        });

        renderRuta();

        fireEvent.click(
            screen.getByRole("button", {
                name: "Cerrar sesión",
            }),
        );

        expect(
            cerrarSesionMock,
        ).toHaveBeenCalledTimes(1);
    });
});
