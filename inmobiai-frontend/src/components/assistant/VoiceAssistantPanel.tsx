import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Send, Volume2, VolumeX, RotateCcw, X, Calculator, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import clsx from "clsx";
import { limpiarRespuesta } from "@/lib/texto";
import { empresa } from "@/lib/catalogo";
import { useSpeechRecognition } from "@/lib/hooks/useSpeechRecognition";
import { useSpeechSynthesis } from "@/lib/hooks/useSpeechSynthesis";
import { estadoInicial, responder, saludoInicial, type EstadoConversacion } from "@/lib/assistant/voiceEngine";
import { AI_SERVICE_URL } from "@/lib/assistant/aiService";
import { useAppState } from "@/lib/state/AppStateContext";
import { contextoConversacionParaContacto, enlaceWhatsAppAraca } from "@/lib/assistant/contact";
import AdvisorFollowUpForm from "@/components/assistant/AdvisorFollowUpForm";

const CHAT_TIMEOUT_MS = 30_000;

/**
 * Las consultas informativas comparten la fuente de datos del chat de lotes.
 * La captura de contactos y visitas conserva su flujo local.
 */
interface RespuestaServicioChat {
  respuesta: string;
  redirigirAsesor: boolean;
}

async function preguntarServicioChat(mensaje: string, historial: Mensaje[]): Promise<RespuestaServicioChat | null> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), CHAT_TIMEOUT_MS);
  try {
    const resp = await fetch(`${AI_SERVICE_URL}/api/v1/chat-lotes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mensaje,
        historial: historial.slice(-24).map((item) => ({
          rol: item.autor === "usuario" ? "usuario" : "asistente",
          texto: item.texto,
        })),
      }),
      signal: controller.signal,
    });
    if (!resp.ok) return null;
    const data: unknown = await resp.json();
    if (!data || typeof data !== "object" || !("respuesta" in data) || typeof data.respuesta !== "string") return null;
    return {
      respuesta: data.respuesta,
      redirigirAsesor: "redirigir_asesor" in data && data.redirigir_asesor === true,
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
  }
}

interface Mensaje {
  id: number;
  autor: "usuario" | "asistente";
  texto: string;
  hora: string;
  sugerirSimulador?: boolean;
  redirigirAsesor?: boolean;
  consultaOriginal?: string;
}

const horaAhora = () => new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });

function actualizarRitmoVoz(mensaje: string, cambiarRitmo: (ritmo: "lento" | "rapido") => void) {
  const normalizado = mensaje.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (/\bmas (?:despacio|lento)\b|\bno (?:le )?entiendo\b|\b(?:hablas|estas hablando) (?:muy )?rapido\b/.test(normalizado)) {
    cambiarRitmo("lento");
  } else if (/\bmas rapido\b|\bapurate\b/.test(normalizado)
    && !/\bno (?:hables|hable|vayas) (?:tan )?rapido\b/.test(normalizado)) {
    cambiarRitmo("rapido");
  }
}

const sugerencias = [
  "¿Qué proyectos hay?",
  "¿Qué formas de pago tienen?",
  "Busco un lote amplio",
  "Agendar una visita",
];

export default function VoiceAssistantPanel({ variant = "full" }: { variant?: "full" | "compact" }) {
  const appState = useAppState();
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [estado, setEstado] = useState<EstadoConversacion>(estadoInicial);
  const [texto, setTexto] = useState("");
  const [vozActiva, setVozActiva] = useState(true);
  const [iniciado, setIniciado] = useState(false);
  const [llamadaActiva, setLlamadaActiva] = useState(false);
  const [llamadaFinalizada, setLlamadaFinalizada] = useState(false);
  const [segundosLlamada, setSegundosLlamada] = useState(0);
  const [consultandoServicio, setConsultandoServicio] = useState(false);
  const [mostrarSeguimiento, setMostrarSeguimiento] = useState(false);
  const [datosSeguimiento, setDatosSeguimiento] = useState<{
    nombre?: string;
    telefono?: string;
    proyecto?: string;
  }>({});
  const consultaEnCursoRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const mensajeIdRef = useRef(0);
  const escucharDespuesDeHablarRef = useRef(false);

  const synth = useSpeechSynthesis({ lang: "es-PE" });
  const reco = useSpeechRecognition({
    lang: "es-PE",
    onResult: (finalText) => procesarMensaje(finalText),
  });
  const { listening: recoListening, start: startListening } = reco;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [mensajes]);

  useEffect(() => {
    if (!llamadaActiva) return;
    const timer = window.setInterval(() => setSegundosLlamada((actual) => actual + 1), 1000);
    return () => window.clearInterval(timer);
  }, [llamadaActiva]);

  useEffect(() => {
    if (!llamadaActiva || synth.speaking || !escucharDespuesDeHablarRef.current) return;
    escucharDespuesDeHablarRef.current = false;
    const timer = window.setTimeout(() => {
      if (llamadaActiva && !synth.speaking && !recoListening) startListening();
    }, 220);
    return () => window.clearTimeout(timer);
  }, [llamadaActiva, synth.speaking, recoListening, startListening]);

  function agregarMensaje(
    autor: "usuario" | "asistente",
    texto: string,
    sugerirSimulador?: boolean,
    redirigirAsesor?: boolean,
    consultaOriginal?: string
  ) {
    mensajeIdRef.current += 1;
    const id = mensajeIdRef.current;
    setMensajes((prev) => [...prev, { id, autor, texto: autor === "asistente" ? limpiarRespuesta(texto) : texto, hora: horaAhora(), sugerirSimulador, redirigirAsesor, consultaOriginal }]);
  }

  function iniciar() {
    setIniciado(true);
    setLlamadaFinalizada(false);
    setLlamadaActiva(true);
    setSegundosLlamada(0);
    const saludo = saludoInicial();
    agregarMensaje("asistente", saludo);
    if (vozActiva) {
      escucharDespuesDeHablarRef.current = true;
      synth.speak(saludo);
    } else {
      startListening();
    }
  }

  async function procesarMensaje(textoUsuario: string) {
    if (!textoUsuario.trim() || consultaEnCursoRef.current) return;
    actualizarRitmoVoz(textoUsuario, synth.setRitmo);
    if (!iniciado) setIniciado(true);
    agregarMensaje("usuario", textoUsuario);
    appState.registrarInteraccion();

    const resultado = responder(textoUsuario, estado);
    setEstado(resultado.estado);

    const etapasDeCaptura = ["pidiendo_proyecto", "pidiendo_nombre", "pidiendo_telefono", "pidiendo_dia"];
    const flujoDeCapturaActivo = etapasDeCaptura.includes(estado.etapa)
      || etapasDeCaptura.includes(resultado.estado.etapa);
    const consultaInformativa = !flujoDeCapturaActivo
      && (!resultado.accion || resultado.accion.tipo === "sugerir_simulador");
    if (consultaInformativa) {
      consultaEnCursoRef.current = true;
      setConsultandoServicio(true);
      const historialActual = [...mensajes, { id: -1, autor: "usuario" as const, texto: textoUsuario, hora: horaAhora() }];
      let mejorRespuesta: RespuestaServicioChat | null = null;
      try {
        mejorRespuesta = await preguntarServicioChat(textoUsuario, historialActual);
      } finally {
        consultaEnCursoRef.current = false;
        setConsultandoServicio(false);
      }
      // Si el servicio no responde, la respuesta local ya es completa; solo en la de "no entendí" se ofrece WhatsApp.
      const textoFinal = mejorRespuesta?.respuesta
        ?? (resultado.esFallback
          ? `${resultado.respuesta} También puedes escribirnos al WhatsApp ${empresa.whatsapp}.`
          : resultado.respuesta);
      agregarMensaje(
        "asistente",
        textoFinal,
        resultado.accion?.tipo === "sugerir_simulador",
        mejorRespuesta?.redirigirAsesor,
        textoUsuario
      );
      if (vozActiva) {
        escucharDespuesDeHablarRef.current = true;
        synth.speak(textoFinal);
      } else {
        startListening();
      }
      return;
    }

    agregarMensaje("asistente", resultado.respuesta, resultado.accion?.tipo === "sugerir_simulador");
    if (vozActiva) {
      escucharDespuesDeHablarRef.current = true;
      synth.speak(resultado.respuesta);
    } else {
      startListening();
    }

    if (resultado.accion?.tipo === "solicitar_contacto") {
      setDatosSeguimiento({
        nombre: resultado.accion.nombre,
        telefono: resultado.accion.telefono,
        proyecto: resultado.accion.proyecto,
      });
      setMostrarSeguimiento(true);
    }
  }

  function enviarTexto() {
    const valor = texto.trim();
    if (!valor) return;
    setTexto("");
    procesarMensaje(valor);
  }

  function alternarMicrofono() {
    if (!llamadaActiva) {
      iniciar();
      return;
    }
    if (reco.listening) {
      reco.stop();
    } else {
      synth.cancel();
      escucharDespuesDeHablarRef.current = false;
      reco.start();
    }
  }

  function reiniciar() {
    synth.cancel();
    reco.stop();
    synth.setRitmo("normal");
    escucharDespuesDeHablarRef.current = false;
    setMensajes([]);
    setEstado(estadoInicial);
    setMostrarSeguimiento(false);
    setDatosSeguimiento({});
    setIniciado(false);
    setLlamadaActiva(false);
    setLlamadaFinalizada(false);
    setSegundosLlamada(0);
  }

  function finalizarLlamada() {
    synth.cancel();
    reco.stop();
    escucharDespuesDeHablarRef.current = false;
    setLlamadaActiva(false);
    setLlamadaFinalizada(true);
  }

  const duracionLlamada = `${String(Math.floor(segundosLlamada / 60)).padStart(2, "0")}:${String(segundosLlamada % 60).padStart(2, "0")}`;

  const estadoVisual = reco.listening ? "Escuchando" : synth.speaking ? "Hablando" : iniciado ? "En conversación" : "En espera";
  const derivacionReciente = [...mensajes].reverse().find((mensaje) => mensaje.redirigirAsesor);
  const contextoContacto = contextoConversacionParaContacto(mensajes.map((mensaje) => ({
    role: mensaje.autor === "usuario" ? "usuario" as const : "asistente" as const,
    content: mensaje.texto,
  })));

  return (
    <div className={clsx("flex min-h-0 flex-col bg-white text-ink-900", variant === "full" ? "h-[560px]" : "h-[min(455px,calc(100vh-12rem))]")}>
      {variant === "full" ? (
        <div className="flex items-center justify-between gap-3 border-b border-ink-100 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
              <Mic className="h-4 w-4" strokeWidth={1.8} />
            </div>
            <div className="min-w-0 leading-tight">
              <p className="text-[14px] font-medium text-ink-900">Consulta de proyectos</p>
              <p className="text-[12px] text-ink-500">{llamadaActiva ? `${estadoVisual} · ${duracionLlamada}` : "El micrófono se usa solo durante esta conversación"}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              onClick={() => setVozActiva((v) => !v)}
              title={vozActiva ? "Silenciar voz" : "Activar voz"}
              className="rounded-lg p-2 text-ink-400 hover:bg-ink-50 hover:text-ink-700"
            >
              {vozActiva ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              onClick={reiniciar}
              title="Reiniciar conversación"
              className="rounded-lg p-2 text-ink-400 hover:bg-ink-50 hover:text-ink-700"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            {llamadaActiva && (
              <button onClick={finalizarLlamada} title="Finalizar conversación" className="rounded-lg p-2 text-ink-500 transition-colors hover:bg-ink-50 hover:text-signal-red">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between border-b border-ink-100 px-5 py-3 text-[12px]">
          <span className="inline-flex items-center gap-2 text-ink-600">
            <span
              className={clsx(
                "h-1.5 w-1.5 rounded-full",
                reco.listening || synth.speaking ? "bg-brand-600" : "bg-ink-200"
              )}
            />
            {llamadaActiva ? `${estadoVisual} · ${duracionLlamada}` : "Listo para empezar"}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setVozActiva((v) => !v)}
              title={vozActiva ? "Silenciar voz" : "Activar voz"}
              className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-50 hover:text-brand-800"
            >
              {vozActiva ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            </button>
            <button
              onClick={reiniciar}
              title="Reiniciar conversación"
              className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-50 hover:text-brand-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            {llamadaActiva && (
              <button onClick={finalizarLlamada} title="Finalizar conversación" className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-50 hover:text-signal-red">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {variant === "compact" && (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-between bg-white px-6 py-3 text-center">
          <div className="flex flex-col items-center">
            {!llamadaActiva && (
              <p className="font-display text-[17px] font-medium tracking-tight text-ink-900">¿Qué te gustaría saber?</p>
            )}
            {!reco.supported && (
              <div className="mt-4 max-w-[260px] rounded-xl border border-ink-200 bg-white px-3 py-2 text-[12px] leading-5 text-ink-600">
                <p>No puedo usar el micrófono en este navegador. Prueba con Chrome o Edge o continúa por texto.</p>
                <Link to="/asesor-virtual" className="mt-1 inline-block font-semibold underline">
                  Consultar por texto
                </Link>
              </div>
            )}
            {reco.error && (
              <p role="status" className="mt-3 max-w-[260px] rounded-xl border border-ink-200 bg-white px-3 py-2 text-[12px] leading-5 text-ink-600">
                {reco.error}
              </p>
            )}
          </div>
          <div className="flex items-center gap-4">
            {!llamadaActiva ? (
              <button
                onClick={iniciar}
                className="flex h-11 items-center justify-center gap-2 rounded-full bg-brand-800 px-5 text-[13px] font-medium text-white transition-colors hover:bg-brand-900"
                title="Empezar por voz"
              >
                <Mic className="h-4 w-4" />
                Empezar por voz
              </button>
            ) : (
              <>
                <button
                  onClick={alternarMicrofono}
                  disabled={!reco.supported}
                  className={clsx(
                    "flex h-11 w-11 items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                    reco.listening ? "bg-brand-800 text-white" : "bg-ink-100 text-ink-700"
                  )}
                  aria-label={reco.listening ? "Pausar micrófono" : "Activar micrófono"}
                  title={reco.listening ? "Pausar micrófono" : "Activar micrófono"}
                >
                  {reco.listening ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
                </button>
                <button
                  onClick={finalizarLlamada}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-ink-200 text-ink-600 transition-colors hover:bg-ink-50 hover:text-signal-red"
                  aria-label="Finalizar conversación"
                  title="Finalizar conversación"
                >
                  <X className="h-5 w-5" />
                </button>
              </>
            )}
          </div>
          {derivacionReciente && (
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setMostrarSeguimiento(true)}
                className="inline-flex items-center gap-2 rounded-full bg-brand-800 px-4 py-2 text-[12px] font-medium text-white transition-colors hover:bg-brand-900"
              >
                Pedir que me contacten
              </button>
              <a
                href={enlaceWhatsAppAraca(`Hola, quiero continuar con esta consulta. Este es el contexto:\n${contextoContacto}`)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-signal-green/30 px-4 py-2 text-[12px] font-medium text-signal-green transition-colors hover:bg-signal-green-bg"
              >
                <MessageCircle className="h-4 w-4" /> Seguir por WhatsApp
              </a>
            </div>
          )}
          {llamadaActiva && (
            <p className="text-[12px] text-ink-400">
              {reco.listening ? "Micrófono activo" : "Pulsa el micrófono para hablar"}
            </p>
          )}
        </div>
      )}

      <div ref={scrollRef} className={clsx("min-h-0 flex-1 space-y-3 overflow-y-auto bg-white px-5 py-5", variant === "compact" && "hidden")}>
        {!iniciado && (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <p className="font-display text-[18px] font-medium tracking-tight text-ink-900">¿Qué te gustaría saber?</p>
            <p className="max-w-[300px] text-center text-[13px] leading-6 text-ink-600">
              Consulta proyectos, precios, ubicación, formas de pago o visitas.
            </p>
            <button
              onClick={iniciar}
              className="inline-flex items-center gap-2 rounded-full bg-brand-800 px-5 py-2.5 text-[13px] font-medium text-white transition-colors hover:bg-brand-900"
            >
              <Mic className="h-4 w-4" /> Empezar por voz
            </button>
          </div>
        )}

        {mensajes.map((m) => (
          <div key={m.id} className={clsx("flex gap-2.5", m.autor === "usuario" && "justify-end")}>
            <div className={clsx("max-w-[88%]", m.autor === "usuario" && "text-right")}>
              <div
                className={clsx(
                  "whitespace-pre-line break-words rounded-2xl px-3.5 py-2.5 text-left text-[14px] leading-relaxed",
                  m.autor === "asistente" ? "border border-ink-100 bg-ink-50 text-ink-800" : "bg-brand-800 text-white"
                )}
              >
                {m.texto}
              </div>
              {m.sugerirSimulador && (
                <Link
                  to="/simulador-cuotas"
                  className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg border border-gold-300 bg-gold-50 px-2.5 py-1.5 text-[12px] font-medium text-gold-800 hover:bg-gold-100"
                >
                  <Calculator className="h-3.5 w-3.5" /> Abrir simulador de cuotas
                </Link>
              )}
              {m.autor === "asistente" && m.redirigirAsesor && (
                <div className="mt-1.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setMostrarSeguimiento(true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-brand-800 px-3 py-1.5 text-[12px] font-medium text-white hover:bg-brand-900"
                  >
                    Pedir que me contacten
                  </button>
                  <a
                    href={enlaceWhatsAppAraca(`Hola, quiero continuar con esta consulta. Este es el contexto:\n${contextoContacto}`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-signal-green/30 px-3 py-1.5 text-[12px] font-medium text-signal-green hover:bg-signal-green-bg"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Seguir por WhatsApp
                  </a>
                </div>
              )}
              <p className={clsx("mt-1 text-[11.5px] text-ink-500", m.autor === "usuario" && "text-right")}>{m.hora}</p>
            </div>
          </div>
        ))}

        {llamadaFinalizada && (
          <div className="mx-auto flex max-w-[260px] flex-col items-center gap-2 px-4 py-3 text-center">
            <p className="text-[12px] text-ink-500">Conversación finalizada</p>
            <button
              onClick={iniciar}
              className="inline-flex items-center gap-1.5 rounded-full border border-ink-200 px-3 py-2 text-[12px] font-medium text-ink-700 hover:bg-ink-50"
            >
              <Mic className="h-3.5 w-3.5" /> Empezar otra consulta
            </button>
          </div>
        )}

        {reco.listening && reco.interimText && (
          <div className="flex justify-end gap-2.5">
            <div className="max-w-[78%] rounded-xl bg-brand-700 px-3.5 py-2.5 text-[13.5px] italic font-medium text-white">
              {reco.interimText}…
            </div>
          </div>
        )}
      </div>

      {iniciado && variant === "full" && (
        <div className="flex flex-wrap gap-2 border-t border-ink-100 bg-white px-5 py-3">
          {sugerencias.map((s) => (
            <button
              key={s}
              onClick={() => procesarMensaje(s)}
              disabled={consultandoServicio}
              className="rounded-full border border-ink-200 bg-white px-3 py-1.5 text-[12px] text-ink-600 transition-colors hover:border-brand-300 hover:text-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <div className={clsx("flex items-center gap-2 border-t border-ink-100 bg-white px-5 py-4", variant === "compact" && "hidden")}>
        <button
          onClick={alternarMicrofono}
          disabled={!reco.supported || !llamadaActiva}
          title={!llamadaActiva ? "Empezar por voz" : reco.supported ? "Hablar" : "Micrófono no disponible"}
          className={clsx(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40",
            reco.listening ? "bg-brand-900 text-white" : "bg-brand-50 text-brand-800 hover:bg-brand-100"
          )}
        >
          {reco.listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && enviarTexto()}
          placeholder={reco.supported ? "Pregunta sobre proyectos o precios…" : "Escribe tu pregunta…"}
          aria-label="Escribe tu pregunta"
          disabled={consultandoServicio}
          className="flex-1 rounded-full border border-ink-200 bg-white px-4 py-2.5 text-[14px] text-ink-800 placeholder:text-ink-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-50"
        />
        <button
          onClick={enviarTexto}
          disabled={!texto.trim() || consultandoServicio}
          aria-label="Enviar mensaje"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-800 text-white transition-colors hover:bg-brand-900 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
      {consultandoServicio && variant === "full" && (
        <p role="status" className="px-5 pb-2 text-[12px] text-ink-500">
          Revisando la información…
        </p>
      )}
      {!reco.supported && (
        <p className="px-5 pb-3 text-[12px] leading-5 text-ink-500">
          No puedes usar voz en este navegador. Escribe tu pregunta y activa el audio si quieres escuchar la respuesta.
        </p>
      )}
      {reco.error && variant === "full" && (
        <p role="status" className="px-5 pb-3 text-[12px] leading-5 text-ink-500">
          {reco.error}
        </p>
      )}
      {mostrarSeguimiento && (
        <AdvisorFollowUpForm
          mensajes={mensajes.map((mensaje) => ({
            role: mensaje.autor === "usuario" ? "usuario" as const : "asistente" as const,
            content: mensaje.texto,
          }))}
          proyecto={datosSeguimiento.proyecto}
          nombreInicial={datosSeguimiento.nombre}
          telefonoInicial={datosSeguimiento.telefono}
          onClose={() => setMostrarSeguimiento(false)}
        />
      )}
    </div>
  );
}
