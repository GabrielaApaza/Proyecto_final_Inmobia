/**
 * Limpia el texto que devuelven los modelos de lenguaje antes de mostrarlo:
 * quita emojis y pictogramas, convierte el markdown más común a texto plano
 * y normaliza viñetas y espacios para que se lea como un mensaje escrito por
 * una persona.
 */
// ©, ® y ™ también son "pictográficos" para Unicode, pero son texto legítimo.
const EMOJIS =
  /(?![\u00A9\u00AE\u2122])\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|\uFE0E|\uFE0F|\u20E3|\u200D/gu;

export function limpiarRespuesta(texto: string): string {
  return texto
    .replace(EMOJIS, "")
    // **negrita**, __negrita__, *cursiva*, `código`
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/(^|[^\w*])\*(?!\s)([^*\n]+?)\*(?!\w)/g, "$1$2")
    .replace(/`([^`\n]+)`/g, "$1")
    // Encabezados markdown (# Título)
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    // Viñetas: "* ", "- ", "• " al inicio de línea → "– "
    .replace(/^[ \t]*[*\-•·▪►✓✔]\s+/gm, "– ")
    // Espacios repetidos que quedan al quitar emojis
    .replace(/[ \t]{2,}/g, " ")
    .replace(/[ \t]+$/gm, "")
    .replace(/^[ \t]+/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
