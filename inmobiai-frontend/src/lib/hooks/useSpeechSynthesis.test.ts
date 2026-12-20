import { describe, expect, it } from "vitest";
import { dividirEnFrases, prepararTextoParaVoz } from "./useSpeechSynthesis";

describe("lectura en voz alta", () => {
  it("lee montos, metros y porcentajes en palabras", () => {
    const texto = prepararTextoParaVoz("Lotes de 150–270 m² desde S/ 13,900 con 20 % de inicial.");
    expect(texto).toContain("de ciento cincuenta a doscientos setenta metros cuadrados");
    expect(texto).toContain("trece mil novecientos soles");
    expect(texto).toContain("20 por ciento");
  });

  it("convierte listas en frases y quita símbolos", () => {
    const texto = prepararTextoParaVoz("Formas de pago:\n– Al contado\n– 12 meses");
    expect(texto).not.toContain("–");
    expect(texto).toContain("Al contado");
  });

  it("no corta una pregunta en el signo de apertura", () => {
    expect(dividirEnFrases("Hola. ¿Buscas un lote? Te ayudo.")).toEqual(["Hola.", "¿Buscas un lote?", "Te ayudo."]);
  });

  it("parte frases muy largas en las comas", () => {
    const larga = Array.from({ length: 12 }, (_, i) => `parte número ${i} de la frase`).join(", ") + ".";
    const partes = dividirEnFrases(larga, 80);
    expect(partes.length).toBeGreaterThan(1);
    expect(partes.every((p) => p.length <= 80)).toBe(true);
  });
});
