
import { describe, it, expect } from "vitest";

import { validarNombre } from "./validacionNombre";
import { validarApellido } from "./validacionApellido";
import { validarCorreo } from "./validacionCorreo";
import { validarCorreoLogin } from "./validacionCorreoLogin";
import { validarPassword } from "./validacionPassword";
import { validarConfirmPassword } from "./validacionConfirmPassword";

describe("validarNombre", () => {
  it.each([
    "Miguel",
    "José",
    "María",
    "Juan Pablo",
    "Íñigo",
  ])("Acepta el nombre válido: %s", (nombre) => {
    expect(validarNombre(nombre)).toBe("");
  });

  it.each([
    "",
    "   ",
    null,
    undefined,
  ])("Rechaza el nombre vacío: %s", (nombre) => {
    expect(validarNombre(nombre)).toBe(
      "Este campo es obligatorio",
    );
  });

  it.each([
    "Ana",
    "Leo",
    "A B",
  ])("Rechaza el nombre demasiado corto: %s", (nombre) => {
    expect(validarNombre(nombre)).toBe(
      "Debe tener al menos 4 letras",
    );
  });

  it.each([
    "Miguel123",
    "Juan!",
    "Jose_Miguel",
  ])("Rechaza caracteres inválidos: %s", (nombre) => {
    expect(validarNombre(nombre)).toBe(
      "Solo puede contener letras y espacios",
    );
  });
});

describe("validarApellido", () => {
  it.each([
    "Ibarra",
    "González",
    "Muñoz",
    "Díaz",
    "De la Cruz",
  ])("Acepta el apellido válido: %s", (apellido) => {
    expect(validarApellido(apellido)).toBe("");
  });

  it.each([
    "",
    "   ",
    null,
    undefined,
  ])("Rechaza el apellido vacío: %s", (apellido) => {
    expect(validarApellido(apellido)).toBe(
      "Este campo es obligatorio",
    );
  });

  it.each([
    "Paz",
    "Sol",
    "A B",
  ])("Rechaza el apellido demasiado corto: %s", (apellido) => {
    expect(validarApellido(apellido)).toBe(
      "Debe tener al menos 4 letras",
    );
  });

  it.each([
    "Ibarra123",
    "González!",
    "De_la_Cruz",
  ])("Rechaza caracteres inválidos: %s", (apellido) => {
    expect(validarApellido(apellido)).toBe(
      "Solo puede contener letras y espacios",
    );
  });
});

describe("validarCorreo", () => {
  it.each([
    "cliente@example.com",
    "admin@sonidovivo.cl",
    "usuario.nombre@example.com",
    "usuario+prueba@example.com",
    "USUARIO@EXAMPLE.COM",
  ])("Acepta el correo válido: %s", (correo) => {
    expect(validarCorreo(correo)).toBe("");
  });

  it.each([
    "",
    "   ",
    null,
    undefined,
  ])("Rechaza el correo vacío: %s", (correo) => {
    expect(validarCorreo(correo)).toBe(
      "Este campo es obligatorio",
    );
  });

  it.each([
    "usuario",
    "usuario@",
    "@example.com",
    "usuario@example",
    "usuario@@example.com",
    "usuario nombre@example.com",
    "usuario@example.",
  ])("Rechaza el correo inválido: %s", (correo) => {
    expect(validarCorreo(correo)).toBe(
      "Ingresa un correo valido",
    );
  });
});

describe("validarCorreoLogin", () => {
  it.each([
    "admin@example.com",
    "cliente@sonidovivo.cl",
    "usuario.nombre@example.com",
    "USUARIO@EXAMPLE.COM",
  ])("Acepta el correo de login válido: %s", (correo) => {
    expect(validarCorreoLogin(correo)).toBe("");
  });

  it.each([
    "",
    "   ",
    "usuario",
    "usuario@",
    "@example.com",
    "usuario@example",
    "usuario@@example.com",
    null,
    undefined,
  ])("Rechaza el correo de login inválido: %s", (correo) => {
    expect(validarCorreoLogin(correo)).toBe(
      "El correo no tiene un formato valido",
    );
  });
});

describe("validarPassword", () => {
  it.each([
    "Password123!",
    "Abcdefgh",
    "ABCDEFGH",
    "Clave123",
    "Clave con espacios",
  ])("Acepta la contraseña válida: %s", (password) => {
    expect(validarPassword(password)).toBe("");
  });

  it.each([
    "",
    "   ",
    null,
    undefined,
  ])("Rechaza la contraseña vacía: %s", (password) => {
    expect(validarPassword(password)).toBe(
      "Este campo es obligatorio",
    );
  });

  it.each([
    "Abc",
    "Abc123",
    "Abcdefg",
  ])("Rechaza la contraseña demasiado corta: %s", (password) => {
    expect(validarPassword(password)).toBe(
      "Debe tener al menos 8 caracteres",
    );
  });

  it.each([
    "password123",
    "abcdefghi",
    "12345678",
  ])("Rechaza la contraseña sin mayúsculas: %s", (password) => {
    expect(validarPassword(password)).toBe(
      "La contraseña debe contener al menos una letra mayúscula.",
    );
  });

  it("Considera los espacios en la longitud de la contraseña", () => {
    expect(validarPassword("Abc defg")).toBe("");
  });
});

describe("validarConfirmPassword", () => {
  it.each([
    ["Password123!", "Password123!"],
    ["Clave123", "Clave123"],
    ["Abcdefgh", "Abcdefgh"],
  ])("Acepta las contraseñas coincidentes %#", (confirmacion, password) => {
    expect(
      validarConfirmPassword(confirmacion, password),
    ).toBe("");
  });

  it.each([
    ["Password123!", "Password456!"],
    ["Clave123", "clave123"],
    ["Clave123 ", "Clave123"],
  ])("Rechaza las contraseñas diferentes %#", (confirmacion, password) => {
    expect(
      validarConfirmPassword(confirmacion, password),
    ).toBe("Las contraseñas no coinciden");
  });

  it("No muestra error de coincidencia cuando la confirmación está vacía", () => {
    expect(
      validarConfirmPassword("", "Password123!"),
    ).toBe("");
  });
});
