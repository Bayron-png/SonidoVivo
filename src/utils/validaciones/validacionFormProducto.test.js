
import { describe, it, expect } from "vitest";

import {
  validarNombreProducto,
  validarIdProducto,
  validarMarca,
  validarModelo,
  validarCategoria,
  validarPrecio,
  validarStock,
  validarImagen,
} from "./validacionFormProducto";

describe("validarNombreProducto", () => {
  it.each([
    "Guitarra acústica",
    "Piano",
    "ABC",
  ])("Acepta el nombre válido: %s", (nombre) => {
    expect(validarNombreProducto(nombre)).toBe("");
  });

  it.each([
    "",
    "   ",
    "A",
    "AB",
  ])("Rechaza el nombre inválido: %s", (nombre) => {
    expect(validarNombreProducto(nombre)).not.toBe("");
  });
});

describe("validarIdProducto", () => {
  it.each([
    "GA001",
    "GE006",
    "A".repeat(20),
  ])("Acepta el ID válido: %s", (id) => {
    expect(validarIdProducto(id)).toBe("");
  });

  it.each([
    "",
    "   ",
    "A".repeat(21),
  ])("Rechaza el ID inválido: %s", (id) => {
    expect(validarIdProducto(id)).not.toBe("");
  });

  it("Informa cuando el ID supera los 20 caracteres", () => {
    expect(
      validarIdProducto("A".repeat(21)),
    ).toBe("El ID no puede superar 20 caracteres");
  });
});

describe("validarMarca", () => {
  it.each([
    "Yamaha",
    "Fender",
  ])("Acepta la marca: %s", (marca) => {
    expect(validarMarca(marca)).toBe("");
  });

  it.each([
    "",
    "   ",
  ])("Rechaza la marca vacía: %s", (marca) => {
    expect(validarMarca(marca)).not.toBe("");
  });
});

describe("validarModelo", () => {
  it.each([
    "JR1",
    "Stratocaster",
  ])("Acepta el modelo: %s", (modelo) => {
    expect(validarModelo(modelo)).toBe("");
  });

  it.each([
    "",
    "   ",
  ])("Rechaza el modelo vacío: %s", (modelo) => {
    expect(validarModelo(modelo)).not.toBe("");
  });
});

describe("validarCategoria", () => {
  it("Acepta una categoría seleccionada", () => {
    expect(
      validarCategoria("guitarras-acusticas"),
    ).toBe("");
  });

  it.each([
    "",
    null,
    undefined,
  ])("Rechaza la categoría no seleccionada: %s", (categoria) => {
    expect(validarCategoria(categoria)).toBe(
      "Selecciona una categoría",
    );
  });
});

describe("validarPrecio", () => {
  it.each([
    150000,
    "150000",
    0,
    "0",
  ])("Acepta el precio válido: %s", (precio) => {
    expect(validarPrecio(precio)).toBe("");
  });

  it.each([
    "",
    "   ",
    null,
    undefined,
  ])("Rechaza el precio vacío: %s", (precio) => {
    expect(validarPrecio(precio)).toBe(
      "El precio es obligatorio",
    );
  });

  it.each([
    -1,
    -5000,
    "-100",
  ])("Rechaza el precio negativo: %s", (precio) => {
    expect(validarPrecio(precio)).toBe(
      "El precio no puede ser negativo",
    );
  });

  it.each([
    "abc",
    "Infinity",
    NaN,
    Infinity,
  ])("Rechaza el precio no numérico o no finito: %s", (precio) => {
    expect(validarPrecio(precio)).not.toBe("");
  });
});

describe("validarStock", () => {
  it.each([
    0,
    1,
    10,
    "15",
    "0",
  ])("Acepta el stock válido: %s", (stock) => {
    expect(validarStock(stock)).toBe("");
  });

  it.each([
    "",
    "   ",
    null,
    undefined,
  ])("Rechaza el stock vacío: %s", (stock) => {
    expect(validarStock(stock)).toBe(
      "El stock es obligatorio",
    );
  });

  it.each([
    -1,
    "-5",
    1.5,
    "2.5",
    "abc",
    Infinity,
  ])("Rechaza el stock inválido: %s", (stock) => {
    expect(validarStock(stock)).toBe(
      "Debe ser un número entero, 0 o mayor",
    );
  });
});

describe("validarImagen", () => {
  it.each([
    "/productos/ga001.png",
    "./productos/ga001.png",
    "../imagenes/ga001.png",
    "https://ejemplo.com/guitarra.png",
    "http://ejemplo.com/guitarra.png",
  ])("Acepta la ruta de imagen: %s", (imagen) => {
    expect(validarImagen(imagen)).toBe("");
  });

  it.each([
    "",
    "   ",
    null,
    undefined,
  ])("Rechaza la imagen vacía: %s", (imagen) => {
    expect(validarImagen(imagen)).toBe(
      "La imagen es obligatoria",
    );
  });

  it.each([
    "guitarra.png",
    "texto cualquiera",
    "ftp://ejemplo.com/imagen.png",
    "https://",
    "/productos/mi imagen.png",
  ])("Rechaza la ruta inválida: %s", (imagen) => {
    expect(validarImagen(imagen)).toBe(
      "Ingresa una ruta válida (/...)",
    );
  });
});
