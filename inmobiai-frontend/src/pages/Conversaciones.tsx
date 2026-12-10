import { useState } from "react";
import { MessageCircle, SlidersHorizontal } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Panel, PageHeader, Pill } from "@/components/ui";
import { conversacionesAnalizadas } from "@/data/mockData";
import WhatsAppInbox from "@/components/whatsapp/WhatsAppInbox";
import clsx from "clsx";

const intencionColor: Record<string, string> = {
  Alta: "text-signal-green",
  Media: "text-signal-amber",
  Baja: "text-signal-red",
};

export default function Conversaciones() {
  const [filtro, setFiltro] = useState<"Todas" | "Alta" | "Media" | "Baja">("Todas");
  const navigate = useNavigate();
  const visibles = conversacionesAnalizadas.filter((conversacion) => filtro === "Todas" || conversacion.intencionCompra === filtro);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Seguimiento comercial"
        title="Conversaciones"
        subtitle="Revisa lo importante de cada contacto y decide a quién dar seguimiento hoy."
      />

      <WhatsAppInbox />

      <div>
        <h2 className="font-display text-lg font-bold text-ink-900">Análisis de conversaciones</h2>
        <p className="mt-1 text-[12px] text-ink-500">Resumen de conversaciones de muestra para seguimiento comercial.</p>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-ink-100 pb-4">
        <SlidersHorizontal className="mr-1 h-4 w-4 text-ink-400" />
        {(["Todas", "Alta", "Media", "Baja"] as const).map((opcion) => (
          <button
            key={opcion}
            onClick={() => setFiltro(opcion)}
            className={clsx(
              "rounded-full px-3.5 py-2 text-[12px] font-bold transition",
              filtro === opcion ? "bg-brand-900 text-gold-200" : "bg-white text-ink-500 hover:bg-brand-50 hover:text-brand-700"
            )}
          >
            {opcion === "Todas" ? "Todas" : `${opcion} intención`}
          </button>
        ))}
        <span className="ml-auto text-[12px] text-ink-400">{visibles.length} conversaciones</span>
      </div>

      <div className="space-y-3">
        {visibles.map((c, i) => (
          <Panel key={i} className="group transition-shadow hover:shadow-elevated">
            <div className="flex flex-col gap-4 md:flex-row md:items-start">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                <MessageCircle className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-[16px] font-bold text-ink-900">{c.cliente}</p>
                    <p className="mt-0.5 text-[12px] text-ink-400">{c.canal} · {c.fecha}</p>
                  </div>
                  <span className={clsx("rounded-full bg-ink-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wide", intencionColor[c.intencionCompra])}>
                    {c.intencionCompra} intención
                  </span>
                </div>
                <p className="mt-3 max-w-3xl text-[13.5px] leading-relaxed text-ink-600">{c.resumen}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Pill tone="brand">Presupuesto: {c.presupuestoDetectado}</Pill>
                  {c.objecionesDetectadas.map((o) => (
                    <Pill key={o}>{o}</Pill>
                  ))}
                </div>
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={() => navigate(`/clientes/${c.clienteId}`)}
                    className="text-[11px] font-bold text-brand-700 opacity-0 transition group-hover:opacity-100 hover:text-brand-900"
                  >
                    Abrir ficha del cliente
                  </button>
                </div>
              </div>
            </div>
          </Panel>
        ))}
      </div>
    </div>
  );
}
