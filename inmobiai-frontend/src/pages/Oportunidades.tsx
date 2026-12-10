import { AlertTriangle, Clock, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { Panel, PageHeader } from "@/components/ui";
import { oportunidades } from "@/data/mockData";

const iconoPorTipo = {
  "Lead abandonado": AlertTriangle,
  "Lead olvidado": Clock,
  "Alta probabilidad de recuperación": TrendingUp,
};

const colorPorTipo: Record<string, string> = {
  "Lead abandonado": "bg-signal-red-bg text-signal-red",
  "Lead olvidado": "bg-signal-amber-bg text-signal-amber",
  "Alta probabilidad de recuperación": "bg-signal-green-bg text-signal-green",
};

export default function Oportunidades() {
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Acciones pendientes" title="Oportunidades" subtitle="Personas que mostraron interés y merecen una segunda conversación." />

      <div className="space-y-3">
        {oportunidades.map((o, i) => {
          const Icon = iconoPorTipo[o.tipo];
          return (
            <Panel key={i} className="flex items-start gap-4">
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${colorPorTipo[o.tipo]}`}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <Link to={`/clientes/${o.clienteId}`} className="font-display text-[14px] font-semibold text-ink-900 hover:underline">
                    {o.cliente}
                  </Link>
                  <span className={`rounded-md px-2 py-0.5 text-[11.5px] font-medium ${colorPorTipo[o.tipo]}`}>{o.tipo}</span>
                </div>
                <p className="mt-1 text-[13px] text-ink-500">{o.motivo}</p>
                <p className="mt-1.5 text-[12px] text-ink-400">Sin contacto hace {o.diasSinContacto} días</p>
              </div>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
