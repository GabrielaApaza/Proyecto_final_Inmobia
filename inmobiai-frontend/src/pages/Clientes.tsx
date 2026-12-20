import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Panel, PageHeader, ScoreBar, StageBadge, ScoreBadge, EstadoConsulta, fmtMoney } from "@/components/ui";
import { useApi } from "@/lib/hooks/useApi";
import { fmtHace } from "@/lib/formato";
import type { ClienteApi, EtapaApi } from "@/types/crm";

type Filtro = "Todos" | EtapaApi;

const etapaLabel: Record<EtapaApi, string> = {
  PROSPECTO: "Prospecto",
  CONTACTADO: "Contactado",
  VISITA_AGENDADA: "Visita agendada",
  RESERVA: "Reserva",
  CLIENTE: "Cliente",
};

const etapas: { value: Filtro; label: string }[] = [
  { value: "Todos", label: "Todos" },
  { value: "PROSPECTO", label: "Prospecto" },
  { value: "CONTACTADO", label: "Contactado" },
  { value: "VISITA_AGENDADA", label: "Visita agendada" },
  { value: "RESERVA", label: "Reserva" },
  { value: "CLIENTE", label: "Cliente" },
];

const CLIENTES_VACIOS: ClienteApi[] = [];

function mostrarInteraccion(valor: string | null) {
  if (!valor) return "Sin actividad registrada";
  return fmtHace(valor) || valor;
}

