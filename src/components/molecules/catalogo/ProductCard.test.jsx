
import {
    describe,
    it,
    expect,
    vi,
    beforeEach,
} from "vitest";

import {
    render,
    screen,
    fireEvent,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";
import ProductCard from "./ProductCard";

const {
    navigateMock,
    obtenerStockDisponibleMock,
    agregarAlCarritoMock,
} = vi.hoisted(() => ({
    navigateMock: vi.fn(),
    obtenerStockDisponibleMock: vi.fn(),
    agregarAlCarritoMock: vi.fn(),
}));

vi.mock("react-router-dom", () => ({
    useNavigate: () => navigateMock,
}));

vi.mock("../../../context/CarritoContext", () => ({
    useCart: () => ({
        obtenerStockDisponible: obtenerStockDisponibleMock,
        agregarAlCarrito: agregarAlCarritoMock,
    }),
}));

const productoMock = {
    id: "GA002",
    nombre: "Guitarra Acústica Dreadnought",
    categoria: "Guitarras Acústicas",
    categoriaSlug: "guitarras-acusticas",
    marca: "Yamaha",
    modelo: "F310",
    precio: 189990,
    stock: 5,
    descripcion: "Guitarra acústica de seis cuerdas.",
    imagen: "/productos/guitarras-acusticas/ga002.png",
};

const rutaDetalle =
    "/catalogo/guitarras-acusticas/GA002";

const renderProducto = (
    producto = productoMock,
    variante,
) =>
    render(
        <ProductCard
            producto={producto}
            variante={variante}
        />,
    );

describe("ProductCard", () => {
    beforeEach(() => {
        vi.resetAllMocks();

        obtenerStockDisponibleMock.mockReturnValue(5);
    });

    it("Muestra el nombre del producto", () => {
        renderProducto();

        expect(
            screen.getByRole("heading", {
                name: productoMock.nombre,
            }),
        ).toBeInTheDocument();
    });

    it("Muestra la categoría del producto", () => {
        renderProducto();

        expect(
            screen.getByText(productoMock.categoria),
        ).toBeInTheDocument();
    });

    it("Muestra la marca y el modelo", () => {
        renderProducto();

        expect(
            screen.getByText("Marca:"),
        ).toBeInTheDocument();

        expect(
            screen.getByText("Modelo:"),
        ).toBeInTheDocument();

        expect(
            screen.getByRole("link"),
        ).toHaveTextContent("Yamaha");

        expect(
            screen.getByRole("link"),
        ).toHaveTextContent("F310");
    });

    it("Muestra la descripción del producto", () => {
        renderProducto();

        expect(
            screen.getByText(productoMock.descripcion),
        ).toBeInTheDocument();
    });

    it("Formatea el precio en pesos chilenos", () => {
        renderProducto();

        expect(
            screen.getByText("$189.990"),
        ).toBeInTheDocument();
    });

    it("Renderiza la imagen con su ruta y texto alternativo", () => {
        renderProducto();

        const imagen = screen.getByRole("img", {
            name: productoMock.nombre,
        });

        expect(imagen).toHaveAttribute(
            "src",
            productoMock.imagen,
        );
    });

    it("No renderiza una imagen cuando el producto no tiene una", () => {
        renderProducto({
            ...productoMock,
            imagen: "",
        });

        expect(
            screen.queryByRole("img"),
        ).not.toBeInTheDocument();
    });

    it("Consulta el stock disponible utilizando el ID del producto", () => {
        renderProducto();

        expect(
            obtenerStockDisponibleMock,
        ).toHaveBeenCalledWith("GA002");
    });

    it("Muestra el stock disponible obtenido desde el carrito", () => {
        obtenerStockDisponibleMock.mockReturnValue(2);

        renderProducto();

        expect(
            screen.getByText("Stock disponible: 2"),
        ).toBeInTheDocument();

        expect(
            screen.getByRole("button", {
                name: "Agregar al carrito",
            }),
        ).toBeEnabled();
    });

    it("Muestra Sin stock cuando no existen unidades disponibles", () => {
        obtenerStockDisponibleMock.mockReturnValue(0);

        renderProducto();

        expect(
            screen.getByText("Sin stock"),
        ).toBeInTheDocument();

        expect(
            screen.getByText("Sin stock"),
        ).toHaveClass("text-danger");
    });

    it("Oculta información adicional en la variante compacta", () => {
        renderProducto(productoMock, "compacta");

        expect(
            screen.getByRole("link"),
        ).toHaveClass("home-producto-card");

        expect(
            screen.queryByText("Marca:"),
        ).not.toBeInTheDocument();

        expect(
            screen.queryByText("Modelo:"),
        ).not.toBeInTheDocument();

        expect(
            screen.queryByText(productoMock.descripcion),
        ).not.toBeInTheDocument();
    });

    it("Muestra información adicional en la variante completa", () => {
        renderProducto(productoMock, "completa");

        expect(
            screen.getByRole("link"),
        ).not.toHaveClass("home-producto-card");

        expect(
            screen.getByText("Marca:"),
        ).toBeInTheDocument();

        expect(
            screen.getByText(productoMock.descripcion),
        ).toBeInTheDocument();
    });

    it("Navega al detalle al hacer clic en la tarjeta", async () => {
        const user = userEvent.setup();

        renderProducto();

        await user.click(screen.getByRole("link"));

        expect(navigateMock).toHaveBeenCalledWith(
            rutaDetalle,
        );
    });

    it("Navega al detalle al presionar Enter", () => {
        renderProducto();

        fireEvent.keyDown(screen.getByRole("link"), {
            key: "Enter",
        });

        expect(navigateMock).toHaveBeenCalledWith(
            rutaDetalle,
        );
    });

    it("Navega al detalle al presionar la barra espaciadora", () => {
        renderProducto();

        fireEvent.keyDown(screen.getByRole("link"), {
            key: " ",
        });

        expect(navigateMock).toHaveBeenCalledWith(
            rutaDetalle,
        );
    });

    it("No navega al presionar una tecla diferente", () => {
        renderProducto();

        fireEvent.keyDown(screen.getByRole("link"), {
            key: "Escape",
        });

        expect(navigateMock).not.toHaveBeenCalled();
    });

    it("Agrega el producto al carrito sin navegar al detalle", async () => {
        const user = userEvent.setup();

        renderProducto();

        await user.click(
            screen.getByRole("button", {
                name: "Agregar al carrito",
            }),
        );

        expect(
            agregarAlCarritoMock,
        ).toHaveBeenCalledWith("GA002");

        expect(
            agregarAlCarritoMock,
        ).toHaveBeenCalledTimes(1);

        expect(navigateMock).not.toHaveBeenCalled();
    });

    it("Impide agregar al carrito un producto agotado", async () => {
        const user = userEvent.setup();

        obtenerStockDisponibleMock.mockReturnValue(0);

        renderProducto();

        const boton = screen.getByRole("button", {
            name: "Agotado",
        });

        expect(boton).toBeDisabled();

        await user.click(boton);

        expect(
            agregarAlCarritoMock,
        ).not.toHaveBeenCalled();
    });
});
