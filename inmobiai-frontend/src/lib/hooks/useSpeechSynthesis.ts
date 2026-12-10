import { useCallback, useEffect, useRef, useState } from "react";

interface UseSpeechSynthesisOptions {
  lang?: string;
}

const unidades = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve"];
const especiales: Record<number, string> = {
  10: "diez", 11: "once", 12: "doce", 13: "trece", 14: "catorce", 15: "quince",
  16: "dieciséis", 17: "diecisiete", 18: "dieciocho", 19: "diecinueve",
  20: "veinte", 30: "treinta", 40: "cuarenta", 50: "cincuenta",
  60: "sesenta", 70: "setenta", 80: "ochenta", 90: "noventa",
};

function numeroEnPalabras(numero: number): string {
  if (numero < 10) return unidades[numero];
  if (especiales[numero]) return especiales[numero];
  if (numero < 100) return `${especiales[Math.floor(numero / 10) * 10]} y ${unidades[numero % 10]}`;
  if (numero < 1000) {
    const centenas = ["", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos"];
    return numero % 100 === 0 ? centenas[numero / 100] : `${numero === 100 ? "cien" : centenas[Math.floor(numero / 100)]} ${numeroEnPalabras(numero % 100)}`;
  }
  if (numero < 1000000) {
    const miles = Math.floor(numero / 1000);
    const resto = numero % 1000;
    const prefijo = miles === 1 ? "mil" : `${numeroEnPalabras(miles)} mil`;
    return resto ? `${prefijo} ${numeroEnPalabras(resto)}` : prefijo;
  }
  return String(numero);
}

function prepararTextoParaVoz(texto: string): string {
  return texto
    .replace(/S\/\s?([\d,]+)/g, (_, valor: string) => `${numeroEnPalabras(Number(valor.replace(/,/g, "")))} soles`)
    .replace(/\b(\d[\d,]*)\s*m²\b/gi, (_, valor: string) => `${numeroEnPalabras(Number(valor.replace(/,/g, "")))} metros cuadrados`)
    .replace(/\b(\d[\d,]*)\s*lotes?\b/gi, (_, valor: string) => `${numeroEnPalabras(Number(valor.replace(/,/g, "")))} lotes`);
}

export function useSpeechSynthesis({ lang = "es-PE" }: UseSpeechSynthesisOptions = {}) {
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;
  const [speaking, setSpeaking] = useState(false);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);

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
          if (idioma === "es-mx" || idioma === "es-co") puntuacion += 9;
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
    };
  }, [supported]);

  const speak = useCallback(
    (texto: string) => {
      if (!supported) return;
      window.speechSynthesis.cancel();
      const frases = prepararTextoParaVoz(texto)
        .replace(/\s+/g, " ")
        .replace(/\s*([,;:])\s*/g, "$1 ")
        .trim()
        .split(/(?<=[.!?¿])\s+/)
        .filter(Boolean);
      if (!frases.length) return;

      setSpeaking(true);
      let indice = 0;
      const reproducirSiguiente = () => {
        if (indice >= frases.length) {
          setSpeaking(false);
          return;
        }
        const utterance = new SpeechSynthesisUtterance(frases[indice]);
        indice += 1;
        utterance.lang = voiceRef.current?.lang ?? lang;
        if (voiceRef.current) utterance.voice = voiceRef.current;
        // Ritmo comercial cercano: ágil, cálido y con pausas naturales.
        utterance.rate = 0.97;
        utterance.pitch = 1.04;
        utterance.volume = 0.88;
        utterance.onend = reproducirSiguiente;
        utterance.onerror = () => setSpeaking(false);
        window.speechSynthesis.speak(utterance);
      };
      reproducirSiguiente();
    },
    [supported, lang]
  );

  const cancel = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [supported]);

  return { supported, speaking, speak, cancel };
}
