import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { Link } from "react-router-dom";
import { Users, CalendarCheck, Clock3 } from "lucide-react";
import { Panel, PageHeader, PanelHeader, StatCard, StageBadge, EstadoConsulta, fmtMoney } from "@/components/ui";
import { empresa } from "@/lib/catalogo";
import { fmtDiasSinContacto, fmtFechaHora, fmtMes } from "@/lib/formato";
import { useApi } from "@/lib/hooks/useApi";
import { useAppState } from "@/lib/state/AppStateContext";
import { useAuth } from "@/lib/auth/AuthContext";

interface Resumen {
  kpis: {
    totalClientes: number;
    leadsActivos: number;
    nuevosSemana: number;
    ventasMes: number;
    ventasMesAnterior: number;
    ingresosMes: number;
    ingresosMesAnterior: number;
    tasaConversion: number;
    ticketPromedio: number;
  };
  tendencia: { mes: string; ventas: number; ingresos: number }[];
  proyectosConsultados: { nombre: string; consultas: number }[];
  rendimientoAsesores: { id: number; asesor: string; leads: number; ventas: number; conversion: number }[];
  proximasVisitas: { id: number; fecha: string; estado: string; clienteId: number; cliente: string; proyecto: string | null; asesor: string | null }[];
  seguimientos: { id: number; nombre: string; proyecto: string | null; asesor: string | null; score: number | null; etapa: string; diasSinContacto: number }[];
}

const mesActual = new Intl.DateTimeFormat("es-PE", { month: "long" }).format(new Date()).toLowerCase();

function variacion(actual: number, anterior: number, unidad: "pct" | "abs", etiquetaAnterior: string) {
  if (unidad === "abs") {
    const diferencia = actual - anterior;
    if (diferencia === 0) return { texto: `Igual que ${etiquetaAnterior}`, tono: "neutral" as const };
    return { texto: `${diferencia > 0 ? "+" : ""}${diferencia} vs. ${etiquetaAnterior}`, tono: diferencia > 0 ? "positive" as const : "negative" as const };
  }
  if (!anterior) return undefined;
  const pct = ((actual - anterior) / anterior) * 100;
  return { texto: `${pct > 0 ? "+" : ""}${pct.toFixed(1)} % vs. ${etiquetaAnterior}`, tono: pct >= 0 ? "positive" as const : "negative" as const };
}

function saludoSegunHora(fecha = new Date()) {
  const hora = fecha.getHours();
  if (hora < 12) return "Buenos días";
  if (hora < 19) return "Buenas tardes";
  return "Buenas noches";
}

