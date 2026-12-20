import { useEffect, useRef, useState } from "react";
import {
  MessageSquareText,
  Send,
  X,
  Loader2,
  RotateCcw,
  MessageCircle,
  UserRound,
} from "lucide-react";
import clsx from "clsx";
import { useChatLotes, type ChatLotesMensaje } from "@/lib/hooks/useChatLotes";
import { contextoConversacionParaContacto, enlaceWhatsAppAraca } from "@/lib/assistant/contact";
import AdvisorFollowUpForm from "@/components/assistant/AdvisorFollowUpForm";

const SUGERENCIAS = [
  "Proyectos",
  "Pagos",
  "Visitas",
];

function Burbuja({
  mensaje,
  historial,
  onSolicitarAsesor,
}: {
  mensaje: ChatLotesMensaje;
  historial: ChatLotesMensaje[];
  onSolicitarAsesor: () => void;
}) {
  const esUsuario = mensaje.rol === "usuario";
  const contexto = contextoConversacionParaContacto(historial.map((item) => ({
    role: item.rol,
    content: item.texto,
  })));
  return (
    <div className={clsx("flex w-full gap-2.5", esUsuario ? "justify-end" : "justify-start")}>
      <div className={clsx("flex max-w-[88%] flex-col gap-1.5", esUsuario ? "items-end" : "items-start")}>
        <div className={clsx(
          "whitespace-pre-line break-words rounded-2xl px-4 py-3 text-[14px] leading-6",
          esUsuario ? "rounded-br-md bg-brand-800 text-white" : "rounded-bl-md border border-ink-100 bg-white text-ink-800"
        )}>
          {mensaje.texto}
        </div>
        <p className={clsx("px-0.5 text-[11.5px] text-ink-500", esUsuario && "text-right")}>{mensaje.hora}</p>
        {!esUsuario && mensaje.clasificacion === "caliente" && mensaje.redirigirAsesor && (
          <div className="mt-1 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onSolicitarAsesor}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-800 px-3 py-2 text-[12px] font-semibold text-white shadow-sm transition hover:bg-brand-900"
            >
              <UserRound className="h-3.5 w-3.5" /> Pedir que me contacten
            </button>
            <a
              href={enlaceWhatsAppAraca(`Hola, quiero continuar con esta consulta. Este es el contexto:\n${contexto}`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-signal-green/40 px-3 py-2 text-[12px] font-semibold text-signal-green transition hover:bg-signal-green-bg"
            >
              <MessageCircle className="h-3.5 w-3.5" /> Seguir por WhatsApp
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

export default function LotesChatSidebar({
  abierto,
  onCerrar,
  lado = "derecha",
}: {
  abierto: boolean;
  onCerrar: () => void;
  /** "izquierda" se ancla junto a la barra lateral del CRM (248px); "derecha" al borde de la pantalla. */
  lado?: "izquierda" | "derecha";
}) {
  const { mensajes, enviando, enviarMensaje, reiniciar } = useChatLotes();
  const [texto, setTexto] = useState("");
  const [mostrarSeguimiento, setMostrarSeguimiento] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    if (mensajes.length === 0 && !enviando) {
      container.scrollTo({ top: 0 });
      return;
    }
    container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
  }, [mensajes, enviando]);

  async function manejarEnvio(valor?: string) {
    const contenido = (valor ?? texto).trim();
    if (!contenido) return;
    setTexto("");
    await enviarMensaje(contenido);
  }

  function iniciarNuevaConversacion() {
    reiniciar();
    setMostrarSeguimiento(false);
  }

  if (!abierto) return null;

  return (
    <div
      role="dialog"
      aria-label="Chat de proyectos y lotes"
      className={clsx(
        "fixed inset-y-0 z-30 flex w-[min(390px,100vw)] flex-col bg-white shadow-elevated animate-in fade-in duration-200",
        lado === "izquierda"
          ? "left-0 border-r border-ink-200 slide-in-from-left-2 lg:left-[248px]"
          : "right-0 border-l border-ink-200 slide-in-from-bottom-3"
      )}
    >
      <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <MessageSquareText className="h-4 w-4" strokeWidth={1.8} />
          </div>
          <div className="min-w-0 leading-tight">
            <p className="text-[14px] font-semibold text-ink-900">Proyectos y lotes</p>
            <p className="mt-0.5 text-[12px] text-ink-500">Precios, ubicaciones y formas de pago</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={iniciarNuevaConversacion} title="Nueva conversación" aria-label="Iniciar nueva conversación" className="rounded-lg p-2 text-ink-400 hover:bg-ink-50 hover:text-ink-700">
            <RotateCcw className="h-4 w-4" />
          </button>
          <button onClick={onCerrar} title="Cerrar" aria-label="Cerrar chat" className="rounded-lg p-2 text-ink-400 hover:bg-ink-50 hover:text-ink-700">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-5 overflow-y-auto bg-ink-50 px-5 py-6">
        {mensajes.length === 0 && (
          <div className="mx-auto flex h-full max-w-[310px] flex-col justify-center gap-2 px-2">
            <p className="font-display text-xl font-medium tracking-tight text-ink-900">¿Qué estás buscando?</p>
            <p className="text-[14px] leading-6 text-ink-600">
              Cuéntame qué zona, tamaño o presupuesto tienes en mente.
            </p>
          </div>
        )}

        {mensajes.map((m) => (
          <Burbuja
            key={m.id}
            mensaje={m}
            historial={mensajes}
            onSolicitarAsesor={() => setMostrarSeguimiento(true)}
          />
        ))}

        {enviando && (
          <div className="flex items-center gap-2 text-[12px] font-medium text-ink-600">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Un momento…
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2 border-t border-ink-100 px-5 py-3">
        {SUGERENCIAS.map((s) => (
          <button
            key={s}
            onClick={() => manejarEnvio(s)}
            disabled={enviando}
            className="rounded-full border border-ink-200 bg-white px-3 py-1.5 text-[12px] text-ink-600 transition-colors hover:border-brand-300 hover:text-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {s}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 border-t border-ink-100 px-5 py-4">
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && manejarEnvio()}
          placeholder="Escribe tu pregunta…"
          aria-label="Escribe tu pregunta"
          disabled={enviando}
          className="min-w-0 flex-1 rounded-full border border-ink-200 bg-white px-4 py-3 text-[14px] text-ink-800 placeholder:text-ink-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-50"
        />
        <button
          onClick={() => manejarEnvio()}
          disabled={!texto.trim() || enviando}
          aria-label="Enviar mensaje"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-800 text-white transition-colors hover:bg-brand-900 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
      {mostrarSeguimiento && (
        <AdvisorFollowUpForm
          mensajes={mensajes.map((mensaje) => ({
            role: mensaje.rol,
            content: mensaje.texto,
          }))}
          onClose={() => setMostrarSeguimiento(false)}
        />
      )}
    </div>
  );
}
