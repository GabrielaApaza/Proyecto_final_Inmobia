import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  BarChart3,
  MessageSquareText,
  Send,
  Users,
} from "lucide-react";
import { Panel, PageHeader, PanelHeader, StatCard, EstadoConsulta, fmtMoney } from "@/components/ui";
import { useCatalogo } from "@/lib/catalogo";
import { responderCopiloto } from "@/lib/assistant/copilotoEngine";
import { useApi, useCartera } from "@/lib/hooks/useApi";
import { useAuth } from "@/lib/auth/AuthContext";
import { fmtDiasSinContacto } from "@/lib/formato";

const PREGUNTAS = [
  "Dame un resumen ejecutivo",
  "Muestra clientes con prioridad alta",
  "Lista las reservas",
  "Rendimiento por asesor",
  "¿Qué clientes requieren seguimiento?",
  "¿Cómo está el inventario?",
];

export default function Gerente() {
  const { usuario } = useAuth();
  const [pregunta, setPregunta] = useState("");
  const [respuestas, setRespuestas] = useState<{ rol: "gerente" | "asistente"; texto: string }[]>([]);
  const esGerencia = usuario?.rol === "GERENTE" || usuario?.rol === "ADMINISTRADOR";
  const cartera = useCartera();
  const clientesActuales = cartera.clientes;
  const resumen = useApi<{ kpis: { leadsActivos: number; tasaConversion: number } }>(esGerencia ? "/api/v1/crm/resumen" : null);
  const { proyectos } = useCatalogo();

  if (!esGerencia) {
    return (
      <Panel>
        <p className="text-sm font-semibold text-ink-900">Vista restringida</p>
        <p className="mt-1 text-[15px] text-ink-500">Este informe está disponible solo para gerencia y administración.</p>
      </Panel>
    );
  }

  function consultar(valor = pregunta) {
    const texto = valor.trim();
    if (!texto) return;
    setRespuestas((actuales) => [...actuales, { rol: "gerente", texto }, { rol: "asistente", texto: responderCopiloto(texto, clientesActuales) }]);
    setPregunta("");
  }

  const reservas = clientesActuales.filter((c) => c.etapa === "Reserva").length;
  const visitas = clientesActuales.filter((c) => c.etapa === "Visita agendada").length;
  const pendientes = clientesActuales
    .filter((c) => c.diasSinContacto >= 3 && ["Contactado", "Visita agendada", "Reserva"].includes(c.etapa))
    .sort((a, b) => b.score - a.score);
  const seguimiento = pendientes.length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Control gerencial"
        title="Resumen gerencial"
        subtitle="Informe operativo de clientes, oportunidades y estado actual de los lotes."
      />

      {!cartera.data && (
        <Panel>
          <EstadoConsulta cargando={cartera.isLoading} error={cartera.error} onReintentar={() => cartera.refetch()} />
        </Panel>
      )}

      <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Clientes en cartera" value={clientesActuales.length.toString()} />
        <StatCard label="Reservas activas" value={reservas.toString()} delta={reservas ? "Acompañar hasta la firma" : undefined} deltaTone="neutral" />
        <StatCard label="Visitas agendadas" value={visitas.toString()} />
        <StatCard label="Seguimientos pendientes" value={seguimiento.toString()} delta={seguimiento > 0 ? "Más de 3 días sin contacto" : "Todo al día"} deltaTone={seguimiento > 0 ? "negative" : "positive"} />
      </div>

      <div className="grid gap-4 2xl:grid-cols-[1.2fr_0.8fr]">
        <Panel padded={false}>
          <div className="p-5 pb-3">
            <PanelHeader title="Estado actual de proyectos" subtitle="Inventario, colocación e interés de la cartera" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-[13px]">
              <thead className="border-y border-ink-100 bg-ink-50 text-ink-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Proyecto</th>
                  <th className="px-5 py-3 font-semibold">Disponibles</th>
                  <th className="px-5 py-3 font-semibold">Colocación</th>
                  <th className="px-5 py-3 font-semibold">Interesados</th>
                  <th className="px-5 py-3 font-semibold">Estado</th>
                </tr>
              </thead>
              <tbody>
                {proyectos.map((proyecto) => {
                  const interesados = clientesActuales.filter((cliente) => cliente.proyectoInteres === proyecto.nombre).length;
                  const colocacion = proyecto.unidadesTotal ? Math.round(((proyecto.unidadesTotal - proyecto.unidadesDisponibles) / proyecto.unidadesTotal) * 100) : 0;
                  return (
                    <tr key={proyecto.id} className="border-b border-ink-100 last:border-0">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-ink-900">{proyecto.nombre}</p>
                        <p className="text-[12px] text-ink-500">{proyecto.zona} · desde {fmtMoney(proyecto.precioDesde)}</p>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-ink-700">{proyecto.unidadesDisponibles}/{proyecto.unidadesTotal}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-ink-100"><div className="h-full rounded-full bg-brand-500" style={{ width: `${colocacion}%` }} /></div>
                          <span className="tabular-nums text-ink-600">{colocacion} %</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-ink-700">{interesados}</td>
                      <td className="px-5 py-3.5"><span className="whitespace-nowrap rounded-full bg-gold-50 px-2.5 py-1 text-[12px] font-semibold text-gold-800">{proyecto.estado}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Alertas para gerencia" subtitle="Prioridades que requieren decisión o seguimiento" />
          <div className="space-y-3">
            {pendientes.slice(0, 4).map((cliente) => (
              <Link key={cliente.id} to={`/clientes/${cliente.id}`} className="flex gap-3 rounded-xl border border-gold-100 bg-gold-50/60 p-3.5 transition-colors hover:bg-gold-50">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" />
                <div className="min-w-0"><p className="text-[14px] font-semibold text-ink-800">{cliente.nombre}</p><p className="text-[13px] text-ink-600">{fmtDiasSinContacto(cliente.diasSinContacto)} · {cliente.proyectoInteres} · {cliente.asesor}</p></div>
              </Link>
            ))}
            {pendientes.length === 0 && <p className="text-[15px] text-ink-500">No hay seguimientos atrasados.</p>}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="rounded-xl bg-ink-50 p-3"><Users className="h-4 w-4 text-brand-600" /><p className="mt-2 text-lg font-bold text-ink-900">{resumen.data?.kpis.leadsActivos ?? "–"}</p><p className="text-[12px] text-ink-500">Prospectos activos</p></div>
              <div className="rounded-xl bg-ink-50 p-3"><BarChart3 className="h-4 w-4 text-brand-600" /><p className="mt-2 text-lg font-bold text-ink-900">{resumen.data ? `${resumen.data.kpis.tasaConversion} %` : "–"}</p><p className="text-[12px] text-ink-500">Conversión global</p></div>
            </div>
          </div>
        </Panel>
      </div>

      <Panel className="overflow-hidden border-brand-100">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><MessageSquareText className="h-5 w-5" /></div>
          <div className="min-w-0"><h2 className="font-display text-lg font-semibold text-ink-900">Consulta de cartera</h2><p className="text-[13px] text-ink-500">Revisa clientes, inventario, reservas y seguimientos.</p></div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {PREGUNTAS.map((item) => <button key={item} onClick={() => consultar(item)} className="rounded-full border border-brand-100 bg-brand-50 px-3.5 py-2 text-[13px] font-semibold text-brand-800 hover:bg-brand-100">{item}</button>)}
        </div>
        <div className="mt-4 max-h-72 space-y-3 overflow-y-auto rounded-2xl bg-ink-50 p-4">
          {respuestas.length === 0 && <p className="py-6 text-center text-[13px] text-ink-500">Escribe una pregunta o elige un tema.</p>}
          {respuestas.map((respuesta, index) => <div key={`${respuesta.rol}-${index}`} className={respuesta.rol === "gerente" ? "ml-auto w-fit max-w-[85%] whitespace-pre-line break-words rounded-2xl bg-brand-900 px-3.5 py-2.5 text-[14px] text-white" : "mr-8 whitespace-pre-line break-words rounded-2xl border border-ink-100 bg-white px-3.5 py-2.5 text-[14px] leading-relaxed text-ink-700"}>{respuesta.texto}</div>)}
        </div>
        <div className="mt-3 flex gap-2">
          <input value={pregunta} onChange={(event) => setPregunta(event.target.value)} onKeyDown={(event) => event.key === "Enter" && consultar()} placeholder="Pregunta por clientes, proyectos o seguimientos…" aria-label="Pregunta sobre la cartera" className="min-w-0 flex-1 rounded-xl border border-ink-200 px-3.5 py-2.5 text-[14px] text-ink-800 outline-none focus:border-brand-500" />
          <button onClick={() => consultar()} disabled={!pregunta.trim()} aria-label="Enviar pregunta" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-900 text-white disabled:opacity-40"><Send className="h-4 w-4" /></button>
        </div>
      </Panel>
    </div>
  );
}
