import { describe, expect, it } from "vitest";
import { limpiarRespuesta } from "@/lib/texto";

describe("limpiarRespuesta", () => {
  it("quita emojis sin dejar espacios dobles", () => {
    expect(limpiarRespuesta("¡Hola! 👋 Tenemos lotes 🏡✨ desde S/ 13,000")).toBe(
      "¡Hola! Tenemos lotes desde S/ 13,000"
    );
  });

  it("quita secuencias compuestas y banderas", () => {
    expect(limpiarRespuesta("Equipo 👨‍👩‍👧 de Perú 🇵🇪 listo")).toBe("Equipo de Perú listo");
  });

  it("conserva ©, ® y ™", () => {
    expect(limpiarRespuesta("Araca© InmobIA® Lotes™")).toBe("Araca© InmobIA® Lotes™");
  });

  it("convierte markdown y viñetas a texto plano", () => {
    const entrada = "## Opciones\n**El Naranjal**: desde S/ 18,000\n* Lotes de *200 m²*\n- Pago en 12 meses\n\n\n\nGracias";
    expect(limpiarRespuesta(entrada)).toBe(
      "Opciones\nEl Naranjal: desde S/ 18,000\n– Lotes de 200 m²\n– Pago en 12 meses\n\nGracias"
    );
  });

  it("no altera multiplicaciones ni precios", () => {
    expect(limpiarRespuesta("Lote de 10 * 20 m a S/ 25,000")).toBe("Lote de 10 * 20 m a S/ 25,000");
  });
});
