import { useCallback, useEffect, useRef, useState } from "react";

interface UseSpeechRecognitionOptions {
  lang?: string;
  onResult?: (finalText: string) => void;
}

function describirError(error: string): string | null {
  switch (error) {
    case "not-allowed":
    case "service-not-allowed":
      return "No hay permiso para usar el micrófono. Habilítalo en los permisos del navegador y vuelve a intentar.";
    case "audio-capture":
      return "No se encontró un micrófono disponible. Conecta o habilita uno y vuelve a intentar.";
    case "network":
      return "Falló la conexión del reconocimiento de voz. Revisa tu conexión e inténtalo de nuevo.";
    case "no-speech":
      return "No detecté voz. Pulsa el micrófono para volver a intentarlo.";
    default:
      return error === "aborted" ? null : "No se pudo iniciar el reconocimiento de voz. Vuelve a intentarlo.";
  }
}

export function useSpeechRecognition({ lang = "es-PE", onResult }: UseSpeechRecognitionOptions = {}) {
  const [supported] = useState(
    () => typeof window !== "undefined" && !!(window.SpeechRecognition || window.webkitSpeechRecognition)
  );
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const onResultRef = useRef(onResult);

  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  useEffect(() => {
    if (!supported) return;
    const Ctor = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Ctor) return;

    const recognition = new Ctor();
    recognition.lang = lang;
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interim = "";
      let final = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const alt = event.results[i][0]?.transcript ?? "";
        if (event.results[i].isFinal) final += alt;
        else interim += alt;
      }
      setInterimText(interim);
      if (final.trim()) {
        onResultRef.current?.(final.trim());
      }
    };
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = (event) => {
      setListening(false);
      setError(describirError(event.error));
    };

    recognitionRef.current = recognition;
    return () => {
      recognition.onresult = null;
      recognition.onend = null;
      recognition.onerror = null;
      try {
        recognition.stop();
      } catch {
        // ya estaba detenido
      }
    };
  }, [supported, lang]);

  const start = useCallback(() => {
    if (!recognitionRef.current) return;
    setInterimText("");
    setError(null);
    try {
      recognitionRef.current.start();
      setListening(true);
    } catch (error) {
      if (error instanceof DOMException && error.name === "InvalidStateError") {
        setListening(true);
        return;
      }
      setListening(false);
      setError("No se pudo iniciar el micrófono. Revisa los permisos del navegador e inténtalo de nuevo.");
    }
  }, []);

  const stop = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // sin efecto si ya estaba detenido
    }
    setListening(false);
  }, []);

  return { supported, listening, interimText, error, start, stop };
}
