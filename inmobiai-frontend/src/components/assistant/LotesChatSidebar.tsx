import { useEffect, useRef, useState } from "react";
import {
  MessageSquareText,
  Send,
  X,
  Loader2,
  ShieldCheck,
  RotateCcw,
  MessageCircle,
} from "lucide-react";
import clsx from "clsx";
import { useChatLotes, type ChatLotesMensaje } from "@/lib/hooks/useChatLotes";
import { enlaceWhatsAppAraca } from "@/lib/assistant/contact";

const SUGERENCIAS = [
  "Quiero algo económico",
  "Busco un lote amplio",
  "Busco un lugar para descansar en el campo",
  "Quiero invertir",
  "¿Qué formas de pago tienen?",
  "Quiero agendar una visita",
];

function Burbuja({ mensaje }: { mensaje: ChatLotesMensaje }) {
  const esUsuario = mensaje.rol === "usuario";
  return (
    <div className={clsx("flex w-full gap-2.5", esUsuario ? "justify-end" : "justify-start")}>
      {!esUsuario && (
        <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-800 text-gold-300 shadow-sm">
          <MessageSquareText className="h-3.5 w-3.5" />
        </div>
      )}
      <div className={clsx("flex max-w-[82%] flex-col gap-1.5", esUsuario ? "items-end" : "items-start")}>
        <div className={clsx(
          "rounded-2xl border px-4 py-3 text-[13.5px] leading-6 shadow-sm",
          esUsuario ? "rounded-br-sm border-brand-800 bg-brand-800 text-white" : "rounded-bl-sm border-ink-200 bg-white text-ink-800"
        )}>
          {mensaje.texto}
        </div>
        <p className={clsx("px-0.5 text-[10px] font-medium text-ink-500", esUsuario && "text-right")}>{mensaje.hora}</p>
        {!esUsuario && mensaje.clasificacion === "caliente" && mensaje.redirigirAsesor && (
          <a
            href={enlaceWhatsAppAraca(`Hola, conversé con el asistente de Araca. ${mensaje.consultaOriginal ?? "Quisiera recibir información sobre los proyectos."}`)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-signal-green px-3 py-2 text-[12px] font-semibold text-white shadow-sm transition hover:bg-green-700"
          >
            <MessageCircle className="h-3.5 w-3.5" /> Contactar asesor por WhatsApp
          </a>
        )}
      </div>
      {esUsuario && (
        <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold-200 text-brand-800 shadow-sm">
          <span className="text-[11px] font-bold">Tú</span>
        </div>
      )}
    </div>
  );
}

export default function LotesChatSidebar({ abierto, onCerrar }: { abierto: boolean; onCerrar: () => void }) {
  const { mensajes, enviando, errorConexion, enviarMensaje, reiniciar } = useChatLotes();
  const [texto, setTexto] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [mensajes, enviando]);

  async function manejarEnvio(valor?: string) {
    const contenido = (valor ?? texto).trim();
    if (!contenido) return;
    setTexto("");
    await enviarMensaje(contenido);
  }

  function iniciarNuevaConversacion() {
    reiniciar();
  }

  if (!abierto) return null;

  return (
    <div className="fixed inset-y-0 left-64 z-30 flex w-[390px] flex-col border-r border-ink-200 bg-[#f7f4ed] shadow-elevated animate-in fade-in slide-in-from-left-2 duration-200">
      {/* Encabezado */}
      <div className="flex items-center justify-between border-b border-ink-100 bg-white px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-800 text-gold-300">
            <MessageSquareText className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <p className="text-[13.5px] font-semibold text-ink-900">Chat de lotes</p>
            <p className="flex items-center gap-1 text-[11px] font-medium text-ink-600">
              <ShieldCheck className="h-3 w-3" /> Entrenado solo con Araca Inmobiliaria
            </p>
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

      {/* Mensajes */}
      <div ref={scrollRef} className="flex-1 space-y-5 overflow-y-auto bg-[#eee9df] px-5 py-6">
        {mensajes.length === 0 && (
          <div className="mx-auto flex h-full max-w-[290px] flex-col items-center justify-center gap-3 rounded-3xl border border-ink-200 bg-[#fffdf8] px-6 text-center shadow-sm">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-800 text-gold-300 shadow-md">
              <MessageSquareText className="h-5 w-5" />
            </div>
            <p className="text-[13px] leading-6 text-ink-800">
              Cuéntame tu caso: si buscas vivir, invertir o descansar, la zona que prefieres y tu presupuesto.
              Tomo en cuenta lo que ya me contaste para comparar proyectos, metrajes y formas de pago.
            </p>
          </div>
        )}

        {mensajes.map((m) => (
          <Burbuja key={m.id} mensaje={m} />
        ))}

        {enviando && (
          <div className="flex items-center gap-2 text-[12px] font-medium text-ink-600">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Escribiendo…
          </div>
        )}

        {errorConexion && (
          <p role="status" className="rounded-lg bg-signal-amber-bg px-3 py-2 text-[11.5px] text-signal-amber">
            No se pudo contactar al servicio de IA. La respuesta puede ser limitada; vuelve a intentarlo en unos segundos.
          </p>
        )}
      </div>

      {/* Sugerencias */}
      <div className="flex flex-wrap gap-1.5 border-t border-ink-100 bg-white px-4 py-2.5">
        {SUGERENCIAS.map((s) => (
          <button
            key={s}
            onClick={() => manejarEnvio(s)}
            disabled={enviando}
            className="rounded-full border border-ink-300 bg-white px-2.5 py-1 text-[11.5px] font-medium text-ink-700 shadow-sm hover:border-brand-400 hover:bg-brand-50 hover:text-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {s}
          </button>
        ))}
      </div>

      {/* Entrada */}
      <div className="flex items-center gap-2 border-t border-ink-100 bg-white px-4 py-3">
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && manejarEnvio()}
          placeholder="Pregunta sobre proyectos, precios o pagos…"
          aria-label="Escribe tu consulta inmobiliaria"
          disabled={enviando}
          className="flex-1 rounded-xl border border-ink-300 bg-white px-3 py-2.5 text-[13px] font-medium text-ink-800 placeholder:text-ink-500 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
        />
        <button
          onClick={() => manejarEnvio()}
          disabled={!texto.trim() || enviando}
          aria-label="Enviar consulta"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-600 text-white hover:bg-gold-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
