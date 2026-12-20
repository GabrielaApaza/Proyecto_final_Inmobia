import { useCallback, useEffect, useRef, useState } from "react";

interface UseSpeechSynthesisOptions {
  lang?: string;
}

type RitmoVoz = "lento" | "normal" | "rapido";

const VELOCIDADES: Record<RitmoVoz, number> = {
  lento: 0.85,
  normal: 0.97,
  rapido: 1.08,
};

const unidades = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve"];
const especiales: Record<number, string> = {
  10: "diez", 11: "once", 12: "doce", 13: "trece", 14: "catorce", 15: "quince",
  16: "dieciséis", 17: "diecisiete", 18: "dieciocho", 19: "diecinueve",
  20: "veinte", 30: "treinta", 40: "cuarenta", 50: "cincuenta",
  60: "sesenta", 70: "setenta", 80: "ochenta", 90: "noventa",
};

function numeroEnPalabras(numero: number): string {
  if (numero < 10) return unidades[numero];
  if (numero === 100) return "cien";
  if (especiales[numero]) return especiales[numero];
  if (numero < 100) return `${especiales[Math.floor(numero / 10) * 10]} y ${unidades[numero % 10]}`;
  if (numero < 1000) {
    const centenas = ["", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos"];
    return numero % 100 === 0 ? centenas[numero / 100] : `${centenas[Math.floor(numero / 100)]} ${numeroEnPalabras(numero % 100)}`;
  }
  if (numero < 1000000) {
    const miles = Math.floor(numero / 1000);
    const resto = numero % 1000;
    const prefijo = miles === 1 ? "mil" : `${numeroEnPalabras(miles)} mil`;
    return resto ? `${prefijo} ${numeroEnPalabras(resto)}` : prefijo;
  }
  return String(numero);
}

function numeroDeTexto(valor: string): string {
  const numero = Number(valor.replace(/,/g, ""));
  return Number.isSafeInteger(numero) && numero >= 0 ? numeroEnPalabras(numero) : valor;
}

/** Parte el texto en frases cortas: Chrome corta las locuciones largas a los ~15 segundos. */
export function dividirEnFrases(texto: string, maximo = 180): string[] {
  const frases = texto
    .replace(/\s+/g, " ")
    .replace(/\s*([,;:])\s*/g, "$1 ")
    .trim()
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean);
  return frases.flatMap((frase) => {
    if (frase.length <= maximo) return [frase];
    const partes: string[] = [];
    let actual = "";
    for (const trozo of frase.split(/(?<=[,;:])\s+/)) {
      if (actual && (actual + " " + trozo).length > maximo) {
        partes.push(actual);
        actual = trozo;
      } else {
        actual = actual ? `${actual} ${trozo}` : trozo;
      }
    }
    if (actual) partes.push(actual);
    return partes;
  });
}

export function prepararTextoParaVoz(texto: string): string {
  return texto
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[*_#`>|~]+/g, " ")
    .replace(/^\s*[-•]\s+/gm, "")
    .replace(/^\s*\d+[.)]\s+/gm, "")
    .replace(/\b([\d,]+)\s*[–-]\s*([\d,]+)\s*m(?:²|2)(?=\s|$|[.,;:!?])/gi,
      (_, minimo: string, maximo: string) => `de ${numeroDeTexto(minimo)} a ${numeroDeTexto(maximo)} metros cuadrados`)
    .replace(/S\/\.?\s?([\d,]+)/gi, (_, valor: string) => `${numeroDeTexto(valor)} soles`)
    .replace(/(?:US\$|\$)\s?([\d,]+)/gi, (_, valor: string) => `${numeroDeTexto(valor)} dólares`)
    .replace(/\b([\d,]+)\s*m(?:²|2)(?=\s|$|[.,;:!?])/gi, (_, valor: string) => `${numeroDeTexto(valor)} metros cuadrados`)
    .replace(/\b([\d,]+)\s*(?:mts2|mt2)\b/gi, (_, valor: string) => `${numeroDeTexto(valor)} metros cuadrados`)
    .replace(/\b([\d,]+)\s*ha\b/gi, (_, valor: string) => `${numeroDeTexto(valor)} hectáreas`)
    .replace(/\b([\d,]+)\s*km\b/gi, (_, valor: string) => `${numeroDeTexto(valor)} kilómetros`)
    .replace(/\b(\d)\s*m\b/gi, (_, valor: string) => `${numeroDeTexto(valor)} metros`)
    .replace(/\b([\d,]+)\s*lotes?\b/gi, (_, valor: string) => `${numeroDeTexto(valor)} lotes`)
    .replace(/\bMz\.?\s?/gi, "manzana ")
    .replace(/\bLt\.?\s?/gi, "lote ")
    .replace(/\bAv\.?\s/gi, "avenida ")
    .replace(/\bUrb\.?\s/gi, "urbanización ")
    .replace(/\bJr\.?\s/gi, "jirón ")
    .replace(/\bN[°º]\s?/gi, "número ")
    .replace(/\s?%/g, " por ciento")
    .replace(/\ba\. ?m\./gi, "de la mañana")
    .replace(/\bp\. ?m\./gi, "de la tarde")
    .replace(/\bvs\.?\s/gi, "frente a ")
    .replace(/\s[–—]\s/g, ", ")
    .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, "")
    .replace(/\s*\n+\s*/g, ". ")
    .replace(/\s{2,}/g, " ")
    .replace(/\.\s*\./g, ".")
    .trim();
}

