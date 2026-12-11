
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import RutaProtegida from "./RutaProtegida";
import { useAuth } from "../context/AuthContext";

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
