import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Calculator, MessageCircle } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Panel, PageHeader, PanelHeader, Button, fmtMoney } from "@/components/ui";
import { planesPago, empresa, useCatalogo } from "@/lib/catalogo";

function calcularCuotaMensual(montoAFinanciar: number, meses: number, tasaAnual: number): number {
  if (meses <= 0) return 0;
  if (tasaAnual === 0) return montoAFinanciar / meses;
  const r = tasaAnual / 100 / 12;
  return (montoAFinanciar * r) / (1 - Math.pow(1 + r, -meses));
}

export default function CuotasSimulador() {
  const { proyectos } = useCatalogo();
  const [parametros] = useSearchParams();
  const [proyectoElegido, setProyectoId] = useState(parametros.get("proyecto") ?? "");
  // Los ids cambian cuando llega el catálogo de la base de datos: si el elegido no existe, se usa el primero.
  const proyecto = proyectos.find((p) => p.id === proyectoElegido) ?? proyectos[0];
  const proyectoId = proyecto.id;

  const [precioElegido, setPrecio] = useState(0);
  const precio = Math.max(precioElegido, proyecto.precioDesde);
  const [porcentajeInicial, setPorcentajeInicial] = useState(20);
  const [planId, setPlanId] = useState(planesPago[1].id); // 12 meses por defecto

  const plan = planesPago.find((p) => p.id === planId) ?? planesPago[1];

  function seleccionarProyecto(id: string) {
    const p = proyectos.find((x) => x.id === id);
    if (!p) return;
    setProyectoId(id);
    setPrecio(p.precioDesde);
  }

  const montoInicial = Math.round((precio * porcentajeInicial) / 100);
  const montoAFinanciar = precio - montoInicial;
  const cuotaMensual = calcularCuotaMensual(montoAFinanciar, plan.meses, plan.tasaInteresAnual);
  const totalPagar = plan.meses === 0 ? precio : montoInicial + cuotaMensual * plan.meses;
  const totalIntereses = Math.max(0, totalPagar - precio);

  const comparativo = useMemo(
    () =>
      planesPago
        .filter((p) => p.meses > 0)
        .map((p) => ({
          nombre: p.nombre.replace(" sin intereses", "").replace("Financiamiento bancario", "Financiado"),
          cuota: Math.round(calcularCuotaMensual(precio - montoInicial, p.meses, p.tasaInteresAnual)),
        })),
    [precio, montoInicial]
  );

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Herramienta de venta" title="Simula una compra" subtitle="Construye una propuesta clara para que el cliente entienda cuánto invertiría." />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Panel className="xl:col-span-2">
          <PanelHeader title="Datos del lote" subtitle="Ajusta el proyecto, precio y forma de pago" />

          <div className="space-y-5">
            <div>
              <label htmlFor="simulador-proyecto" className="mb-2 block text-[14px] text-ink-600">Proyecto</label>
              <select
                id="simulador-proyecto"
                value={proyectoId}
                onChange={(e) => seleccionarProyecto(e.target.value)}
                className="w-full rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-[14px] font-medium text-ink-900 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
              >
                {proyectos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-[12.5px] leading-snug text-ink-500">
                Lotes de {proyecto.loteMinM2} a {proyecto.loteMaxM2} m² · {proyecto.ubicacion}
              </p>
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-3 text-[14px]">
                <span className="text-ink-600">Precio del lote</span>
                <span className="font-semibold tabular-nums text-ink-900">{fmtMoney(precio)}</span>
              </div>
              <input
                type="range"
                min={proyecto.precioDesde}
                max={proyecto.precioDesde * 4}
                step={500}
                value={precio}
                onChange={(e) => setPrecio(Number(e.target.value))}
                className="mt-2 w-full accent-gold-600"
              />
              <p className="mt-1 text-[11.5px] text-ink-400">Desde {fmtMoney(proyecto.precioDesde)} en {proyecto.nombre}</p>
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-3 text-[14px]">
                <span className="text-ink-600">Cuota inicial</span>
                <span className="whitespace-nowrap font-semibold tabular-nums text-ink-900">
                  {porcentajeInicial}% · {fmtMoney(montoInicial)}
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={50}
                step={5}
                value={porcentajeInicial}
                onChange={(e) => setPorcentajeInicial(Number(e.target.value))}
                className="mt-2 w-full accent-gold-600"
              />
            </div>

            <div>
              <p className="mb-2 text-[14px] text-ink-600">Plan de pago</p>
              <div className="space-y-1.5">
                {planesPago.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setPlanId(p.id)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-[13.5px] transition-colors ${
                      planId === p.id
                        ? "border-brand-400 bg-brand-50 text-brand-800"
                        : "border-ink-100 text-ink-500 hover:border-ink-200"
                    }`}
                  >
                    <span className="font-medium">{p.nombre}</span>
                    <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-500">{p.descripcion}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Panel>

        <Panel className="xl:col-span-3">
          <PanelHeader
            title="Resultado del cálculo"
            subtitle={plan.meses === 0 ? "Pago único al contado" : `${plan.meses} cuotas mensuales`}
            action={
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold-100 text-gold-700">
                <Calculator className="h-4 w-4" />
              </div>
            }
          />

          {plan.meses === 0 ? (
            <div className="rounded-xl border border-gold-200 bg-gold-50 p-5">
              <p className="text-[13px] text-ink-600">Pagando al contado</p>
              <p className="mt-1 font-display text-3xl font-semibold text-ink-900">{fmtMoney(precio)}</p>
              <p className="mt-2 text-[12.5px] text-ink-500">
                El descuento por pago al contado se confirma con tu asesor al momento de la separación.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 2xl:grid-cols-4">
              <div className="rounded-xl border border-ink-100 p-4">
                <p className="text-[12px] text-ink-400">Inicial</p>
                <p className="mt-1 font-display text-lg font-semibold text-ink-900">{fmtMoney(montoInicial)}</p>
              </div>
              <div className="rounded-xl border border-gold-300 bg-gold-50 p-4">
                <p className="text-[12px] text-gold-800">Cuota mensual</p>
                <p className="mt-1 font-display text-lg font-semibold text-gold-800">{fmtMoney(Math.round(cuotaMensual))}</p>
              </div>
              <div className="rounded-xl border border-ink-100 p-4">
                <p className="text-[12px] text-ink-400">N.º de cuotas</p>
                <p className="mt-1 font-display text-lg font-semibold text-ink-900">{plan.meses}</p>
              </div>
              <div className="rounded-xl border border-ink-100 p-4">
                <p className="text-[12px] text-ink-400">Total a pagar</p>
                <p className="mt-1 font-display text-lg font-semibold text-ink-900">{fmtMoney(Math.round(totalPagar))}</p>
              </div>
              {plan.tasaInteresAnual > 0 && (
                <div className="col-span-2 rounded-xl border border-ink-100 p-4 md:col-span-4">
                  <p className="text-[12px] text-ink-400">Intereses totales estimados ({plan.tasaInteresAnual}% anual)</p>
                  <p className="mt-1 font-display text-lg font-semibold text-ink-900">{fmtMoney(Math.round(totalIntereses))}</p>
                </div>
              )}
            </div>
          )}

          <div className="mt-6 border-t border-ink-100 pt-5">
            <p className="mb-3 text-[13px] font-medium text-ink-600">Comparativo de cuota mensual por plan</p>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={comparativo} margin={{ left: 0, right: 10, top: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e9e4d9" />
                <XAxis dataKey="nombre" tick={{ fontSize: 11, fill: "#74695a" }} axisLine={false} tickLine={false} />
                <YAxis
                  width={44}
                  tick={{ fontSize: 11, fill: "#74695a" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) =>
                    new Intl.NumberFormat("es-PE", { notation: "compact", compactDisplay: "short" }).format(v)
                  }
                />
                <Tooltip
                  formatter={(value) => [fmtMoney(Number(value)), "Cuota mensual"]}
                  contentStyle={{ borderRadius: 8, border: "1px solid #e9e4d9", fontSize: 12 }}
                />
                <Bar dataKey="cuota" fill="#941f3d" radius={[4, 4, 0, 0]} barSize={36} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-5 flex flex-col items-start justify-between gap-3 border-t border-ink-100 pt-5 sm:flex-row sm:items-center">
            <p className="text-[12.5px] text-ink-400">
              Simulación referencial. La aprobación final depende de la evaluación de tu asesor.
            </p>
            <a href={`https://wa.me/${empresa.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">
              <Button variant="gold" size="sm">
                <MessageCircle className="h-3.5 w-3.5" /> Coordinar con un asesor
              </Button>
            </a>
          </div>
        </Panel>
      </div>
    </div>
  );
}
