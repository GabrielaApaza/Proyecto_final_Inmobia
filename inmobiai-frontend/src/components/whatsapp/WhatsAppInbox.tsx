import { useEffect, useMemo, useState } from "react";
import { Loader2, MessageCircle, RefreshCw, Send } from "lucide-react";
import { Panel } from "@/components/ui";
import { useAuth } from "@/lib/auth/AuthContext";
import { BACKEND_URL } from "@/lib/api";

const EMPTY_CONVERSATIONS: WhatsAppConversation[] = [];

async function obtenerConversaciones(token: string): Promise<WhatsAppConversation[]> {
  const response = await fetch(`${BACKEND_URL}/api/v1/whatsapp/conversations`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(response.status === 401 || response.status === 403
      ? "Tu sesión no tiene acceso a la bandeja de WhatsApp."
      : "No pudimos cargar la bandeja. Inténtalo de nuevo.");
  }
  return await response.json() as WhatsAppConversation[];
}

interface WhatsAppMessage {
  id: number;
  authorType: "CLIENTE" | "USUARIO" | "IA" | "SISTEMA";
  content: string;
  createdAt: string;
}

interface WhatsAppConversation {
  id: number;
  clientId: number;
  channel: "WHATSAPP" | "CHAT_IA";
  clientName: string;
  phone: string;
  advisorName: string | null;
  status: string;
  lastActivity: string;
  adId: string;
  adHeadline: string;
  adText: string;
  adUrl: string;
  messages: WhatsAppMessage[];
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("es-PE", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function WhatsAppInbox() {
  const { usuario } = useAuth();
  const token = usuario?.token;
  const [datosConversaciones, setDatosConversaciones] = useState<{
    token: string;
    conversaciones: WhatsAppConversation[];
  }>({ token: "", conversaciones: [] });
  const [seleccionadaId, setSeleccionadaId] = useState<number | null>(null);
  const [texto, setTexto] = useState("");
  const [cargando, setCargando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  const conversaciones = token && datosConversaciones.token === token
    ? datosConversaciones.conversaciones
    : EMPTY_CONVERSATIONS;
  const seleccionada = useMemo(
    () => conversaciones.find((conversation) => conversation.id === seleccionadaId) ?? null,
    [conversaciones, seleccionadaId]
  );

  useEffect(() => {
    if (!token) return;
    const currentToken = token;
    let vigente = true;
    async function cargar() {
      try {
        const resultado = await obtenerConversaciones(currentToken);
        if (!vigente) return;
        setDatosConversaciones({ token: currentToken, conversaciones: resultado });
        setError("");
        setSeleccionadaId((actual) =>
          actual != null && resultado.some((conversation) => conversation.id === actual)
            ? actual
            : resultado[0]?.id ?? null
        );
      } catch (caught) {
        if (vigente) setError(caught instanceof Error ? caught.message : "Error al cargar la bandeja.");
      }
    }
    void cargar();
    return () => {
      vigente = false;
    };
  }, [token]);

  async function actualizarConversaciones() {
    if (!token) return;
    setCargando(true);
    setError("");
    try {
      const resultado = await obtenerConversaciones(token);
      setDatosConversaciones({ token, conversaciones: resultado });
      setError("");
      setSeleccionadaId((actual) =>
        actual != null && resultado.some((conversation) => conversation.id === actual)
          ? actual
          : resultado[0]?.id ?? null
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Error al cargar la bandeja.");
    } finally {
      setCargando(false);
    }
  }

  async function enviarRespuesta(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = texto.trim();
    if (!message || !seleccionada || !token || enviando) return;

    setEnviando(true);
    setError("");
    try {
      const response = await fetch(`${BACKEND_URL}/api/v1/whatsapp/send/${seleccionada.clientId}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message }),
      });
      if (!response.ok) {
        const detail = await response.json().catch(() => null) as { error?: string; message?: string } | null;
        throw new Error(detail?.error ?? detail?.message ?? `No se pudo enviar el mensaje (HTTP ${response.status}).`);
      }
      setTexto("");
      await actualizarConversaciones();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Error al enviar el mensaje.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Panel className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-ink-900">Bandeja de conversaciones</h2>
          <p className="mt-1 text-[12px] text-ink-500">
            Conversaciones de WhatsApp y solicitudes del chat web asignadas al equipo.
          </p>
        </div>
        <button
          type="button"
          onClick={actualizarConversaciones}
          disabled={cargando}
          className="inline-flex items-center gap-2 rounded-xl border border-ink-200 bg-white px-3 py-2 text-[12px] font-semibold text-ink-700 hover:bg-ink-50 disabled:opacity-50"
        >
          {cargando ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          Actualizar
        </button>
      </div>

      {!token ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">
          Inicia sesión con tu cuenta del equipo para abrir la bandeja.
        </p>
      ) : error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>
      )}

      <div className="grid min-h-[420px] gap-4 lg:grid-cols-[290px_minmax(0,1fr)]">
        <div className="space-y-2 overflow-y-auto lg:max-h-[560px]">
          {conversaciones.length === 0 && !cargando && !error && (
            <div className="rounded-xl border border-dashed border-ink-200 p-5 text-center text-[12px] text-ink-500">
              <MessageCircle className="mx-auto mb-2 h-5 w-5" />
              Aún no hay conversaciones asignadas.
            </div>
          )}
          {conversaciones.map((conversation) => (
            <button
              type="button"
              key={conversation.id}
              onClick={() => setSeleccionadaId(conversation.id)}
              className={`w-full rounded-xl border p-3 text-left transition ${
                seleccionadaId === conversation.id
                  ? "border-brand-500 bg-brand-50"
                  : "border-ink-100 bg-white hover:border-brand-200 hover:bg-ink-50"
              }`}
            >
              <span className="flex items-start justify-between gap-2">
                <span className="truncate text-[13px] font-bold text-ink-900">{conversation.clientName}</span>
                <span className="shrink-0 text-[11.5px] text-ink-400">{formatDate(conversation.lastActivity)}</span>
              </span>
              <span className="mt-1 block text-[12px] text-ink-500">{conversation.phone}</span>
              <span className={`mt-2 inline-flex rounded-full px-2 py-1 text-[11.5px] font-semibold ${
                conversation.channel === "CHAT_IA" ? "bg-brand-50 text-brand-800" : "bg-signal-green-bg text-signal-green"
              }`}>
                {conversation.channel === "CHAT_IA" ? "Chat web" : "WhatsApp"}
              </span>
              <span className="mt-2 block truncate text-[12px] text-ink-600">
                {conversation.messages.at(-1)?.content ?? "Sin mensajes"}
              </span>
              {conversation.adId && (
                <span className="mt-2 inline-flex max-w-full truncate rounded-full bg-gold-50 px-2 py-1 text-[11.5px] font-semibold text-gold-800">
                  Meta Ads · {conversation.adHeadline || conversation.adId}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex min-h-[360px] min-w-0 flex-col overflow-hidden rounded-xl border border-ink-100 bg-[#f7f4ed]">
          {seleccionada ? (
            <>
              <div className="border-b border-ink-100 bg-white px-4 py-3">
                <p className="text-[13px] font-bold text-ink-900">{seleccionada.clientName}</p>
                <p className="text-[12px] text-ink-500">
                  {seleccionada.phone} · Asesor: {seleccionada.advisorName ?? "Sin asignar"}
                </p>
                {seleccionada.adId && (
                  <p className="mt-1 break-words text-[11.5px] text-ink-500">
                    Anuncio {seleccionada.adId}{seleccionada.adText ? ` · ${seleccionada.adText}` : ""}
                  </p>
                )}
                {seleccionada.channel === "CHAT_IA" && (
                  <a
                    href={`tel:${seleccionada.phone.replace(/[^\d+]/g, "")}`}
                    className="mt-2 inline-flex text-[12px] font-semibold text-brand-800 underline"
                  >
                    Llamar al celular registrado
                  </a>
                )}
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {seleccionada.messages.map((message) => (
                  <div key={message.id} className={`flex ${message.authorType === "CLIENTE" ? "justify-start" : "justify-end"}`}>
                    <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-[12px] leading-5 ${
                      message.authorType === "CLIENTE" ? "bg-white text-ink-800" : "bg-brand-800 text-white"
                    }`}>
                      <p className="whitespace-pre-wrap break-words">{message.content}</p>
                      <p className={`mt-1 text-right text-[12px] ${message.authorType === "CLIENTE" ? "text-ink-400" : "text-white"}`}>
                        {formatDate(message.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              {seleccionada.channel === "WHATSAPP" ? (
                <form onSubmit={enviarRespuesta} className="flex gap-2 border-t border-ink-100 bg-white p-3">
                <input
                  value={texto}
                  onChange={(event) => setTexto(event.target.value)}
                  maxLength={4096}
                  placeholder="Escribe una respuesta por WhatsApp…"
                  aria-label="Respuesta de WhatsApp"
                  disabled={enviando}
                  className="min-w-0 flex-1 rounded-xl border border-ink-200 px-3 py-2.5 text-[12px] text-ink-800 outline-none focus:border-brand-500"
                />
                <button
                  type="submit"
                  disabled={!texto.trim() || enviando}
                  aria-label="Enviar mensaje de WhatsApp"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-800 text-white hover:bg-brand-900 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </button>
                </form>
              ) : (
                <p className="border-t border-ink-100 bg-white px-4 py-3 text-[12px] leading-5 text-ink-500">
                  Esta solicitud llegó desde el chat web. El historial completo está arriba; continúa el seguimiento por llamada.
                </p>
              )}
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-[12px] text-ink-500">
              <MessageCircle className="mb-2 h-6 w-6 text-brand-700" />
              Selecciona una conversación para ver el historial y responder.
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}