export default function Clientes() {
  const [filtro, setFiltro] = useState<Filtro>("Todos");
  const [busqueda, setBusqueda] = useState("");
  const navigate = useNavigate();
  const consulta = useApi<ClienteApi[]>("/api/v1/clientes");
  const clientes = consulta.data ?? CLIENTES_VACIOS;
  const cargando = consulta.isLoading;
  const error = consulta.error instanceof Error ? consulta.error.message : "";

  const filtrados = useMemo(() => {
    const consulta = busqueda.trim().toLocaleLowerCase("es");
    return clientes
      .filter((cliente) => filtro === "Todos" || cliente.etapa === filtro)
      .filter((cliente) => {
        if (!consulta) return true;
        return [
          cliente.nombre,
          cliente.telefono,
          cliente.proyectoInteres?.nombre ?? "",
          cliente.asesor?.nombre ?? "",
        ].some((valor) => valor.toLocaleLowerCase("es").includes(consulta));
      })
      .sort((a, b) => (b.scoreIA ?? 0) - (a.scoreIA ?? 0));
  }, [busqueda, clientes, filtro]);

  const visitas = clientes.filter((cliente) => cliente.etapa === "VISITA_AGENDADA").length;
  const sinAsesor = clientes.filter((cliente) => !cliente.asesor).length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Relaciones"
        title="Clientes y prospectos"
        subtitle="Consulta el avance, la prioridad y el siguiente paso de cada contacto."
      />

      {error && (
        <Panel>
          <EstadoConsulta error={consulta.error} onReintentar={() => consulta.refetch()} />
        </Panel>
      )}

      {cargando && (
        <Panel>
          <EstadoConsulta cargando />
        </Panel>
      )}

      {!error && !cargando && clientes.length === 0 && (
        <Panel className="space-y-2">
          <h2 className="text-[17px] font-semibold text-ink-900">La cartera todavía no tiene registros</h2>
          <p className="text-[15px] leading-6 text-ink-700">
            Cuando se registren clientes o solicitudes de asesoría, aparecerán aquí.
          </p>
        </Panel>
      )}

      {clientes.length > 0 && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Panel>
              <p className="text-[14px] font-medium text-ink-700">Contactos en cartera</p>
              <p className="mt-1 text-2xl font-semibold text-ink-950">{clientes.length}</p>
            </Panel>
            <Panel>
              <p className="text-[14px] font-medium text-ink-700">Visitas registradas</p>
              <p className="mt-1 text-2xl font-semibold text-ink-950">{visitas}</p>
            </Panel>
            <Panel>
              <p className="text-[14px] font-medium text-ink-700">Sin asesor asignado</p>
              <p className="mt-1 text-2xl font-semibold text-ink-950">{sinAsesor}</p>
            </Panel>
          </div>

          <section aria-label="Buscar y filtrar contactos" className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-[14px] font-semibold text-ink-800">Buscar en la cartera</span>
              <input
                type="search"
                value={busqueda}
                onChange={(event) => setBusqueda(event.target.value)}
                placeholder="Nombre, celular, proyecto o asesor"
                className="w-full rounded-xl border border-ink-300 bg-white px-4 py-3 text-[15px] text-ink-900 placeholder:text-ink-500 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </label>

            <div className="flex flex-wrap gap-2" aria-label="Filtrar por etapa">
              {etapas.map((etapa) => {
                const cantidad = etapa.value === "Todos"
                  ? clientes.length
                  : clientes.filter((cliente) => cliente.etapa === etapa.value).length;
                return (
                  <button
                    key={etapa.value}
                    type="button"
                    aria-pressed={filtro === etapa.value}
                    onClick={() => setFiltro(etapa.value)}
                    className={`rounded-full border px-4 py-2 text-[14px] font-semibold transition-colors ${
                      filtro === etapa.value
                        ? "border-brand-800 bg-brand-800 text-white"
                        : "border-ink-300 bg-white text-ink-800 hover:border-brand-500 hover:bg-brand-50"
                    }`}
                  >
                    {etapa.label} <span className="ml-1">{cantidad}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {filtrados.length === 0 ? (
            <Panel className="space-y-2">
              <h2 className="text-[17px] font-semibold text-ink-900">No encontramos coincidencias</h2>
              <p className="text-[15px] text-ink-700">Prueba con otro nombre, proyecto o etapa.</p>
              <button
                type="button"
                onClick={() => {
                  setBusqueda("");
                  setFiltro("Todos");
                }}
                className="mt-1 rounded-lg border border-ink-300 bg-white px-4 py-2 text-[14px] font-semibold text-ink-800 hover:bg-ink-50"
              >
                Limpiar búsqueda y filtros
              </button>
            </Panel>
          ) : (
            <Panel padded={false}>
              <div className="border-b border-ink-200 px-5 py-4">
                <p className="text-[14px] font-medium text-ink-800">
                  {filtrados.length} {filtrados.length === 1 ? "registro" : "registros"}
                </p>
              </div>
              <p className="px-5 pt-3 text-[13px] text-ink-600 lg:hidden">
                Desliza la tabla horizontalmente para consultar todas las columnas.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] text-left text-[14px]">
                  <thead>
                    <tr className="border-b border-ink-200 bg-ink-50 text-ink-700">
                      <th scope="col" className="px-5 py-3.5 font-semibold">Cliente</th>
                      <th scope="col" className="px-5 py-3.5 font-semibold">Proyecto de interés</th>
                      <th scope="col" className="px-5 py-3.5 font-semibold">Presupuesto</th>
                      <th scope="col" className="px-5 py-3.5 font-semibold">Etapa</th>
                      <th scope="col" className="px-5 py-3.5 font-semibold">Prioridad</th>
                      <th scope="col" className="px-5 py-3.5 font-semibold">Asesor</th>
                      <th scope="col" className="px-5 py-3.5 font-semibold">Última interacción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtrados.map((cliente) => (
                      <tr
                        key={cliente.id}
                        onClick={() => navigate(`/clientes/${cliente.id}`)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") navigate(`/clientes/${cliente.id}`);
                        }}
                        tabIndex={0}
                        className="cursor-pointer border-b border-ink-100 text-ink-800 hover:bg-brand-50 focus:bg-brand-50 focus:outline-none"
                      >
                        <td className="px-5 py-4">
                          <p className="font-semibold text-ink-950">{cliente.nombre}</p>
                          <p className="mt-1 text-[14px] text-ink-700">{cliente.telefono}</p>
                        </td>
                        <td className="px-5 py-4">{cliente.proyectoInteres?.nombre ?? "Sin proyecto"}</td>
                        <td className="px-5 py-4">{cliente.presupuesto == null ? "Sin presupuesto" : fmtMoney(cliente.presupuesto)}</td>
                        <td className="px-5 py-4">
                          <StageBadge stage={etapaLabel[cliente.etapa]} />
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <ScoreBar value={cliente.scoreIA ?? 0} />
                            <ScoreBadge
                              level={cliente.nivelScore === "ALTA" ? "Alta" : cliente.nivelScore === "MEDIA" ? "Media" : "Baja"}
                            />
                          </div>
                        </td>
                        <td className="px-5 py-4">{cliente.asesor?.nombre ?? "Sin asignar"}</td>
                        <td className="whitespace-nowrap px-5 py-4">{mostrarInteraccion(cliente.ultimaInteraccion)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}
        </>
      )}
    </div>
  );
}
