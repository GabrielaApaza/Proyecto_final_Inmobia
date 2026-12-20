import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from "recharts";
import { Panel, PageHeader, PanelHeader, StatCard, EstadoConsulta, fmtMoney } from "@/components/ui";
import { fmtMes } from "@/lib/formato";
import { useApi } from "@/lib/hooks/useApi";

interface EstadisticasApi {
  clientesConScore: number;
  alta: number;
  media: number;
  baja: number;
  oportunidadesRecuperables: number;
  conversionVisita: number;
  minutosRespuesta: number;
  inventarioDisponiblePct: number;
  proyectosActivos: number;
  valorPipeline: number;
  mensual: { mes: string; prospectos: number; reservas: number }[];
  temas: { tema: string; clientes: number; porcentaje: number }[];
}

function pct(parte: number, total: number) {
  return total ? Math.round((parte * 100) / total) : 0;
}

function fmtMinutos(minutos: number) {
  if (!minutos) return "Sin datos";
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto ? `${horas} h ${resto} min` : `${horas} h`;
}

export default function Estadisticas() {
  const consulta = useApi<EstadisticasApi>("/api/v1/crm/estadisticas");
  const d = consulta.data;

  if (!d) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Analítica comercial" title="Estadísticas" subtitle="Ventas, clientes, inventario y oportunidades de Araca." />
        <Panel>
          <EstadoConsulta cargando={consulta.isLoading} error={consulta.error} onReintentar={() => consulta.refetch()} />
        </Panel>
      </div>
    );
  }

  const total = d.alta + d.media + d.baja;
  const pieData = [
    { name: "Alta", value: d.alta, color: "#941f3d" },
    { name: "Media", value: d.media, color: "#c98996" },
    { name: "Baja", value: d.baja, color: "#5d4249" },
  ];
  const maxTema = Math.max(1, ...d.temas.map((t) => t.porcentaje));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Analítica comercial" title="Estadísticas" subtitle="Ventas, clientes, inventario y oportunidades de Araca." />

      <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Clientes con prioridad calculada" value={d.clientesConScore.toLocaleString("es-PE")} />
        <StatCard label="Prioridad alta" value={`${pct(d.alta, total)} %`} delta={`${d.alta} clientes`} deltaTone="neutral" />
        <StatCard label="Prioridad media" value={`${pct(d.media, total)} %`} delta={`${d.media} clientes`} deltaTone="neutral" />
        <StatCard label="Oportunidades recuperables" value={d.oportunidadesRecuperables.toString()} delta="Interesados sin contacto en 7 días" deltaTone="neutral" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <PanelHeader title="Prospectos y reservas" subtitle="Últimos seis meses" />
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={d.mensual.map((m) => ({ ...m, mes: fmtMes(m.mes) }))} barGap={8}>
              <CartesianGrid vertical={false} stroke="#ebe7df" />
              <XAxis dataKey="mes" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#8d8373" }} />
              <YAxis allowDecimals={false} axisLine={false} tickLine={false} width={32} tick={{ fontSize: 12, fill: "#8d8373" }} />
              <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e4e9f1", fontSize: 12 }} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12.5 }} />
              <Bar dataKey="prospectos" name="Prospectos" fill="#b56d7d" radius={[5, 5, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="reservas" name="Reservas" fill="#350919" radius={[5, 5, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
        <Panel>
          <PanelHeader title="Indicadores clave" subtitle="Calculados con los registros actuales" />
          <dl className="space-y-4">
            {[
              ["Clientes que llegaron a visita", `${d.conversionVisita} %`],
              ["Tiempo medio de primera respuesta", fmtMinutos(Number(d.minutosRespuesta))],
              ["Inventario disponible", `${d.inventarioDisponiblePct} %`, `${d.proyectosActivos} proyectos activos`],
              ["Valor de oportunidades abiertas", fmtMoney(Number(d.valorPipeline))],
            ].map(([label, value, nota]) => (
              <div key={label} className="flex items-end justify-between gap-3 border-b border-ink-100 pb-3 last:border-0">
                <dt className="min-w-0 text-[13.5px] leading-snug text-ink-600">{label}</dt>
                <dd className="shrink-0 text-right">
                  <strong className="block font-display text-lg tabular-nums text-ink-900">{value}</strong>
                  {nota && <small className="text-[12px] text-ink-500">{nota}</small>}
                </dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Panel className="xl:col-span-2">
          <PanelHeader title="Prioridad de seguimiento" subtitle="Distribución según interés y actividad reciente" />
          {total === 0 ? (
            <EstadoConsulta vacio mensajeVacio="Aún no hay clientes con prioridad calculada." />
          ) : (
            <>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3} isAnimationActive={false}>
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value, name) => [`${value} clientes`, `Prioridad ${String(name).toLowerCase()}`]} contentStyle={{ borderRadius: 8, border: "1px solid #e4e9f1", fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1.5">
                {pieData.map((p) => (
                  <div key={p.name} className="flex items-center gap-1.5 whitespace-nowrap text-[13px] text-ink-600">
                    <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
                    {p.name} · {pct(p.value, total)} %
                  </div>
                ))}
              </div>
            </>
          )}
        </Panel>

        <Panel className="xl:col-span-3">
          <PanelHeader title="Temas por aclarar" subtitle="Dudas que más se repiten en las conversaciones con clientes" />
          {d.temas.length === 0 ? (
            <EstadoConsulta vacio mensajeVacio="Todavía no se registraron temas en las conversaciones." />
          ) : (
            <div className="space-y-3">
              {d.temas.map((t) => (
                <div key={t.tema}>
                  <div className="flex justify-between gap-3 text-[14px]">
                    <span className="min-w-0 text-ink-700">{t.tema}</span>
                    <span className="shrink-0 tabular-nums text-ink-500">{t.clientes} clientes · {t.porcentaje} %</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-100">
                    <div className="h-full rounded-full bg-brand-500" style={{ width: `${(t.porcentaje / maxTema) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
