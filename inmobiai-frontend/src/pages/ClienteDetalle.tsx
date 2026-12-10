import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Sparkles, LogIn, MessageCircle, Search, CalendarCheck, Handshake, Phone, MessageSquareText } from "lucide-react";
import { Panel, PanelHeader, ScoreBar, ScoreBadge, StageBadge, Pill, Button, fmtMoney } from "@/components/ui";
import { clientes, timelineCliente, recomendacionesPorCliente } from "@/data/mockData";

const iconoPorTipo = {
  ingreso: LogIn,
  mensaje: MessageCircle,
  consulta: Search,
  visita: CalendarCheck,
  reserva: Handshake,
  llamada: Phone,
  compra: Handshake,
};

export default function ClienteDetalle() {
  const { id } = useParams();
  const cliente = clientes.find((c) => c.id === id) ?? clientes[0];
  const timeline = timelineCliente[cliente.id] ?? [];
  const recomendaciones = recomendacionesPorCliente[cliente.id] ?? [];

  return (
    <div className="space-y-6">
      <Link to="/clientes" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-400 hover:text-ink-700">
        <ArrowLeft className="h-3.5 w-3.5" /> Clientes y prospectos
      </Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-ink-900">{cliente.nombre}</h1>
          <div className="mt-2 flex items-center gap-2">
            <Pill>{cliente.telefono}</Pill>
            <Pill>{cliente.email}</Pill>
            <Pill tone="brand">{cliente.origen}</Pill>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StageBadge stage={cliente.etapa} />
          <a href={`tel:${cliente.telefono.replace(/[^\d+]/g, "")}`}>
            <Button variant="outline" size="sm"><Phone className="h-3.5 w-3.5" /> Llamar</Button>
          </a>
          <a
            href={`https://wa.me/${cliente.telefono.replace(/[^\d]/g, "")}?text=${encodeURIComponent(`Hola ${cliente.nombre}, soy tu asesor de Araca Inmobiliaria. Quería darle seguimiento a tu interés en ${cliente.proyectoInteres}.`)}`}
            target="_blank"
            rel="noreferrer"
          >
            <Button variant="gold" size="sm"><MessageSquareText className="h-3.5 w-3.5" /> WhatsApp</Button>
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Panel>
          <p className="text-[13px] text-ink-400">Proyecto de interés</p>
          <p className="mt-1 font-display text-base font-semibold text-ink-900">{cliente.proyectoInteres}</p>
        </Panel>
        <Panel>
          <p className="text-[13px] text-ink-400">Presupuesto estimado</p>
          <p className="mt-1 font-display text-base font-semibold text-ink-900">{fmtMoney(cliente.presupuesto)}</p>
        </Panel>
        <Panel>
          <p className="text-[13px] text-ink-400">Asesor asignado</p>
          <p className="mt-1 font-display text-base font-semibold text-ink-900">{cliente.asesor}</p>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Panel className="xl:col-span-1 border-brand-200 bg-brand-50/40">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brand-600" />
            <p className="font-display text-[14px] font-semibold text-ink-900">Score IA</p>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <span className="font-display text-3xl font-bold text-ink-900">{cliente.score}</span>
            <ScoreBadge level={cliente.scoreLevel} />
          </div>
          <ScoreBar value={cliente.score} />
          <p className="mt-3 text-[13px] leading-relaxed text-ink-500">{cliente.scoreRazon}</p>
          {cliente.objeciones.length > 0 && (
            <div className="mt-4 border-t border-brand-100 pt-3">
              <p className="text-[12px] font-medium text-ink-400">Objeciones detectadas</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {cliente.objeciones.map((o) => (
                  <Pill key={o}>{o}</Pill>
                ))}
              </div>
            </div>
          )}
        </Panel>

        <Panel className="xl:col-span-2">
          <PanelHeader title="Historia inteligente del cliente" subtitle="Timeline interpretado por la IA a partir de cada interacción" />
          {timeline.length === 0 ? (
            <p className="text-[13px] text-ink-400">Aún no hay eventos registrados para este cliente.</p>
          ) : (
            <ol className="space-y-4">
              {timeline.map((ev, i) => {
                const Icon = iconoPorTipo[ev.tipo];
                return (
                  <li key={i} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                        <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                      </div>
                      {i < timeline.length - 1 && <div className="mt-1 w-px flex-1 bg-ink-100" />}
                    </div>
                    <div className="pb-1">
                      <p className="text-[12px] font-medium text-ink-400">{ev.fecha}</p>
                      <p className="text-[13.5px] text-ink-700">{ev.detalle}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Panel>
      </div>

      {recomendaciones.length > 0 && (
        <Panel>
          <PanelHeader title="Recomendaciones de propiedades" subtitle="Generadas por el motor de recomendación según perfil y presupuesto" />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {recomendaciones.map((r) => (
              <div key={r.proyecto} className="rounded-lg border border-ink-100 p-4">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-ink-900">{r.proyecto}</p>
                  <span className="font-mono text-[13px] font-semibold text-brand-600">{r.compatibilidad}%</span>
                </div>
                <ul className="mt-2 space-y-1">
                  {r.razones.map((razon) => (
                    <li key={razon} className="text-[12.5px] text-ink-500">• {razon}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}
