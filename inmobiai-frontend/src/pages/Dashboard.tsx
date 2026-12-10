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
import { Users, CalendarCheck } from "lucide-react";
import { Panel, PageHeader, PanelHeader, StatCard, fmtMoney } from "@/components/ui";
import {
  kpis,
  tendenciaVentas,
  rendimientoAsesores,
  proyectosConsultados,
  empresa,
} from "@/data/mockData";
import { useAppState } from "@/lib/state/AppStateContext";

export default function Dashboard() {
  const { leads, visitas, interaccionesAsistente } = useAppState();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Resumen de negocio"
        title="Buenos días, equipo"
        subtitle={`Esto es lo que está pasando en ${empresa.nombreComercial} durante agosto.`}
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Clientes totales" value={kpis.totalClientes.toLocaleString("es-PE")} />
        <StatCard label="Leads activos" value={kpis.totalLeads.toString()} delta="+12 esta semana" />
        <StatCard label="Ventas del mes" value={kpis.ventasMes.toString()} delta="+2 vs. julio" />
        <StatCard label="Ingresos del mes" value={fmtMoney(kpis.ingresosMes)} delta="+16.4%" />
        <StatCard label="Tasa de conversión" value={`${kpis.tasaConversion}%`} delta="+1.2 pts" />
        <StatCard label="Ticket promedio" value={fmtMoney(kpis.ticketPromedio)} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Panel className="xl:col-span-3">
          <PanelHeader title="Ventas e ingresos — últimos 6 meses" subtitle="Unidades vendidas y facturación mensual" />
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={tendenciaVentas} margin={{ left: 0, right: 10, top: 5 }}>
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
          <PanelHeader title="Proyectos más consultados" subtitle="Consultas registradas este mes" />
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={proyectosConsultados} layout="vertical" margin={{ left: 10, right: 20 }}>
              <XAxis type="number" tick={{ fontSize: 11, fill: "#887279" }} axisLine={false} tickLine={false} />
              <YAxis
                type="category"
                dataKey="nombre"
                width={130}
                tick={{ fontSize: 11.5, fill: "#241218" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e4e9f1", fontSize: 12 }} />
              <Bar dataKey="consultas" fill="#941f3d" radius={[0, 4, 4, 0]} barSize={16} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      <Panel padded={false}>
        <div className="p-5 pb-0">
          <PanelHeader title="Rendimiento por asesor" subtitle="Ventas y conversión del mes en curso" />
        </div>
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="border-t border-ink-100 text-ink-400">
              <th className="px-5 py-2.5 font-medium">Asesor</th>
              <th className="px-5 py-2.5 font-medium">Leads asignados</th>
              <th className="px-5 py-2.5 font-medium">Ventas cerradas</th>
              <th className="px-5 py-2.5 font-medium">Conversión</th>
            </tr>
          </thead>
          <tbody>
            {rendimientoAsesores.map((a) => (
              <tr key={a.asesor} className="border-t border-ink-100">
                <td className="px-5 py-3 font-medium text-ink-900">{a.asesor}</td>
                <td className="px-5 py-3 text-ink-500">{a.leads}</td>
                <td className="px-5 py-3 text-ink-500">{a.ventas}</td>
                <td className="px-5 py-3">
                  <span className="font-mono text-ink-700">{a.conversion}%</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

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
                    <div key={l.id} className="flex items-center justify-between rounded-lg border border-ink-100 p-2.5">
                      <div>
                        <p className="text-[13px] font-medium text-ink-900">{l.nombre}</p>
                        <p className="text-[11.5px] text-ink-400">{l.proyecto} · {l.telefono}</p>
                      </div>
                      <span className="text-[12px] font-medium text-brand-700">Score {l.score}</span>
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
