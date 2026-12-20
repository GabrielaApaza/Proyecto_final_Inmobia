import { useState } from "react";
import { Send } from "lucide-react";
import { Panel, PageHeader, PanelHeader, fmtMoney } from "@/components/ui";
import { useCatalogo } from "@/lib/catalogo";
import { responderCopiloto } from "@/lib/assistant/copilotoEngine";
import { useCartera } from "@/lib/hooks/useApi";

interface MensajeCopiloto {
  autor: "usuario" | "asistente";
  texto: string;
}

const tamanos = [
  { id: "compacto", label: "Hasta 200 m²", min: 0, max: 200 },
  { id: "amplio", label: "200 a 300 m²", min: 200, max: 300 },
  { id: "extra", label: "Más de 300 m²", min: 300, max: 9999 },
] as const;

const BIENVENIDA: MensajeCopiloto = {
  autor: "asistente",
  texto: "Pregúntame por tu cartera: «¿a quién contacto hoy?», «lista las reservas», «clientes con prioridad alta» o el nombre de un cliente.",
};

/** Afinidad entre el perfil y un proyecto: presupuesto frente al lote más económico y tamaño buscado. */
function afinidad(p: { precioDesde: number; loteMinM2: number; loteMaxM2: number }, presupuesto: number, rango: { min: number; max: number }) {
  const ratio = presupuesto / p.precioDesde;
  let puntos = ratio >= 1 ? 88 - Math.min(18, (ratio - 1) * 12) : ratio * 70;
  const solapa = Math.min(p.loteMaxM2, rango.max) - Math.max(p.loteMinM2, rango.min);
  puntos += solapa >= 0 ? 10 : -15;
  return Math.max(5, Math.min(98, Math.round(puntos)));
}

export default function Recomendador() {
  const [presupuesto, setPresupuesto] = useState(28000);
  const [tamano, setTamano] = useState<(typeof tamanos)[number]["id"]>("amplio");
  const [mensajes, setMensajes] = useState<MensajeCopiloto[]>([BIENVENIDA]);
  const { proyectos } = useCatalogo();
  const { clientes, isLoading: cargandoCartera } = useCartera();
  const [pregunta, setPregunta] = useState("");
  const [mostrarTodos, setMostrarTodos] = useState(false);

  const ranking = proyectos
    .map((p) => ({ ...p, compat: afinidad(p, presupuesto, tamanos.find((t) => t.id === tamano)!) }))
    .sort((a, b) => b.compat - a.compat);
  const proyectosVisibles = mostrarTodos ? ranking : ranking.slice(0, 3);

  function enviarPregunta() {
    const valor = pregunta.trim();
    if (!valor) return;
    const respuesta = cargandoCartera && clientes.length === 0
      ? "Estoy cargando la cartera, vuelve a preguntar en un momento."
      : responderCopiloto(valor, clientes);
    setMensajes((prev) => [...prev, { autor: "usuario", texto: valor }, { autor: "asistente", texto: respuesta }]);
    setPregunta("");
  }

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Herramienta comercial"
        title="Encuentra el lote adecuado"
        subtitle="Compara proyectos según presupuesto y tamaño."
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Panel className="xl:col-span-2">
          <PanelHeader title="Perfil de búsqueda" subtitle="Define presupuesto y tamaño de lote" />
          <div className="space-y-5">
            <div>
              <div className="flex items-baseline justify-between gap-3 text-[14px]">
                <span className="text-ink-600">Presupuesto</span>
                <span className="font-semibold tabular-nums text-ink-900">{fmtMoney(presupuesto)}</span>
              </div>
              <input
                type="range"
                min={10000}
                max={80000}
                step={1000}
                value={presupuesto}
                onChange={(e) => setPresupuesto(Number(e.target.value))}
                className="mt-2 w-full accent-brand-600"
              />
            </div>
            <div>
              <p className="mb-2 text-[13px] text-ink-500">Tamaño de lote deseado</p>
              <div className="flex flex-wrap gap-2">
                {tamanos.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTamano(t.id)}
                    className={`rounded-lg px-3 py-1.5 text-[13px] font-medium ${
                      tamano === t.id ? "bg-brand-800 text-white" : "border border-ink-100 text-ink-500 hover:border-ink-200"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-3 border-t border-ink-100 pt-5">
            {proyectosVisibles.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-ink-100 p-3">
                <div className="min-w-0">
                  <p className="text-[14px] font-medium text-ink-900">{p.nombre}</p>
                  <p className="text-[12.5px] text-ink-500">
                    {p.loteMinM2} a {p.loteMaxM2} m² · desde {fmtMoney(p.precioDesde)} · {p.unidadesDisponibles} disponibles
                  </p>
                </div>
                <div className="shrink-0 text-right text-brand-700">
                  <span className="block text-[16px] font-semibold leading-none tabular-nums">{p.compat} %</span>
                  <span className="text-[11.5px] text-ink-500">afinidad</span>
                </div>
              </div>
            ))}
            {ranking.length > 3 && (
              <button
                type="button"
                onClick={() => setMostrarTodos((actual) => !actual)}
                className="w-full py-2 text-left text-[12px] font-medium text-brand-700 hover:text-brand-900"
              >
                {mostrarTodos ? "Mostrar solo las 3 principales" : `Ver ${ranking.length - 3} opciones más`}
              </button>
            )}
          </div>
        </Panel>

        <Panel className="xl:col-span-3 flex flex-col">
          <PanelHeader
            title="Consulta comercial"
            subtitle="Revisa clientes, seguimientos y próximos pasos."
          />
          <div className="max-h-[480px] min-h-[200px] flex-1 space-y-4 overflow-y-auto" aria-live="polite">
            {mensajes.map((m, i) => (
              <div key={i} className={`flex gap-2.5 ${m.autor === "usuario" ? "justify-end" : ""}`}>
                <div
                  className={`max-w-[88%] whitespace-pre-line break-words rounded-2xl px-3.5 py-2.5 text-[14px] leading-relaxed ${
                    m.autor === "asistente" ? "border border-ink-100 bg-ink-50 text-ink-700" : "bg-brand-800 text-white"
                  }`}
                >
                  {m.texto}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-ink-100 px-3 py-2">
            <input
              value={pregunta}
              onChange={(e) => setPregunta(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && enviarPregunta()}
              placeholder="Pregunta por un cliente, proyecto o seguimiento…"
              aria-label="Pregunta sobre la cartera"
              className="min-w-0 flex-1 bg-transparent text-[14px] text-ink-700 placeholder:text-ink-400 focus:outline-none"
            />
            <button onClick={enviarPregunta} aria-label="Enviar pregunta" className="shrink-0 text-brand-700 hover:text-brand-900">
              <Send className="h-4 w-4" />
            </button>
          </div>
        </Panel>
      </div>
    </div>
  );
}
