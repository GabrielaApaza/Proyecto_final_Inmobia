import { useParams, Link } from "react-router-dom";
import { ArrowLeft, BarChart3, MessageCircle, CalendarCheck, Handshake, Phone, MessageSquareText, Mail, NotebookPen, Bot } from "lucide-react";
import { Panel, PanelHeader, ScoreBar, ScoreBadge, StageBadge, Pill, Button, EstadoConsulta, fmtMoney } from "@/components/ui";
import { useApi } from "@/lib/hooks/useApi";
import { fmtFecha, fmtFechaHora, fmtDiasSinContacto, ORIGEN_TEXTO, nivelDesdeApi } from "@/lib/formato";

interface DetalleCliente {
  id: number;
  nombre: string;
  telefono: string;
  email: string | null;
  origen: string | null;
  etapa: string;
  presupuesto: number | null;
  score: number | null;
  nivel: string | null;
  explicacion: string | null;
  creadoEn: string;
  ultimaInteraccion: string | null;
  diasSinContacto: number;
  proyecto: string | null;
  asesor: string | null;
  actividad: { id: number; tipo: string; resumen: string; resultado: string | null; fecha: string; usuario: string | null }[];
  visitas: { id: number; fecha: string; estado: string; modalidad: string; proyecto: string | null }[];
  temas: string[];
  recomendaciones: { proyecto: string; compatibilidad: number; razones: string[] }[];
}

const iconoPorTipo: Record<string, typeof Phone> = {
  LLAMADA: Phone,
  WHATSAPP: MessageCircle,
  EMAIL: Mail,
  REUNION: Handshake,
  NOTA: NotebookPen,
  CHAT_IA: Bot,
  VISITA: CalendarCheck,
};

const ESTADO_VISITA: Record<string, string> = {
  PROGRAMADA: "Programada",
  CONFIRMADA: "Confirmada",
  COMPLETADA: "Realizada",
  CANCELADA: "Cancelada",
  NO_ASISTIO: "No asistió",
};

