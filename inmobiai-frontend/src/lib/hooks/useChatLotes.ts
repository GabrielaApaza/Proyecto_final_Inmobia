import { useCallback, useRef, useState } from "react";
import { AI_SERVICE_URL } from "@/lib/assistant/aiService";
import { limpiarRespuesta } from "@/lib/texto";

/**
 * Usa el backend del proyecto en lugar de llamar a proveedores externos desde
 * el navegador; así las credenciales del servidor no se exponen al cliente.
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
 * Si el backend no responde, se detectan localmente las solicitudes explícitas
 * de compra para ofrecer una vía de contacto y no perder el seguimiento.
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
  const idRef = useRef(0);
  const nuevoId = () => ++idRef.current;

  const enviarMensaje = useCallback(
    async (texto: string) => {
      const limpio = texto.trim();
      if (!limpio || enviando) return null;

      const mensajeUsuario: ChatLotesMensaje = { id: nuevoId(), rol: "usuario", texto: limpio, hora: horaAhora() };
      setMensajes((prev) => [...prev, mensajeUsuario]);
      setEnviando(true);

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
        if (!data.respuesta?.trim()) throw new Error("Respuesta vacía del servicio");

        const mensajeIa: ChatLotesMensaje = {
          id: nuevoId(),
          rol: "asistente",
          texto: limpiarRespuesta(data.respuesta),
          hora: horaAhora(),
          clasificacion: data.clasificacion,
          redirigirAsesor: data.redirigir_asesor,
          consultaOriginal: limpio,
        };
        setMensajes((prev) => [...prev, mensajeIa]);
        return mensajeIa;
      } catch {
        const caliente = PATRONES_CALIENTE_LOCAL.some((r) => r.test(limpio));
        const mensajeIa: ChatLotesMensaje = {
          id: nuevoId(),
          rol: "asistente",
          texto: caliente
            ? "No pude consultar la información ahora. Si quieres avanzar, contacta a un asesor por el canal oficial de Araca."
            : "No pude consultar la información ahora. Inténtalo de nuevo en unos segundos.",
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
  }, []);

  return { mensajes, enviando, enviarMensaje, reiniciar };
}
