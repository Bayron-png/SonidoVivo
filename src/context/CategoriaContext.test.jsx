import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import api from "../services/api";
import CategoriasProvider, { useCategorias } from "./CategoriaContext";

vi.mock("../services/api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

const ListaCategorias = () => {
  const { categorias } = useCategorias();
  return <p>{categorias.map((categoria) => categoria.titulo).join(", ")}</p>;
};

const AccionesCategorias = () => {
  const { crearCategoria, editarCategoria, eliminarCategoria } = useCategorias();

  return (
    <>
      <button onClick={() => crearCategoria({ nombre: "Teclados", slug: "teclados" })}>
        Crear
      </button>
      <button onClick={() => editarCategoria(3, { nombre: "Pianos", slug: "pianos" })}>
        Editar
      </button>
      <button onClick={() => eliminarCategoria(3)}>Eliminar</button>
    </>
  );
};

const renderCategorias = (children) =>
  render(<CategoriasProvider>{children}</CategoriasProvider>);

describe("CategoriasProvider", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    api.get.mockResolvedValue({ data: [] });
  });

  it("carga y normaliza las categorías devueltas por la API", async () => {
    api.get.mockResolvedValueOnce({
      data: [
        {
          id: 1,
          nombre: "Guitarras Eléctricas",
          slug: "guitarras-electricas",
        },
      ],
    });

    renderCategorias(<ListaCategorias />);

    expect(await screen.findByText("Guitarras Eléctricas")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/categorias");
  });

  it("envía las operaciones CRUD a sus endpoints de categorías", async () => {
    renderCategorias(<AccionesCategorias />);

    fireEvent.click(screen.getByRole("button", { name: "Crear" }));
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    fireEvent.click(screen.getByRole("button", { name: "Eliminar" }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/categorias", {
        nombre: "Teclados",
        slug: "teclados",
      });
      expect(api.put).toHaveBeenCalledWith("/categorias/3", {
        nombre: "Pianos",
        slug: "pianos",
      });
      expect(api.delete).toHaveBeenCalledWith("/categorias/3");
    });
  });
});