export default function ClienteDetalle() {
  const { id } = useParams();
  const idValido = id && /^\d+$/.test(id) ? id : null;
  const consulta = useApi<DetalleCliente>(idValido ? `/api/v1/crm/clientes/${idValido}` : null);
  const cliente = consulta.data;

  const volver = (
    <Link to="/clientes" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-500 hover:text-ink-800">
      <ArrowLeft className="h-3.5 w-3.5" /> Clientes y prospectos
    </Link>
  );

  if (!cliente) {
    return (
      <div className="space-y-6">
        {volver}
        <Panel>
          {idValido ? (
            <EstadoConsulta cargando={consulta.isLoading} error={consulta.error} onReintentar={() => consulta.refetch()} />
          ) : (
            <EstadoConsulta vacio mensajeVacio="No encontramos a este cliente." />
          )}
        </Panel>
      </div>
    );
  }

  const telefonoDigitos = cliente.telefono.replace(/[^\d]/g, "");
  const primerNombre = cliente.nombre.split(" ")[0];
  const mensajeWhatsApp = `Hola ${primerNombre}, te escribo de Araca Inmobiliaria para darle seguimiento a tu interés${cliente.proyecto ? ` en ${cliente.proyecto}` : ""}.`;

  return (
    <div className="space-y-6">
      {volver}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-[26px] font-bold leading-tight text-ink-900">{cliente.nombre}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Pill>{cliente.telefono}</Pill>
            {cliente.email && <Pill>{cliente.email}</Pill>}
            {cliente.origen && <Pill tone="brand">{ORIGEN_TEXTO[cliente.origen] ?? cliente.origen}</Pill>}
            <Pill>Registrado el {fmtFecha(cliente.creadoEn)}</Pill>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <StageBadge stage={cliente.etapa} />
          <a href={`tel:+${telefonoDigitos}`}>
            <Button variant="outline" size="sm"><Phone className="h-3.5 w-3.5" /> Llamar</Button>
          </a>
          <a href={`https://wa.me/${telefonoDigitos}?text=${encodeURIComponent(mensajeWhatsApp)}`} target="_blank" rel="noreferrer">
            <Button variant="gold" size="sm"><MessageSquareText className="h-3.5 w-3.5" /> WhatsApp</Button>
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Panel>
          <p className="text-[13px] text-ink-500">Proyecto de interés</p>
          <p className="mt-1 font-display text-base font-semibold text-ink-900">{cliente.proyecto ?? "Por definir"}</p>
        </Panel>
        <Panel>
          <p className="text-[13px] text-ink-500">Presupuesto estimado</p>
          <p className="mt-1 font-display text-base font-semibold text-ink-900">{cliente.presupuesto ? fmtMoney(Number(cliente.presupuesto)) : "Sin dato"}</p>
        </Panel>
        <Panel>
          <p className="text-[13px] text-ink-500">Asesor asignado</p>
          <p className="mt-1 font-display text-base font-semibold text-ink-900">{cliente.asesor ?? "Sin asignar"}</p>
        </Panel>
        <Panel>
          <p className="text-[13px] text-ink-500">Último contacto</p>
          <p className="mt-1 font-display text-base font-semibold text-ink-900">{cliente.ultimaInteraccion ? fmtDiasSinContacto(cliente.diasSinContacto) : "Sin contacto"}</p>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="space-y-4">
          <Panel className="border-brand-200 bg-brand-50/40">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-brand-600" />
              <p className="font-display text-[14px] font-semibold text-ink-900">Prioridad de seguimiento</p>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <span className="whitespace-nowrap font-display text-3xl font-bold tabular-nums text-ink-900">{cliente.score ?? 0}<span className="ml-1 text-[13px] font-medium text-ink-500">/100</span></span>
              <ScoreBadge level={nivelDesdeApi(cliente.nivel)} />
            </div>
            <ScoreBar value={cliente.score ?? 0} />
            {cliente.explicacion && <p className="mt-3 text-[13px] leading-relaxed text-ink-600">{cliente.explicacion}</p>}
            {cliente.temas.length > 0 && (
              <div className="mt-4 border-t border-brand-100 pt-3">
                <p className="text-[12px] font-medium text-ink-500">Temas por aclarar</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {cliente.temas.map((t) => (
                    <Pill key={t}>{t}</Pill>
                  ))}
                </div>
              </div>
            )}
          </Panel>

          <Panel>
            <PanelHeader title="Visitas" subtitle="Recorridos a los proyectos" />
            {cliente.visitas.length === 0 ? (
              <p className="text-[13px] text-ink-500">Todavía no tiene visitas registradas.</p>
            ) : (
              <ul className="space-y-2">
                {cliente.visitas.map((v) => (
                  <li key={v.id} className="rounded-xl border border-ink-100 p-3">
                    <p className="text-[13px] font-semibold text-ink-900">{fmtFechaHora(v.fecha)}</p>
                    <p className="text-[12.5px] text-ink-500">{v.proyecto ?? "Proyecto por definir"} · {ESTADO_VISITA[v.estado] ?? v.estado}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <Panel className="xl:col-span-2">
          <PanelHeader title="Actividad del cliente" subtitle="Llamadas, mensajes y visitas registradas" />
          {cliente.actividad.length === 0 ? (
            <p className="text-[13px] text-ink-500">Aún no hay actividad registrada para este cliente.</p>
          ) : (
            <ol className="space-y-4">
              {cliente.actividad.map((ev, i) => {
                const Icon = iconoPorTipo[ev.tipo] ?? NotebookPen;
                return (
                  <li key={ev.id} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                        <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                      </div>
                      {i < cliente.actividad.length - 1 && <div className="mt-1 w-px flex-1 bg-ink-100" />}
                    </div>
                    <div className="min-w-0 pb-1">
                      <p className="text-[12px] font-medium text-ink-500">
                        {fmtFecha(ev.fecha)}{ev.usuario ? ` · ${ev.usuario}` : ""}
                      </p>
                      <p className="text-[13.5px] text-ink-700">{ev.resumen}</p>
                      {ev.resultado && <p className="mt-0.5 text-[12.5px] text-ink-500">{ev.resultado}</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Panel>
      </div>

      {cliente.recomendaciones.length > 0 && (
        <Panel>
          <PanelHeader title="Proyectos que le pueden interesar" subtitle="Según su presupuesto, su consulta y los lotes disponibles" />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {cliente.recomendaciones.map((r) => (
              <div key={r.proyecto} className="rounded-xl border border-ink-100 p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 font-medium text-ink-900">{r.proyecto}</p>
                  <span className="shrink-0 text-[13px] font-semibold tabular-nums text-brand-700">{r.compatibilidad} % de afinidad</span>
                </div>
                <ul className="mt-2 list-disc space-y-1 pl-4 marker:text-brand-300">
                  {r.razones.map((razon) => (
                    <li key={razon} className="text-[13px] leading-snug text-ink-600">{razon}</li>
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
