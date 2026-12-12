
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
} from "@testing-library/react";

import useGestionCategorias from "./useGestionCategorias";
import { useCategorias } from "../../context/CategoriaContext";

vi.mock("../../context/CategoriaContext", () => ({
    useCategorias: vi.fn(),
}));

const cargarCategoriasMock = vi.fn();
const crearCategoriaMock = vi.fn();
const editarCategoriaMock = vi.fn();
const eliminarCategoriaMock = vi.fn();

const categoriasMock = [
    {
        id: 1,
        nombre: "Guitarras Acústicas",
        titulo: "Guitarras Acústicas",
        slug: "guitarras-acusticas",
    },
    {
        id: 2,
        nombre: "Guitarras Eléctricas",
        titulo: "Guitarras Eléctricas",
        slug: "guitarras-electricas",
    },
    {
        id: 3,
        nombre: "Teclados",
        titulo: "Teclados",
        slug: "teclados",
    },
];

const datosCategoriaMock = {
    nombre: "Instrumentos de viento",
    slug: "instrumentos-viento",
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

describe("useGestionCategorias", () => {
    beforeEach(() => {
        vi.resetAllMocks();

        cargarCategoriasMock.mockResolvedValue(true);
        crearCategoriaMock.mockResolvedValue({});
        editarCategoriaMock.mockResolvedValue({});
        eliminarCategoriaMock.mockResolvedValue({});

        useCategorias.mockReturnValue({
            categorias: categoriasMock,
            totalCategorias: categoriasMock.length,
            cargando: false,
            error: "",
            cargarCategorias: cargarCategoriasMock,
            crearCategoria: crearCategoriaMock,
            editarCategoria: editarCategoriaMock,
            eliminarCategoria: eliminarCategoriaMock,
        });

        vi.spyOn(window, "confirm").mockReturnValue(true);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("Expone correctamente los estados iniciales", () => {
        const { result } = renderHook(useGestionCategorias);

        expect(result.current.categorias).toEqual(
            categoriasMock,
        );

        expect(result.current.totalCategorias).toBe(3);
        expect(result.current.busqueda).toBe("");
        expect(result.current.categoriaEditando).toBeNull();
        expect(result.current.procesando).toBe(false);
        expect(result.current.errorOperacion).toBe("");
        expect(result.current.mensaje).toBe("");
        expect(result.current.cargando).toBe(false);
        expect(result.current.error).toBe("");
    });

    it("Muestra todas las categorías cuando no hay búsqueda", () => {
        const { result } = renderHook(useGestionCategorias);

        expect(result.current.categoriasFiltradas).toEqual(
            categoriasMock,
        );
    });

    it("Filtra las categorías por título", () => {
        const { result } = renderHook(useGestionCategorias);

        act(() => {
            result.current.setBusqueda("Guitarras");
        });

        expect(result.current.categoriasFiltradas).toEqual([
            categoriasMock[0],
            categoriasMock[1],
        ]);
    });

    it("Filtra por slug ignorando mayúsculas y espacios externos", () => {
        const { result } = renderHook(useGestionCategorias);

        act(() => {
            result.current.setBusqueda(
                "  GUITARRAS-ACUSTICAS  ",
            );
        });

        expect(result.current.categoriasFiltradas).toEqual([
            categoriasMock[0],
        ]);
    });

    it("Devuelve una lista vacía cuando no hay coincidencias", () => {
        const { result } = renderHook(useGestionCategorias);

        act(() => {
            result.current.setBusqueda("baterias");
        });

        expect(result.current.categoriasFiltradas).toEqual([]);
    });

    it("Selecciona una categoría para editar", () => {
        const { result } = renderHook(useGestionCategorias);

        act(() => {
            result.current.iniciarEdicion(categoriasMock[0]);
        });

        expect(result.current.categoriaEditando).toEqual(
            categoriasMock[0],
        );

        expect(result.current.errorOperacion).toBe("");
        expect(result.current.mensaje).toBe("");
    });

    it("Cancela correctamente la edición", () => {
        const { result } = renderHook(useGestionCategorias);

        act(() => {
            result.current.iniciarEdicion(categoriasMock[0]);
        });

        act(() => {
            result.current.cancelarEdicion();
        });

        expect(result.current.categoriaEditando).toBeNull();
        expect(result.current.errorOperacion).toBe("");
    });

    it.each([
        { nombre: "", slug: "baterias" },
        { nombre: "Baterías", slug: "" },
        { nombre: "   ", slug: "   " },
    ])("Rechaza los campos obligatorios vacíos: %o", async (datos) => {
        const { result } = renderHook(useGestionCategorias);

        await act(async () => {
            await expect(
                result.current.guardarCategoria(datos),
            ).resolves.toBe(false);
        });

        expect(result.current.errorOperacion).toBe(
            "Completa el nombre y el slug de la categoría.",
        );

        expect(crearCategoriaMock).not.toHaveBeenCalled();
        expect(editarCategoriaMock).not.toHaveBeenCalled();
    });

    it.each([
        "Guitarras",
        "guitarras acusticas",
        "guitarras_acusticas",
        "-guitarras",
        "guitarras--acusticas",
    ])("Rechaza el slug inválido: %s", async (slug) => {
        const { result } = renderHook(useGestionCategorias);

        await act(async () => {
            await expect(
                result.current.guardarCategoria({
                    nombre: "Nueva categoría",
                    slug,
                }),
            ).resolves.toBe(false);
        });

        expect(result.current.errorOperacion).toBe(
            "El slug solo puede contener minúsculas, números y guiones.",
        );

        expect(crearCategoriaMock).not.toHaveBeenCalled();
    });

    it("Impide crear una categoría con un slug duplicado", async () => {
        const { result } = renderHook(useGestionCategorias);

        await act(async () => {
            await expect(
                result.current.guardarCategoria({
                    nombre: "Otra categoría",
                    slug: "teclados",
                }),
            ).resolves.toBe(false);
        });

        expect(result.current.errorOperacion).toBe(
            "Ya existe una categoría con ese slug.",
        );

        expect(crearCategoriaMock).not.toHaveBeenCalled();
    });

    it("Crea una categoría eliminando espacios externos", async () => {
        const { result } = renderHook(useGestionCategorias);

        await act(async () => {
            await expect(
                result.current.guardarCategoria({
                    nombre: "  Instrumentos de viento  ",
                    slug: "  instrumentos-viento  ",
                }),
            ).resolves.toBe(true);
        });

        expect(crearCategoriaMock).toHaveBeenCalledWith(
            datosCategoriaMock,
        );

        expect(editarCategoriaMock).not.toHaveBeenCalled();
        expect(cargarCategoriasMock).toHaveBeenCalledTimes(1);

        expect(result.current.mensaje).toBe(
            "Categoría creada correctamente.",
        );

        expect(result.current.procesando).toBe(false);
    });

    it("Permite editar una categoría conservando su propio slug", async () => {
        const { result } = renderHook(useGestionCategorias);

        act(() => {
            result.current.iniciarEdicion(categoriasMock[0]);
        });

        const datos = {
            nombre: "Guitarras Acústicas Actualizadas",
            slug: "guitarras-acusticas",
        };

        await act(async () => {
            await expect(
                result.current.guardarCategoria(datos),
            ).resolves.toBe(true);
        });

        expect(editarCategoriaMock).toHaveBeenCalledWith(
            1,
            datos,
        );

        expect(crearCategoriaMock).not.toHaveBeenCalled();
        expect(cargarCategoriasMock).toHaveBeenCalledTimes(1);
        expect(result.current.categoriaEditando).toBeNull();

        expect(result.current.mensaje).toBe(
            "Categoría actualizada correctamente.",
        );
    });

    it("Impide utilizar el slug de otra categoría durante la edición", async () => {
        const { result } = renderHook(useGestionCategorias);

        act(() => {
            result.current.iniciarEdicion(categoriasMock[0]);
        });

        await act(async () => {
            await expect(
                result.current.guardarCategoria({
                    nombre: "Categoría actualizada",
                    slug: "teclados",
                }),
            ).resolves.toBe(false);
        });

        expect(result.current.errorOperacion).toBe(
            "Ya existe una categoría con ese slug.",
        );

        expect(editarCategoriaMock).not.toHaveBeenCalled();
    });

    it("Informa cuando el cambio se guarda pero falla la recarga", async () => {
        cargarCategoriasMock.mockResolvedValueOnce(false);

        const { result } = renderHook(useGestionCategorias);

        await act(async () => {
            await expect(
                result.current.guardarCategoria(datosCategoriaMock),
            ).resolves.toBe(false);
        });

        expect(crearCategoriaMock).toHaveBeenCalledTimes(1);

        expect(result.current.errorOperacion).toBe(
            "El cambio se guardó, pero no se pudo actualizar la lista. Intenta recargarla.",
        );

        expect(result.current.procesando).toBe(false);
        expect(result.current.mensaje).toBe("");
    });

    it.each([
        [
            crearErrorHttp(409, "El slug ya existe"),
            "El slug ya existe",
        ],
        [
            {
                response: {
                    data: {
                        message: "Categoría inválida",
                    },
                },
            },
            "Categoría inválida",
        ],
        [
            new Error("Network Error"),
            "Network Error",
        ],
        [
            {},
            "No se pudo completar la operación",
        ],
    ])("Recupera correctamente los mensajes de error %#", async (error, mensaje) => {
        crearCategoriaMock.mockRejectedValueOnce(error);

        const { result } = renderHook(useGestionCategorias);

        await act(async () => {
            await expect(
                result.current.guardarCategoria(datosCategoriaMock),
            ).resolves.toBe(false);
        });

        expect(result.current.errorOperacion).toBe(mensaje);
        expect(result.current.procesando).toBe(false);
        expect(result.current.mensaje).toBe("");
        expect(cargarCategoriasMock).not.toHaveBeenCalled();
    });

    it("No elimina la categoría si el usuario cancela la confirmación", async () => {
        window.confirm.mockReturnValueOnce(false);

        const { result } = renderHook(useGestionCategorias);

        await act(async () => {
            await expect(
                result.current.borrarCategoria(categoriasMock[0]),
            ).resolves.toBe(false);
        });

        expect(window.confirm).toHaveBeenCalledWith(
            '¿Eliminar la categoría "Guitarras Acústicas"?',
        );

        expect(eliminarCategoriaMock).not.toHaveBeenCalled();
        expect(cargarCategoriasMock).not.toHaveBeenCalled();
    });

    it("Elimina correctamente una categoría confirmada", async () => {
        const { result } = renderHook(useGestionCategorias);

        await act(async () => {
            await expect(
                result.current.borrarCategoria(categoriasMock[2]),
            ).resolves.toBe(true);
        });

        expect(eliminarCategoriaMock).toHaveBeenCalledWith(3);
        expect(cargarCategoriasMock).toHaveBeenCalledTimes(1);

        expect(result.current.mensaje).toBe(
            "Categoría eliminada correctamente.",
        );

        expect(result.current.procesando).toBe(false);
    });

    it("Informa cuando se elimina la categoría pero falla la recarga", async () => {
        cargarCategoriasMock.mockResolvedValueOnce(false);

        const { result } = renderHook(useGestionCategorias);

        await act(async () => {
            await expect(
                result.current.borrarCategoria(categoriasMock[2]),
            ).resolves.toBe(false);
        });

        expect(result.current.errorOperacion).toBe(
            "La categoría se eliminó, pero no se pudo actualizar la lista. Intenta recargarla.",
        );

        expect(result.current.procesando).toBe(false);
    });

    it("Muestra el conflicto al eliminar una categoría con productos asociados", async () => {
        eliminarCategoriaMock.mockRejectedValueOnce(
            crearErrorHttp(
                409,
                "La categoría tiene productos asociados",
            ),
        );

        const { result } = renderHook(useGestionCategorias);

        await act(async () => {
            await expect(
                result.current.borrarCategoria(categoriasMock[0]),
            ).resolves.toBe(false);
        });

        expect(result.current.errorOperacion).toBe(
            "La categoría tiene productos asociados",
        );

        expect(result.current.mensaje).toBe("");
        expect(result.current.procesando).toBe(false);
        expect(cargarCategoriasMock).not.toHaveBeenCalled();
    });

    it("Mantiene el estado de procesamiento mientras guarda una categoría", async () => {
        const { promesa, resolver } = crearPromesaPendiente();

        crearCategoriaMock.mockReturnValueOnce(promesa);

        const { result } = renderHook(useGestionCategorias);

        let operacion;

        act(() => {
            operacion = result.current.guardarCategoria(
                datosCategoriaMock,
            );
        });

        expect(result.current.procesando).toBe(true);

        await act(async () => {
            resolver({});
            await operacion;
        });

        expect(result.current.procesando).toBe(false);

        expect(result.current.mensaje).toBe(
            "Categoría creada correctamente.",
        );
    });

    it("Mantiene el estado de procesamiento mientras elimina una categoría", async () => {
        const { promesa, resolver } = crearPromesaPendiente();

        eliminarCategoriaMock.mockReturnValueOnce(promesa);

        const { result } = renderHook(useGestionCategorias);

        let operacion;

        act(() => {
            operacion = result.current.borrarCategoria(
                categoriasMock[2],
            );
        });

        expect(result.current.procesando).toBe(true);

        await act(async () => {
            resolver({});
            await operacion;
        });

        expect(result.current.procesando).toBe(false);

        expect(result.current.mensaje).toBe(
            "Categoría eliminada correctamente.",
        );
    });
});
