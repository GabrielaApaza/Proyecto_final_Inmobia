import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import { Panel, PageHeader, PanelHeader, StatCard } from "@/components/ui";
import { aiDashboardStats } from "@/data/mockData";

const pieData = [
  { name: "Alta", value: aiDashboardStats.scoreAltoPct, color: "#941f3d" },
  { name: "Media", value: aiDashboardStats.scoreMedioPct, color: "#c98996" },
  { name: "Baja", value: aiDashboardStats.scoreBajoPct, color: "#5d4249" },
];

export default function PanelIA() {
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Inteligencia de negocio" title="Estadísticas de la empresa" subtitle="Una lectura ejecutiva de ventas, clientes, inventario y oportunidades de Araca." />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Clientes con score" value={aiDashboardStats.clientesConScore.toLocaleString("es-PE")} />
        <StatCard label="Score alto" value={`${aiDashboardStats.scoreAltoPct}%`} />
        <StatCard label="Score medio" value={`${aiDashboardStats.scoreMedioPct}%`} />
        <StatCard label="Oportunidades recuperables" value={aiDashboardStats.oportunidadesRecuperables.toString()} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <PanelHeader title="Rendimiento comercial" subtitle="Oportunidades generadas durante los últimos seis meses" />
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={[
              { mes: "May", leads: 32, reservas: 8 },
              { mes: "Jun", leads: 45, reservas: 11 },
              { mes: "Jul", leads: 39, reservas: 9 },
              { mes: "Ago", leads: 58, reservas: 16 },
              { mes: "Sep", leads: 67, reservas: 21 },
              { mes: "Oct", leads: 74, reservas: 24 },
            ]} barGap={8}>
              <CartesianGrid vertical={false} stroke="#ebe7df" />
              <XAxis dataKey="mes" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#8d8373" }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#8d8373" }} />
              <Tooltip />
              <Bar dataKey="leads" name="Leads" fill="#b56d7d" radius={[5, 5, 0, 0]} />
              <Bar dataKey="reservas" name="Reservas" fill="#350919" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
        <Panel>
          <PanelHeader title="Resumen ejecutivo" subtitle="Indicadores del día" />
          <div className="space-y-4">
            {[
              ["Conversión a visita", "31.8%", "+4.2%"],
              ["Tiempo medio de respuesta", "18 min", "-12%"],
              ["Inventario disponible", "57%", "9 proyectos"],
              ["Valor de oportunidades", "S/ 428k", "+18.4%"],
            ].map(([label, value, trend]) => (
              <div key={label} className="flex items-end justify-between border-b border-ink-100 pb-3 last:border-0">
                <span className="text-[12px] text-ink-500">{label}</span>
                <span className="text-right"><strong className="block font-display text-lg text-ink-900">{value}</strong><small className="text-[10px] font-semibold text-signal-green">{trend}</small></span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Panel className="xl:col-span-2">
          <PanelHeader title="Distribución de score de clientes" subtitle="Clasificación generada por el modelo de lead scoring" />
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                {pieData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e4e9f1", fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-2 flex justify-center gap-4">
            {pieData.map((d) => (
              <div key={d.name} className="flex items-center gap-1.5 text-[12px] text-ink-500">
                <span className="h-2 w-2 rounded-full" style={{ background: d.color }} />
                {d.name} · {d.value}%
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="xl:col-span-3">
          <PanelHeader title="Objeciones más frecuentes" subtitle="Detectadas por el análisis de conversaciones (NLP)" />
          <div className="space-y-3">
            {aiDashboardStats.objecionesTop.map((o) => (
              <div key={o.objecion}>
                <div className="flex justify-between text-[13px]">
                  <span className="text-ink-700">{o.objecion}</span>
                  <span className="font-mono text-ink-400">{o.frecuencia}%</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-100">
                  <div className="h-full rounded-full bg-brand-500" style={{ width: `${o.frecuencia * 2}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