export default function Dashboard() {
  const { leads, visitas, interaccionesAsistente } = useAppState();
  const { usuario } = useAuth();
  const primerNombre = usuario?.nombre?.trim().split(/\s+/)[0];
  const consulta = useApi<Resumen>("/api/v1/crm/resumen");
  const datos = consulta.data;
  const mesAnterior = new Intl.DateTimeFormat("es-PE", { month: "long" }).format(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1)).toLowerCase();
  const esGerencia = usuario?.rol === "GERENTE" || usuario?.rol === "ADMINISTRADOR";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Resumen de negocio"
        title={`${saludoSegunHora()}, ${primerNombre || "equipo"}`}
        subtitle={esGerencia
          ? `Así va ${empresa.nombreComercial} en ${mesActual}.`
          : `Así va tu cartera en ${mesActual}.`}
      />

      {!datos ? (
        <Panel>
          <EstadoConsulta cargando={consulta.isLoading} error={consulta.error} onReintentar={() => consulta.refetch()} />
        </Panel>
      ) : (
      <>

      <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 md:grid-cols-3 2xl:grid-cols-6">
        <StatCard label="Clientes totales" value={datos.kpis.totalClientes.toLocaleString("es-PE")} />
        <StatCard
          label="Prospectos activos"
          value={datos.kpis.leadsActivos.toString()}
          delta={datos.kpis.nuevosSemana ? `${datos.kpis.nuevosSemana} nuevos esta semana` : "Sin ingresos esta semana"}
          deltaTone={datos.kpis.nuevosSemana ? "positive" : "neutral"}
        />
        <StatCard
          label="Ventas del mes"
          value={datos.kpis.ventasMes.toString()}
          delta={variacion(datos.kpis.ventasMes, datos.kpis.ventasMesAnterior, "abs", mesAnterior)?.texto}
          deltaTone={variacion(datos.kpis.ventasMes, datos.kpis.ventasMesAnterior, "abs", mesAnterior)?.tono}
        />
        <StatCard
          label="Ingresos del mes"
          value={fmtMoney(Number(datos.kpis.ingresosMes))}
          delta={variacion(Number(datos.kpis.ingresosMes), Number(datos.kpis.ingresosMesAnterior), "pct", mesAnterior)?.texto}
          deltaTone={variacion(Number(datos.kpis.ingresosMes), Number(datos.kpis.ingresosMesAnterior), "pct", mesAnterior)?.tono}
        />
        <StatCard label="Tasa de conversión" value={`${datos.kpis.tasaConversion} %`} delta="Ventas sobre oportunidades" deltaTone="neutral" />
        <StatCard label="Ticket promedio" value={fmtMoney(Number(datos.kpis.ticketPromedio))} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Panel className="xl:col-span-3">
          <PanelHeader title="Ingresos de los últimos 6 meses" subtitle="Facturación mensual" />
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={datos.tendencia.map((t) => ({ ...t, mes: fmtMes(t.mes), ingresos: Number(t.ingresos) }))} margin={{ left: 0, right: 10, top: 5 }}>
              <defs>
                <linearGradient id="ingresos" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#941f3d" stopOpacity={0.38} />
                  <stop offset="100%" stopColor="#941f3d" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eadfe2" />
              <XAxis dataKey="mes" tick={{ fontSize: 12, fill: "#887279" }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fontSize: 12, fill: "#887279" }}
                axisLine={false}
                tickLine={false}
                width={46}
                tickFormatter={(v: number) =>
                  new Intl.NumberFormat("es-PE", { notation: "compact", compactDisplay: "short" }).format(v)
                }
              />
              <Tooltip
                formatter={(value, name) =>
                  name === "ingresos" ? [fmtMoney(Number(value)), "Ingresos"] : [Number(value), "Ventas"]
                }
                contentStyle={{ borderRadius: 8, border: "1px solid #e4e9f1", fontSize: 12 }}
              />
              <Area
                type="monotone"
                dataKey="ingresos"
                stroke="#941f3d"
                fill="url(#ingresos)"
                strokeWidth={2}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </Panel>

        <Panel className="xl:col-span-2">
          <PanelHeader title="Proyectos más consultados" subtitle="Interacciones de los últimos 30 días" />
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={datos.proyectosConsultados} layout="vertical" margin={{ left: 0, right: 24 }}>
              <XAxis type="number" tick={{ fontSize: 11, fill: "#887279" }} axisLine={false} tickLine={false} />
              <YAxis
                type="category"
                dataKey="nombre"
                width={170}
                tick={{ fontSize: 12, fill: "#5d4249" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip formatter={(value) => [Number(value), "Consultas"]} contentStyle={{ borderRadius: 8, border: "1px solid #e4e9f1", fontSize: 12 }} />
              <Bar dataKey="consultas" fill="#941f3d" radius={[0, 4, 4, 0]} barSize={16} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      <Panel padded={false}>
        <div className="p-5 pb-0">
          <PanelHeader title="Rendimiento por asesor" subtitle="Prospectos asignados, ventas cerradas y conversión acumulada" />
        </div>
        <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-[14px]">
          <thead>
            <tr className="border-t border-ink-100 text-[13px] text-ink-500">
              <th className="px-5 py-2.5 font-medium">Asesor</th>
              <th className="px-5 py-2.5 font-medium">Leads asignados</th>
              <th className="px-5 py-2.5 font-medium">Ventas cerradas</th>
              <th className="px-5 py-2.5 font-medium">Conversión</th>
            </tr>
          </thead>
          <tbody>
            {datos.rendimientoAsesores.map((a) => (
              <tr key={a.asesor} className="border-t border-ink-100">
                <td className="px-5 py-3 font-medium text-ink-900">{a.asesor}</td>
                <td className="px-5 py-3 text-ink-500">{a.leads}</td>
                <td className="px-5 py-3 text-ink-500">{a.ventas}</td>
                <td className="px-5 py-3">
                  <span className="tabular-nums text-ink-700">{a.conversion} %</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel>
          <PanelHeader title="Próximas visitas" subtitle="Programadas o confirmadas" />
          {datos.proximasVisitas.length === 0 ? (
            <EstadoConsulta vacio mensajeVacio="No hay visitas programadas." />
          ) : (
            <ul className="space-y-2">
              {datos.proximasVisitas.map((v) => (
                <li key={v.id}>
                  <Link to={`/clientes/${v.clienteId}`} className="flex items-start gap-3 rounded-xl border border-ink-100 p-3 transition-colors hover:bg-ink-50">
                    <CalendarCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] font-semibold text-ink-900">{v.cliente}</span>
                      <span className="block text-[12.5px] text-ink-500">{fmtFechaHora(v.fecha)} · {v.proyecto ?? "Proyecto por definir"}</span>
                    </span>
                    {esGerencia && v.asesor && <span className="hidden shrink-0 text-[12px] text-ink-400 sm:block">{v.asesor}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel>
          <PanelHeader title="Seguimientos pendientes" subtitle="Más de 3 días sin contacto, ordenados por prioridad" />
          {datos.seguimientos.length === 0 ? (
            <EstadoConsulta vacio mensajeVacio="Todos los clientes en proceso están al día." />
          ) : (
            <ul className="space-y-2">
              {datos.seguimientos.map((c) => (
                <li key={c.id}>
                  <Link to={`/clientes/${c.id}`} className="flex items-start gap-3 rounded-xl border border-ink-100 p-3 transition-colors hover:bg-ink-50">
                    <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] font-semibold text-ink-900">{c.nombre}</span>
                      <span className="block text-[12.5px] text-ink-500">{fmtDiasSinContacto(c.diasSinContacto)} · {c.proyecto ?? "Sin proyecto"}</span>
                    </span>
                    <span className="shrink-0"><StageBadge stage={c.etapa} /></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
      </>
      )}

      {(leads.length > 0 || visitas.length > 0 || interaccionesAsistente > 0) && (
        <Panel>
          <PanelHeader
            title="Actividad reciente"
            subtitle="Prospectos y visitas registrados durante esta sesión"
          />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-[12.5px] font-medium text-ink-500">
                <Users className="h-3.5 w-3.5" /> Prospectos creados ({leads.length})
              </div>
              {leads.length === 0 ? (
                <p className="text-[12.5px] text-ink-400">Aún no se ha creado ningún prospecto en esta sesión.</p>
              ) : (
                <div className="space-y-2">
                  {leads.map((l) => (
                    <div key={l.id} className="flex items-center justify-between gap-3 rounded-lg border border-ink-100 p-3">
                      <div className="min-w-0">
                        <p className="break-words text-[13px] font-medium text-ink-900">{l.nombre}</p>
                        <p className="text-[11.5px] text-ink-400">{l.proyecto} · {l.telefono}</p>
                      </div>
                      <span className="shrink-0 whitespace-nowrap text-[12.5px] font-medium text-brand-700">Prioridad {l.score}/100</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-[12.5px] font-medium text-ink-500">
                <CalendarCheck className="h-3.5 w-3.5" /> Visitas agendadas ({visitas.length})
              </div>
              {visitas.length === 0 ? (
                <p className="text-[12.5px] text-ink-400">Aún no se ha agendado ninguna visita en esta sesión.</p>
              ) : (
                <div className="space-y-2">
                  {visitas.map((v) => (
                    <div key={v.id} className="rounded-lg border border-ink-100 p-2.5">
                      <p className="text-[13px] font-medium text-ink-900">{v.nombre}</p>
                      <p className="text-[11.5px] text-ink-400">{v.proyecto} · {v.dia}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Panel>
      )}
    </div>
  );
}
