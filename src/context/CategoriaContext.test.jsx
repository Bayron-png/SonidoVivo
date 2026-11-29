import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import api from "../services/api";
import ProductProvider from "./ProductoContext";
import CategoriasProvider, { useCategorias } from "./CategoriaContext";

vi.mock("../services/api", () => ({
  default: {
    get: vi.fn(),
  },
}));

const ListaCategorias = () => {
  const { categorias } = useCategorias();
  return <p>{categorias.map((categoria) => categoria.titulo).join(", ")}</p>;
};

describe("CategoriasProvider", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("deriva las categorías de los productos devueltos por el backend", async () => {
    api.get.mockResolvedValueOnce({
      data: [
        {
          id: "GE001",
          nombre: "Guitarra",
          categoria: "Guitarras Eléctricas",
          categoria_slug: "guitarras-electricas",
        },
        {
          id: "GE002",
          nombre: "Otra guitarra",
          categoria: "Guitarras Eléctricas",
          categoria_slug: "guitarras-electricas",
        },
      ],
    });

    render(
      <ProductProvider>
        <CategoriasProvider>
          <ListaCategorias />
        </CategoriasProvider>
      </ProductProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByText("Guitarras Eléctricas"),
      ).toBeInTheDocument();
    });
    expect(screen.getByText("Guitarras Eléctricas").textContent).not.toContain(",");
  });
});
