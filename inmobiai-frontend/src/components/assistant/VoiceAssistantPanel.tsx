import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Send, Volume2, VolumeX, RotateCcw, PhoneCall, PhoneOff, User, Calculator, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import clsx from "clsx";
import { useSpeechRecognition } from "@/lib/hooks/useSpeechRecognition";
import { useSpeechSynthesis } from "@/lib/hooks/useSpeechSynthesis";
import { estadoInicial, responder, saludoInicial, type EstadoConversacion } from "@/lib/assistant/voiceEngine";
import { AI_SERVICE_URL } from "@/lib/assistant/aiService";
import { useAppState } from "@/lib/state/AppStateContext";
import { enlaceWhatsAppAraca } from "@/lib/assistant/contact";

const CHAT_TIMEOUT_MS = 30_000;

/**
 * Las consultas informativas usan la misma base aprobada que el chat de lotes.
 * Las acciones de captura y agenda siguen controladas por el flujo local.
 */
interface RespuestaBackendIA {
  respuesta: string;
  redirigirAsesor: boolean;
}

async function preguntarBackendIA(mensaje: string, historial: Mensaje[]): Promise<RespuestaBackendIA | null> {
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
  autor: "usuario" | "ia";
  texto: string;
  hora: string;
  sugerirSimulador?: boolean;
  redirigirAsesor?: boolean;
  consultaOriginal?: string;
}

const horaAhora = () => new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });

