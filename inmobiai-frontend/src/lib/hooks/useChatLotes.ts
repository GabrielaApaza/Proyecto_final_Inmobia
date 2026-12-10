import { useCallback, useRef, useState } from "react";
import { AI_SERVICE_URL } from "@/lib/assistant/aiService";

/**
 * Habla SIEMPRE con nuestro propio backend (inmobiai-ai-service), nunca
 * directo con la API de xAI: así la API key nunca viaja al navegador.
 */
const CHAT_TIMEOUT_MS = 30_000;

export type Clasificacion = "caliente" | "tibio" | "frio";

export interface ChatLotesMensaje {
  id: number;
  rol: "usuario" | "asistente";
  texto: string;
  hora: string;
  clasificacion?: Clasificacion;
  redirigirAsesor?: boolean;
  consultaOriginal?: string;
}

interface RespuestaBackend {
  respuesta: string;
  clasificacion: Clasificacion;
  redirigir_asesor: boolean;
  motivo: string;
  senal_detectada: string | null;
}

const horaAhora = () => new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });

/**
 * Red de seguridad LOCAL: si el backend no responde (sin conexión, timeout),
 * igual detectamos localmente frases de compra explícitas para no perder
 * nunca un lead caliente, y avisamos con un mensaje honesto.
 */
const PATRONES_CALIENTE_LOCAL = [
  /\bquiero (una )?cita\b/i,
  /\bquiero (comprar|adquirir|apartar|separar|reservar)\b/i,
  /\bc[oó]mo (separo|reservo|aparto|compro)\b/i,
  /\bagendar( una)? visita\b/i,
  /\bnecesito hablar con un asesor\b/i,
];

export function useChatLotes() {
  const [mensajes, setMensajes] = useState<ChatLotesMensaje[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [errorConexion, setErrorConexion] = useState(false);
  const idRef = useRef(0);
  const nuevoId = () => ++idRef.current;

  const enviarMensaje = useCallback(
    async (texto: string) => {
      const limpio = texto.trim();
      if (!limpio || enviando) return null;

      const mensajeUsuario: ChatLotesMensaje = { id: nuevoId(), rol: "usuario", texto: limpio, hora: horaAhora() };
      setMensajes((prev) => [...prev, mensajeUsuario]);
      setEnviando(true);
      setErrorConexion(false);

      const historial = mensajes.slice(-24).map((m) => ({ rol: m.rol, texto: m.texto }));
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), CHAT_TIMEOUT_MS);

      try {
        const resp = await fetch(`${AI_SERVICE_URL}/api/v1/chat-lotes`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mensaje: limpio, historial }),
          signal: controller.signal,
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data: RespuestaBackend = await resp.json();
        if (!data.respuesta?.trim()) throw new Error("Respuesta vacía del servicio de IA");

        const mensajeIa: ChatLotesMensaje = {
          id: nuevoId(),
          rol: "asistente",
          texto: data.respuesta,
          hora: horaAhora(),
          clasificacion: data.clasificacion,
          redirigirAsesor: data.redirigir_asesor,
          consultaOriginal: limpio,
        };
        setMensajes((prev) => [...prev, mensajeIa]);
        return mensajeIa;
      } catch {
        setErrorConexion(true);
        const caliente = PATRONES_CALIENTE_LOCAL.some((r) => r.test(limpio));
        const mensajeIa: ChatLotesMensaje = {
          id: nuevoId(),
          rol: "asistente",
          texto: caliente
            ? "No pude conectarme con el servicio de IA, pero detecté que quieres avanzar. Un asesor debe confirmar la atención; intenta nuevamente o utiliza el canal de contacto oficial de Araca."
            : "No pude conectarme con el servicio de IA en este momento. Intenta nuevamente en unos segundos.",
          hora: horaAhora(),
          clasificacion: caliente ? "caliente" : undefined,
          redirigirAsesor: caliente,
          consultaOriginal: limpio,
        };
        setMensajes((prev) => [...prev, mensajeIa]);
        return mensajeIa;
      } finally {
        window.clearTimeout(timeout);
        setEnviando(false);
      }
    },
    [mensajes, enviando]
  );

  const reiniciar = useCallback(() => {
    setMensajes([]);
    setErrorConexion(false);
  }, []);

  return { mensajes, enviando, errorConexion, enviarMensaje, reiniciar };
}
