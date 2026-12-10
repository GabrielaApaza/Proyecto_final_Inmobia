import { useState } from "react";
import {
  ArrowUpRight,
  Building2,
  Calculator,
  Check,
  Heart,
  MapPin,
  SlidersHorizontal,
  Sparkles,
  Trees,
} from "lucide-react";
import { Link } from "react-router-dom";
import clsx from "clsx";
import { PageHeader, EstadoBadge, Button, fmtMoney } from "@/components/ui";
import { proyectos } from "@/data/mockData";

type Filtro = "Todos" | "Preventa" | "Últimos lotes";

export default function Proyectos() {
  const [filtro, setFiltro] = useState<Filtro>("Todos");
  const [favoritos, setFavoritos] = useState<string[]>([]);
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);
  const [soloDisponibles, setSoloDisponibles] = useState(false);
  const [zona, setZona] = useState("Todas");
  const zonas = ["Todas", ...new Set(proyectos.map((proyecto) => proyecto.zona))];

  const visibles = proyectos.filter((p) => {
    const coincideEstado = filtro === "Todos" || p.estado === filtro;
    const coincideDisponibilidad = !soloDisponibles || p.unidadesDisponibles > 0;
    const coincideZona = zona === "Todas" || p.zona === zona;
    return coincideEstado && coincideDisponibilidad && coincideZona;
  });

  function alternarFavorito(id: string) {
    setFavoritos((actuales) =>
      actuales.includes(id) ? actuales.filter((actual) => actual !== id) : [...actuales, id]
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Inventario"
        title="Proyectos que puedes mostrar hoy"
        subtitle="Elige una historia, encuentra disponibilidad y prepara la siguiente conversación con el cliente."
        action={
          <button onClick={() => setFiltrosAbiertos((actual) => !actual)} className={clsx("inline-flex items-center gap-2 rounded-full border bg-white px-4 py-2.5 text-[12px] font-semibold shadow-sm transition hover:border-brand-300 hover:text-brand-700", filtrosAbiertos ? "border-brand-300 text-brand-700" : "border-ink-200 text-ink-600")}>
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Más filtros
          </button>
        }
      />

      {filtrosAbiertos && (
        <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-brand-100 bg-white p-4 shadow-panel">
          <span className="text-[12px] font-bold text-ink-700">Filtrar inventario</span>
          <label className="flex cursor-pointer items-center gap-2 text-[12px] text-ink-500">
            <input type="checkbox" checked={soloDisponibles} onChange={(event) => setSoloDisponibles(event.target.checked)} className="h-4 w-4 rounded border-ink-200 accent-brand-700" />
            Solo proyectos con disponibilidad
          </label>
          <label className="flex items-center gap-2 text-[12px] text-ink-500">
            Zona
            <select value={zona} onChange={(event) => setZona(event.target.value)} className="rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-[12px] text-ink-700 focus:border-brand-400 focus:outline-none">
              {zonas.map((opcion) => <option key={opcion} value={opcion}>{opcion}</option>)}
            </select>
          </label>
          <button onClick={() => { setFiltro("Todos"); setSoloDisponibles(false); setZona("Todas"); }} className="ml-auto text-[11px] font-semibold text-brand-700 hover:text-brand-900">
            Limpiar filtros
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 border-b border-ink-100 pb-5">
        {(["Todos", "Preventa", "Últimos lotes"] as Filtro[]).map((opcion) => (
          <button
            key={opcion}
            onClick={() => setFiltro(opcion)}
            className={clsx(
              "rounded-full px-4 py-2 text-[12px] font-bold transition-all",
              filtro === opcion
                ? "bg-brand-900 text-gold-200 shadow-lg shadow-brand-900/15"
                : "bg-white text-ink-500 hover:bg-brand-50 hover:text-brand-700"
            )}
          >
            {opcion}
            {opcion !== "Todos" && (
              <span className="ml-1.5 opacity-60">
                {proyectos.filter((p) => p.estado === opcion).length}
              </span>
            )}
          </button>
        ))}
        <span className="ml-auto text-[12px] text-ink-400">
          {visibles.length} proyectos disponibles
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {visibles.map((p, index) => {
          const pctDisponible = Math.round((p.unidadesDisponibles / p.unidadesTotal) * 100);
          const esFavorito = favoritos.includes(p.id);
          const esUrgente = p.estado === "Últimos lotes";

          return (
            <article
              key={p.id}
              className={clsx(
                "group relative overflow-hidden rounded-[26px] border border-ink-100 bg-white shadow-panel transition-all duration-300 hover:-translate-y-1 hover:shadow-elevated",
                index === 0 && "xl:col-span-2 xl:grid xl:grid-cols-[1.04fr_1fr]"
              )}
            >
              <div
                className={clsx(
                  "relative min-h-[190px] overflow-hidden p-6",
                  esUrgente
                    ? "bg-[radial-gradient(circle_at_80%_15%,rgba(232,217,167,0.35),transparent_30%),linear-gradient(135deg,#571a35,#3b1224)]"
                    : "bg-[radial-gradient(circle_at_80%_15%,rgba(226,174,190,0.35),transparent_30%),linear-gradient(135deg,#752449,#3b1224)]"
                )}
              >
                <div className="absolute -right-8 -top-10 h-44 w-44 rounded-full border border-white/10" />
                <div className="absolute -bottom-20 -left-8 h-40 w-40 rounded-full border border-gold-200/10" />
                <div className="relative flex items-start justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-gold-200 ring-1 ring-white/15 backdrop-blur">
                    {esUrgente ? <Trees className="h-5 w-5" /> : <Building2 className="h-5 w-5" />}
                  </div>
                  <div className="flex items-center gap-2">
                    <EstadoBadge estado={p.estado} />
                    <button
                      onClick={() => alternarFavorito(p.id)}
                      className={clsx(
                        "flex h-9 w-9 items-center justify-center rounded-full border transition",
                        esFavorito
                          ? "border-gold-300 bg-gold-300 text-brand-900"
                          : "border-white/15 bg-white/10 text-white hover:bg-white/20"
                      )}
                      aria-label={esFavorito ? "Quitar de favoritos" : "Guardar proyecto"}
                    >
                      <Heart className="h-4 w-4" fill={esFavorito ? "currentColor" : "none"} />
                    </button>
                  </div>
                </div>
                <div className="relative mt-14">
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-gold-200/75">
                    {esUrgente ? "Disponibilidad limitada" : "Una nueva etapa para vivir"}
                  </p>
                  <p className="mt-1 font-display text-[25px] font-extrabold text-white">{p.nombre}</p>
                </div>
              </div>

              <div className="flex flex-col p-6">
                <div className="flex items-start justify-between gap-4">
                  <p className="flex items-center gap-1.5 text-[12px] text-ink-400">
                    <MapPin className="h-3.5 w-3.5 text-brand-500" /> {p.ubicacion}
                  </p>
                  <span className="whitespace-nowrap font-mono text-[14px] font-bold text-brand-800">
                    {fmtMoney(p.precioDesde)}
                  </span>
                </div>
                <p className="mt-4 max-w-xl text-[13.5px] leading-relaxed text-ink-500">{p.descripcion}</p>

                <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-ink-50 p-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-ink-400">Terrenos</p>
                    <p className="mt-1 text-[13px] font-bold text-ink-800">{p.loteMinM2}–{p.loteMaxM2} m²</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-ink-400">Disponibles</p>
                    <p className="mt-1 text-[13px] font-bold text-ink-800">{p.unidadesDisponibles} lotes</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-ink-400">Consultas</p>
                    <p className="mt-1 text-[13px] font-bold text-ink-800">{p.consultasMes} este mes</p>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-ink-500">Disponibilidad del proyecto</span>
                    <span className={clsx("font-bold", esUrgente ? "text-gold-800" : "text-brand-700")}>{pctDisponible}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-ink-100">
                    <div
                      className={clsx("h-full rounded-full transition-all duration-700", esUrgente ? "bg-gold-500" : "bg-brand-500")}
                      style={{ width: `${pctDisponible}%` }}
                    />
                  </div>
                </div>

                <div className="mt-auto flex items-center gap-2 pt-6">
                  <Link to="/simulador-cuotas" className="flex-1">
                    <Button variant="outline" size="sm" className="w-full">
                      <Calculator className="h-3.5 w-3.5" /> Simular
                    </Button>
                  </Link>
                  <Link to="/recomendador" className="flex-1">
                    <Button variant="gold" size="sm" className="w-full">
                      Comparar lotes <ArrowUpRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
                {esUrgente && (
                  <p className="mt-3 flex items-center justify-center gap-1 text-center text-[11px] font-semibold text-gold-800">
                    <Sparkles className="h-3 w-3" /> Últimas unidades con esta condición
                  </p>
                )}
                {!esUrgente && (
                  <p className="mt-3 flex items-center justify-center gap-1 text-center text-[11px] text-signal-green">
                    <Check className="h-3 w-3" /> Preventa abierta para nuevos clientes
                  </p>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
