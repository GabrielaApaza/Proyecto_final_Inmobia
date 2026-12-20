import { AlertTriangle, Clock, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { Panel, PageHeader, EstadoConsulta, StageBadge } from "@/components/ui";
import { useApi } from "@/lib/hooks/useApi";
import { fmtDiasSinContacto } from "@/lib/formato";

type TipoOportunidad = "RECUPERABLE" | "ABANDONADO" | "OLVIDADO";

interface Oportunidad {
  clienteId: number;
  cliente: string;
  telefono: string;
  score: number | null;
  etapa: string;
  motivo: string | null;
  proyecto: string | null;
  asesor: string | null;
  diasSinContacto: number;
  tipo: TipoOportunidad;
}

const TIPOS: Record<TipoOportunidad, { etiqueta: string; icono: typeof Clock; color: string; consejo: string }> = {
  RECUPERABLE: {
    etiqueta: "Alta probabilidad de recuperación",
    icono: TrendingUp,
    color: "bg-signal-green-bg text-signal-green",
    consejo: "Mostró mucho interés: una llamada corta con una propuesta concreta puede reactivarlo.",
  },
  OLVIDADO: {
    etiqueta: "Seguimiento olvidado",
    icono: Clock,
    color: "bg-signal-amber-bg text-signal-amber",
    consejo: "Retoma la conversación donde quedó y ofrece una fecha de visita.",
  },
  ABANDONADO: {
    etiqueta: "Interés en pausa",
    icono: AlertTriangle,
    color: "bg-signal-red-bg text-signal-red",
    consejo: "Pregunta si su situación cambió antes de volver a ofrecer.",
  },
};

export default function Oportunidades() {
  const consulta = useApi<Oportunidad[]>("/api/v1/crm/oportunidades");
  const lista = consulta.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Acciones pendientes" title="Oportunidades" subtitle="Personas que mostraron interés y merecen una segunda conversación." />

      {!consulta.data ? (
        <Panel>
          <EstadoConsulta cargando={consulta.isLoading} error={consulta.error} onReintentar={() => consulta.refetch()} />
        </Panel>
      ) : lista.length === 0 ? (
        <Panel>
          <EstadoConsulta vacio mensajeVacio="No hay oportunidades pendientes: todos los interesados tienen seguimiento reciente." />
        </Panel>
      ) : (
        <div className="space-y-3">
          <p className="text-[13px] text-ink-500">{lista.length === 1 ? "1 persona por recuperar" : `${lista.length} personas por recuperar`}, ordenadas por prioridad.</p>
          {lista.map((o) => {
            const tipo = TIPOS[o.tipo];
            const Icon = tipo.icono;
            return (
              <Panel key={o.clienteId} className="flex items-start gap-4">
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tipo.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                    <Link to={`/clientes/${o.clienteId}`} className="min-w-0 font-display text-[15px] font-semibold text-ink-900 hover:underline">
                      {o.cliente}
                    </Link>
                    <span className={`whitespace-nowrap rounded-md px-2 py-0.5 text-[12px] font-medium ${tipo.color}`}>{tipo.etiqueta}</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-500">
                    <StageBadge stage={o.etapa} />
                    <span>{o.proyecto ?? "Sin proyecto"}</span>
                    {o.asesor && <span>· {o.asesor}</span>}
                    <span>· {fmtDiasSinContacto(o.diasSinContacto)}</span>
                  </div>
                  {o.motivo && <p className="mt-2 text-[14px] leading-relaxed text-ink-600">{o.motivo}</p>}
                  <p className="mt-1.5 text-[13px] leading-relaxed text-ink-500">{tipo.consejo}</p>
                </div>
              </Panel>
            );
          })}
        </div>
      )}
    </div>
  );
}