export function useSpeechSynthesis({ lang = "es-PE" }: UseSpeechSynthesisOptions = {}) {
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;
  const [speaking, setSpeaking] = useState(false);
  const ritmoRef = useRef<RitmoVoz>("normal");
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  // Cada lectura tiene un número: los eventos de una lectura cancelada no afectan a la nueva.
  const turnoRef = useRef(0);
  const setRitmo = useCallback((ritmo: RitmoVoz) => {
    ritmoRef.current = ritmo;
  }, []);

  useEffect(() => {
    if (!supported) return;
    const elegirVoz = () => {
      const voces = window.speechSynthesis.getVoices();
      const candidatas = voces.filter((v) => v.lang.toLowerCase().startsWith("es"));
      voiceRef.current = candidatas
        .map((voz) => {
          const nombre = voz.name.toLowerCase();
          const idioma = voz.lang.toLowerCase();
          let puntuacion = 0;
          if (idioma === "es-pe") puntuacion += 12;
          if (idioma === "es-mx" || idioma === "es-co" || idioma === "es-us" || idioma === "es-419") puntuacion += 9;
          if (idioma === "es-es") puntuacion += 6;
          if (/natural|neural|premium|enhanced/.test(nombre)) puntuacion += 8;
          if (/microsoft|google/.test(nombre)) puntuacion += 3;
          if (/sabina|dalia|helena|laura|elena|sofia|monica/.test(nombre)) puntuacion += 4;
          if (/sabina/.test(nombre)) puntuacion += 12;
          if (/dalia|helena/.test(nombre)) puntuacion += 5;
          if (/compact|espeak|festival/.test(nombre)) puntuacion -= 8;
          return { voz, puntuacion };
        })
        .sort((a, b) => b.puntuacion - a.puntuacion)[0]?.voz ?? null;
    };
    elegirVoz();
    window.speechSynthesis.addEventListener("voiceschanged", elegirVoz);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", elegirVoz);
      turnoRef.current += 1;
      window.speechSynthesis.cancel();
    };
  }, [supported]);

  const speak = useCallback(
    (texto: string) => {
      if (!supported) return;
      const turno = ++turnoRef.current;
      window.speechSynthesis.cancel();
      const frases = dividirEnFrases(prepararTextoParaVoz(texto));
      if (!frases.length) {
        setSpeaking(false);
        return;
      }

      setSpeaking(true);
      let indice = 0;
      const reproducirSiguiente = () => {
        if (turno !== turnoRef.current) return;
        if (indice >= frases.length) {
          setSpeaking(false);
          return;
        }
        const utterance = new SpeechSynthesisUtterance(frases[indice]);
        indice += 1;
        utterance.lang = voiceRef.current?.lang ?? lang;
        if (voiceRef.current) utterance.voice = voiceRef.current;
        // Ritmo cercano y pausado, con una pausa breve entre frases.
        utterance.rate = VELOCIDADES[ritmoRef.current];
        utterance.pitch = 1.02;
        utterance.volume = 0.95;
        utterance.onend = () => window.setTimeout(reproducirSiguiente, 120);
        utterance.onerror = () => {
          if (turno === turnoRef.current) setSpeaking(false);
        };
        window.speechSynthesis.speak(utterance);
      };
      reproducirSiguiente();
    },
    [supported, lang]
  );

  const cancel = useCallback(() => {
    if (!supported) return;
    turnoRef.current += 1;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [supported]);

  return { supported, speaking, speak, cancel, setRitmo };
}