const sugerencias = [
  "Compara los proyectos",
  "¿Qué opciones de pago hay?",
  "Busco un lugar para descansar en el campo",
  "¿Qué lote me conviene según mi presupuesto?",
  "Quiero agendar una visita",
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
  const [consultandoIA, setConsultandoIA] = useState(false);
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
    autor: "usuario" | "ia",
    texto: string,
    sugerirSimulador?: boolean,
    redirigirAsesor?: boolean,
    consultaOriginal?: string
  ) {
    mensajeIdRef.current += 1;
    const id = mensajeIdRef.current;
    setMensajes((prev) => [...prev, { id, autor, texto, hora: horaAhora(), sugerirSimulador, redirigirAsesor, consultaOriginal }]);
  }

  function iniciar() {
    setIniciado(true);
    setLlamadaFinalizada(false);
    setLlamadaActiva(true);
    setSegundosLlamada(0);
    const saludo = saludoInicial();
    agregarMensaje("ia", saludo);
    if (vozActiva) {
      escucharDespuesDeHablarRef.current = true;
      synth.speak(saludo);
    } else {
      startListening();
    }
  }

  async function procesarMensaje(textoUsuario: string) {
    if (!textoUsuario.trim() || consultaEnCursoRef.current) return;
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
      setConsultandoIA(true);
      const historialActual = [...mensajes, { id: -1, autor: "usuario" as const, texto: textoUsuario, hora: horaAhora() }];
      let mejorRespuesta: RespuestaBackendIA | null = null;
      try {
        mejorRespuesta = await preguntarBackendIA(textoUsuario, historialActual);
      } finally {
        consultaEnCursoRef.current = false;
        setConsultandoIA(false);
      }
      const textoFinal = mejorRespuesta?.respuesta
        ?? `${resultado.respuesta}\n\nNo pude consultar ahora la base compartida de Araca; esta orientación local puede ser limitada.`;
      agregarMensaje(
        "ia",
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

    agregarMensaje("ia", resultado.respuesta, resultado.accion?.tipo === "sugerir_simulador");
    if (vozActiva) {
      escucharDespuesDeHablarRef.current = true;
      synth.speak(resultado.respuesta);
    } else {
      startListening();
    }

    if (resultado.accion?.tipo === "crear_prospecto") {
      appState.crearProspecto({
        nombre: resultado.accion.nombre,
        telefono: resultado.accion.telefono,
        proyecto: resultado.accion.proyecto,
      });
    }
    if (resultado.accion?.tipo === "agendar_visita") {
      appState.agendarVisita({
        nombre: resultado.accion.nombre,
        telefono: resultado.accion.telefono,
        proyecto: resultado.accion.proyecto,
        dia: resultado.accion.dia,
      });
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
    escucharDespuesDeHablarRef.current = false;
    setMensajes([]);
    setEstado(estadoInicial);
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

  return (
    <div className={clsx("flex min-h-0 flex-col bg-[#fffdf8] text-ink-900", variant === "full" ? "h-[560px]" : "h-[min(455px,calc(100vh-10rem))]")}>
      {/* Estado + controles — en variante "compact" el encabezado grande ya lo pinta FloatingAssistant,
          aquí solo queda una barra fina de estado + controles de voz para no duplicar la cabecera. */}
      {variant === "full" ? (
        <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-full bg-brand-800">
              {reco.listening && <span className="absolute inset-0 rounded-full bg-brand-500/50 animate-pulse-ring" />}
              <PhoneCall className="h-4 w-4 text-gold-300" strokeWidth={2} />
            </div>
            <div className="leading-tight">
              <p className="text-[13.5px] font-medium text-ink-900">Asistente virtual inmobiliario</p>
              <p className="text-[11.5px] font-medium text-ink-600">{llamadaActiva ? `${estadoVisual} · ${duracionLlamada}` : "Conversación de voz lista"}</p>
              <p className="text-[10px] text-ink-500">Usa el micrófono y audio de este navegador; no realiza llamadas telefónicas.</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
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
              <button onClick={finalizarLlamada} title="Finalizar conversación" className="rounded-lg bg-signal-red px-3 py-2 text-[11px] font-bold text-white shadow-sm hover:bg-red-800">
                <PhoneOff className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between border-b border-ink-200 bg-[#fffdf8] px-5 py-3 text-[11.5px]">
          <span className="inline-flex items-center gap-2 font-semibold text-ink-700">
            <span
              className={clsx(
                "h-1.5 w-1.5 rounded-full",
                reco.listening || synth.speaking ? "bg-signal-green animate-pulse" : "bg-ink-200"
              )}
            />
            {llamadaActiva ? `${estadoVisual} · ${duracionLlamada}` : "Conversación de voz lista"}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setVozActiva((v) => !v)}
              title={vozActiva ? "Silenciar voz" : "Activar voz"}
              className="rounded-lg border border-ink-200 bg-white p-1.5 text-ink-600 shadow-sm hover:border-brand-400 hover:bg-brand-50 hover:text-brand-800"
            >
              {vozActiva ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            </button>
            <button
              onClick={reiniciar}
              title="Reiniciar conversación"
              className="rounded-lg border border-ink-200 bg-white p-1.5 text-ink-600 shadow-sm hover:border-brand-400 hover:bg-brand-50 hover:text-brand-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            {llamadaActiva && (
              <button onClick={finalizarLlamada} title="Finalizar conversación" className="rounded-lg bg-signal-red p-1.5 text-white shadow-sm hover:bg-red-800">
                <PhoneOff className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {variant === "compact" && (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-between bg-gradient-to-b from-[#fffdf8] via-[#f8f0e2] to-[#efe0c8] px-6 py-7 text-center">
          <div className="flex flex-col items-center">
            <div className="relative mb-5 flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-brand-700 via-brand-800 to-ink-950 text-gold-200 shadow-[0_16px_35px_-12px_rgba(54,39,20,0.55)]">
              {(reco.listening || synth.speaking) && (
                <>
                  <span className="absolute inset-[-10px] rounded-full border border-gold-400/40 animate-pulse" />
                  <span className="absolute inset-[-20px] rounded-full border border-brand-700/15 animate-pulse" />
                </>
              )}
              <PhoneCall className="h-10 w-10" strokeWidth={1.6} />
            </div>
            <p className="font-display text-[20px] font-bold text-ink-950">Araca Inmobiliaria</p>
            <p className="mt-1 text-[12px] font-medium text-ink-600">
              {llamadaActiva ? `${estadoVisual} · ${duracionLlamada}` : "Asesora virtual de lotes"}
            </p>
            {reco.listening && (
              <div className="mt-5 flex items-end justify-center gap-1" aria-label="El asistente está escuchando">
                {[12, 22, 16, 28, 18, 24, 13].map((altura, indice) => (
                  <span
                    key={indice}
                    className="w-1.5 rounded-full bg-brand-700 animate-pulse"
                    style={{ height: `${altura}px`, animationDelay: `${indice * 90}ms` }}
                  />
                ))}
              </div>
            )}
            {!llamadaActiva && (
              <p className="mt-5 max-w-[250px] text-[13px] leading-6 text-ink-700">
                Conversa con naturalidad. Te escucho y te ayudo a comparar los proyectos disponibles.
              </p>
            )}
            {!reco.supported && (
              <div className="mt-4 max-w-[260px] rounded-xl border border-signal-red/20 bg-white/70 px-3 py-2 text-[11px] leading-5 text-signal-red">
                <p>Este navegador no permite reconocimiento de voz. Prueba con Chrome o Edge y habilita el micrófono.</p>
                <Link to="/asesor-virtual" className="mt-1 inline-block font-semibold underline">
                  Usar el chat por texto
                </Link>
              </div>
            )}
            {reco.error && (
              <p role="status" className="mt-3 max-w-[260px] rounded-xl border border-signal-amber/30 bg-white/80 px-3 py-2 text-[11px] leading-5 text-ink-700">
                {reco.error}
              </p>
            )}
          </div>
          <div className="flex items-center gap-4">
            {!llamadaActiva ? (
              <button
                onClick={iniciar}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-signal-green text-white shadow-xl shadow-signal-green/25 transition hover:scale-105"
                title="Iniciar conversación de voz"
              >
                <PhoneCall className="h-6 w-6" />
              </button>
            ) : (
              <>
                <button
                  onClick={alternarMicrofono}
                  disabled={!reco.supported}
                  className={clsx(
                    "flex h-14 w-14 items-center justify-center rounded-full text-white shadow-lg transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40",
                    reco.listening ? "bg-brand-700" : "bg-ink-500"
                  )}
                  aria-label={reco.listening ? "Pausar micrófono" : "Reintentar micrófono"}
                  title={reco.listening ? "Pausar micrófono" : "Reintentar micrófono"}
                >
                  {reco.listening ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
                </button>
                <button
                  onClick={finalizarLlamada}
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-signal-red text-white shadow-xl shadow-signal-red/25 transition hover:scale-105"
                  aria-label="Finalizar conversación"
                  title="Finalizar conversación"
                >
                  <PhoneOff className="h-5 w-5" />
                </button>
              </>
            )}
          </div>
          {derivacionReciente && (
            <a
              href={enlaceWhatsAppAraca(`Hola, conversé con el asistente de Araca. ${derivacionReciente.consultaOriginal ?? "Quisiera recibir información sobre los proyectos."}`)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-signal-green px-4 py-2.5 text-[12px] font-semibold text-white shadow-sm transition hover:bg-green-700"
            >
              <MessageCircle className="h-4 w-4" /> Continuar con un asesor por WhatsApp
            </a>
          )}
          <p className="text-[11px] font-medium text-ink-500">
            {llamadaActiva ? "Habla con naturalidad" : "Voz en este navegador"}
          </p>
        </div>
      )}

      {/* Transcripción */}
      <div ref={scrollRef} className={clsx("min-h-0 flex-1 space-y-3 overflow-y-auto bg-[#fffdf8] px-5 py-5", variant === "compact" && "hidden")}>
        {!iniciado && (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-800 text-gold-300 shadow-xl shadow-brand-900/20">
              <PhoneCall className="h-7 w-7" />
            </div>
            <p className="font-display text-[16px] font-bold text-ink-900">Asistente virtual de Araca</p>
            <p className="max-w-[260px] text-center text-[13px] leading-6 text-ink-700">
              Escribe o inicia una conversación de voz para consultar proyectos, precios referenciales, visitas y formas de pago.
            </p>
            <button
              onClick={iniciar}
              className="rounded-xl bg-brand-800 px-5 py-2.5 text-[13px] font-semibold text-white shadow-md shadow-brand-900/15 transition hover:-translate-y-0.5 hover:bg-brand-900"
            >
              <PhoneCall className="h-4 w-4" /> Iniciar conversación de voz
            </button>
          </div>
        )}

        {mensajes.map((m) => (
          <div key={m.id} className={clsx("flex gap-2.5", m.autor === "usuario" && "justify-end")}>
            {m.autor === "ia" && (
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-800 text-gold-300">
                <PhoneCall className="h-3.5 w-3.5" />
              </div>
            )}
            <div className="max-w-[78%]">
              <div
                className={clsx(
                  "rounded-xl px-3.5 py-2.5 text-[13.5px] leading-relaxed",
                  m.autor === "ia" ? "border border-ink-200 bg-white text-ink-800 shadow-sm" : "bg-brand-800 text-white"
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
              {m.autor === "ia" && m.redirigirAsesor && (
                <a
                  href={enlaceWhatsAppAraca(`Hola, conversé con el asistente de Araca. ${m.consultaOriginal ?? "Quisiera recibir información sobre los proyectos."}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-signal-green px-2.5 py-1.5 text-[12px] font-semibold text-white hover:bg-green-700"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> Contactar asesor por WhatsApp
                </a>
              )}
              <p className={clsx("mt-1 text-[10.5px] text-ink-300", m.autor === "usuario" && "text-right")}>{m.hora}</p>
            </div>
            {m.autor === "usuario" && (
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink-100 text-ink-500">
                <User className="h-3.5 w-3.5" />
              </div>
            )}
          </div>
        ))}

        {llamadaFinalizada && (
          <div className="mx-auto flex max-w-[260px] flex-col items-center gap-2 rounded-2xl border border-signal-red/20 bg-signal-red-bg px-4 py-3 text-center">
            <p className="text-[12px] font-semibold text-signal-red">La conversación ha finalizado</p>
            <button
              onClick={iniciar}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-800 px-3 py-2 text-[12px] font-semibold text-white shadow-sm hover:bg-brand-900"
            >
              <PhoneCall className="h-3.5 w-3.5" /> Iniciar otra conversación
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

      {/* Sugerencias rápidas */}
      {iniciado && variant === "full" && (
        <div className="flex flex-wrap gap-1.5 border-t border-ink-200 bg-[#fffdf8] px-5 py-3">
          {sugerencias.map((s) => (
            <button
              key={s}
              onClick={() => procesarMensaje(s)}
              disabled={consultandoIA}
              className="rounded-full border border-ink-300 bg-white px-2.5 py-1 text-[11.5px] font-medium text-ink-700 shadow-sm hover:border-brand-400 hover:bg-brand-50 hover:text-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Entrada */}
      <div className={clsx("flex items-center gap-2 border-t border-ink-200 bg-[#fffdf8] px-5 py-4", variant === "compact" && "hidden")}>
        <button
          onClick={alternarMicrofono}
          disabled={!reco.supported || !llamadaActiva}
          title={!llamadaActiva ? "Inicia la conversación primero" : reco.supported ? "Hablar" : "Reconocimiento de voz no disponible en este navegador"}
          className={clsx(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40",
            reco.listening ? "bg-signal-red text-white shadow-md" : "bg-brand-800 text-white shadow-md shadow-brand-900/15 hover:bg-brand-900"
          )}
        >
          {reco.listening ? <MicOff className="h-4 w-4" /> : <PhoneCall className="h-4 w-4" />}
        </button>
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && enviarTexto()}
          placeholder={reco.supported ? "Pregunta sobre proyectos, precios o pagos…" : "Escribe tu consulta…"}
          aria-label="Escribe tu consulta inmobiliaria"
          disabled={consultandoIA}
          className="flex-1 rounded-xl border border-ink-300 bg-white px-3 py-2.5 text-[13px] font-medium text-ink-800 placeholder:text-ink-500 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
        />
        <button
          onClick={enviarTexto}
          disabled={!texto.trim() || consultandoIA}
          aria-label="Enviar consulta"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-600 text-white shadow-md shadow-gold-900/15 hover:bg-gold-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
      {consultandoIA && variant === "full" && (
        <p role="status" className="px-5 pb-2 text-[11px] font-medium text-ink-500">
          Consultando la información aprobada de Araca…
        </p>
      )}
      {!reco.supported && (
        <p className="px-4 pb-3 text-[11px] font-medium leading-5 text-ink-600">
          Tu navegador no soporta reconocimiento de voz; puedes escribir tu consulta y aun así escucharás la respuesta si tienes la voz activada.
        </p>
      )}
      {reco.error && variant === "full" && (
        <p role="status" className="px-5 pb-3 text-[11px] font-medium leading-5 text-signal-amber">
          {reco.error}
        </p>
      )}
    </div>
  );
}
