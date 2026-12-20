import { useState } from "react";
import { X } from "lucide-react";
import { BACKEND_URL } from "@/lib/api";
import { contextoConversacionParaContacto, enlaceWhatsAppAraca } from "@/lib/assistant/contact";

export interface FollowUpMessage {
  role: "usuario" | "asistente";
  content: string;
}

interface SolicitudRegistrada {
  registrada: boolean;
  asesorAsignado: boolean;
}

interface Props {
  mensajes: FollowUpMessage[];
  proyecto?: string;
  nombreInicial?: string;
  telefonoInicial?: string;
  onClose: () => void;
}

export default function AdvisorFollowUpForm({
  mensajes,
  proyecto,
  nombreInicial = "",
  telefonoInicial = "",
  onClose,
}: Props) {
  const [nombre, setNombre] = useState(nombreInicial);
  const [telefono, setTelefono] = useState(telefonoInicial);
  const [consentimiento, setConsentimiento] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [resultado, setResultado] = useState<SolicitudRegistrada | null>(null);

  async function enviarSolicitud(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (enviando || !consentimiento) return;

    setEnviando(true);
    setError("");
    try {
      const response = await fetch(`${BACKEND_URL}/api/v1/public/solicitudes-asesor`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: nombre.trim(),
          telefono: telefono.trim(),
          proyecto,
          consentimiento,
          mensajes,
        }),
      });
      if (!response.ok) {
        const detail = await response.json().catch(() => null) as { detail?: string; message?: string } | null;
        throw new Error(detail?.detail ?? detail?.message ?? `No se pudo registrar la solicitud (HTTP ${response.status}).`);
      }
      setResultado(await response.json() as SolicitudRegistrada);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo registrar la solicitud.");
    } finally {
      setEnviando(false);
    }
  }

  const contextoWhatsApp = contextoConversacionParaContacto(mensajes);

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 px-4 py-6" role="presentation">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="advisor-follow-up-title"
        className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-elevated"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar formulario"
          className="absolute right-4 top-4 rounded-lg p-2 text-ink-500 hover:bg-ink-50"
        >
          <X className="h-4 w-4" />
        </button>
        <h2 id="advisor-follow-up-title" className="pr-8 font-display text-lg font-semibold text-ink-900">
          Solicitar contacto de un asesor
        </h2>
        {resultado ? (
          <div className="mt-4 space-y-3">
            <p role="status" className="text-[14px] leading-6 text-ink-700">
              {resultado.asesorAsignado
                ? "Tu solicitud y esta conversación quedaron registradas en la bandeja del asesor asignado para que pueda continuar desde aquí."
                : "Tu solicitud y esta conversación quedaron registradas, pero aún no hay un asesor asignado. Puedes escribirnos por WhatsApp para recibir atención."}
            </p>
            {!resultado.asesorAsignado && (
              <a
                href={enlaceWhatsAppAraca(`Hola, solicito atención sobre lotes. Este es el contexto de mi conversación:\n${contextoWhatsApp}`)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex rounded-lg bg-signal-green px-4 py-2 text-[13px] font-semibold text-white hover:bg-green-700"
              >
                Continuar por WhatsApp
              </a>
            )}
            <button type="button" onClick={onClose} className="block text-[13px] font-medium text-brand-800 underline">
              Cerrar
            </button>
          </div>
        ) : (
          <form onSubmit={enviarSolicitud} className="mt-4 space-y-3">
            <p className="text-[13px] leading-5 text-ink-600">
              Guardaremos tu nombre, celular y esta conversación en el CRM para que el equipo pueda revisar lo que ya conversamos.
            </p>
            <label className="block text-[12px] font-medium text-ink-700">
              Nombre
              <input
                required
                maxLength={120}
                autoComplete="name"
                value={nombre}
                onChange={(event) => setNombre(event.target.value)}
                className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2.5 text-[14px] text-ink-800 focus:border-brand-400 focus:outline-none"
              />
            </label>
            <label className="block text-[12px] font-medium text-ink-700">
              Celular
              <input
                required
                type="tel"
                autoComplete="tel"
                placeholder="9XX XXX XXX"
                value={telefono}
                onChange={(event) => setTelefono(event.target.value)}
                className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2.5 text-[14px] text-ink-800 focus:border-brand-400 focus:outline-none"
              />
            </label>
            <label className="flex items-start gap-2 text-[12px] leading-5 text-ink-600">
              <input
                required
                type="checkbox"
                checked={consentimiento}
                onChange={(event) => setConsentimiento(event.target.checked)}
                className="mt-1"
              />
              Acepto que Araca use mis datos y esta conversación para atender esta solicitud.
            </label>
            {error && <p role="alert" className="text-[12px] text-red-700">{error}</p>}
            <button
              type="submit"
              disabled={enviando || !consentimiento}
              className="w-full rounded-lg bg-brand-800 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-brand-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {enviando ? "Registrando…" : "Enviar solicitud"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
