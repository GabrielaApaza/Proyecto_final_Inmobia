import { useState } from "react";
import { Sparkles, Send, Bot, User } from "lucide-react";
import { Panel, PageHeader, PanelHeader, fmtMoney } from "@/components/ui";
import { proyectos, clientes, copilotoSeed, type MensajeCopiloto } from "@/data/mockData";
import { responderCopiloto } from "@/lib/assistant/copilotoEngine";

const tamanos = [
  { id: "compacto", label: "Compacto", max: 220 },
  { id: "amplio", label: "Amplio", max: 350 },
  { id: "extra", label: "Extra grande", max: 9999 },
] as const;

export default function Recomendador() {
  const [presupuesto, setPresupuesto] = useState(28000);
  const [tamano, setTamano] = useState<(typeof tamanos)[number]["id"]>("amplio");
  const [mensajes, setMensajes] = useState<MensajeCopiloto[]>(copilotoSeed);
  const [pregunta, setPregunta] = useState("");

  const ranking = proyectos
    .map((p) => {
      let compat = 100 - (Math.abs(p.precioDesde - presupuesto) / presupuesto) * 100;
      const rangoDeseado = tamanos.find((t) => t.id === tamano)!;
      const rangoAnterior = tamanos[tamanos.findIndex((t) => t.id === tamano) - 1]?.max ?? 0;
      if (p.loteMaxM2 >= rangoAnterior && p.loteMaxM2 <= rangoDeseado.max) compat += 12;
      compat = Math.max(8, Math.min(98, Math.round(compat)));
      return { ...p, compat };
    })
    .sort((a, b) => b.compat - a.compat);

  function enviarPregunta() {
    const valor = pregunta.trim();
    if (!valor) return;
    const respuesta = responderCopiloto(valor, clientes);
    setMensajes((prev) => [...prev, { autor: "usuario", texto: valor }, { autor: "ia", texto: respuesta }]);
    setPregunta("");
  }

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Herramienta comercial"
        title="Encuentra el lote adecuado"
        subtitle="Ajusta el perfil del cliente y compara opciones sin perder tiempo entre fichas."
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Panel className="xl:col-span-2">
          <PanelHeader title="Perfil de búsqueda" subtitle="Ajusta los criterios para simular una consulta" />
          <div className="space-y-5">
            <div>
              <div className="flex justify-between text-[13px]">
                <span className="text-ink-500">Presupuesto</span>
                <span className="font-mono font-medium text-ink-900">{fmtMoney(presupuesto)}</span>
              </div>
              <input
                type="range"
                min={13000}
                max={70000}
                step={1000}
                value={presupuesto}
                onChange={(e) => setPresupuesto(Number(e.target.value))}
                className="mt-2 w-full accent-brand-600"
              />
            </div>
            <div>
              <p className="mb-2 text-[13px] text-ink-500">Tamaño de lote deseado</p>
              <div className="flex gap-2">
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
            {ranking.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-lg border border-ink-100 p-3">
                <div>
                  <p className="text-[13.5px] font-medium text-ink-900">{p.nombre}</p>
                  <p className="text-[12px] text-ink-400">
                    {p.ubicacion.split("—")[0].trim()} · desde {fmtMoney(p.precioDesde)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-brand-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span className="font-mono text-[13px] font-semibold">{p.compat}%</span>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="xl:col-span-3 flex flex-col">
          <PanelHeader
            title="Copiloto comercial"
            subtitle="Asistente de IA para asesores — prioriza clientes y sugiere próximas acciones"
          />
          <div className="flex-1 space-y-4 overflow-y-auto">
            {mensajes.map((m, i) => (
              <div key={i} className={`flex gap-2.5 ${m.autor === "usuario" ? "justify-end" : ""}`}>
                {m.autor === "ia" && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-800 text-white">
                    <Bot className="h-3.5 w-3.5" />
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-xl px-3.5 py-2.5 text-[13.5px] leading-relaxed ${
                    m.autor === "ia" ? "bg-ink-50 text-ink-700" : "bg-brand-800 text-white"
                  }`}
                >
                  {m.texto}
                </div>
                {m.autor === "usuario" && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink-100 text-ink-500">
                    <User className="h-3.5 w-3.5" />
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-ink-100 px-3 py-2">
            <input
              value={pregunta}
              onChange={(e) => setPregunta(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && enviarPregunta()}
              placeholder="Pregunta al copiloto sobre tus clientes o proyectos…"
              className="flex-1 bg-transparent text-[13px] text-ink-700 placeholder:text-ink-400 focus:outline-none"
            />
            <button onClick={enviarPregunta} className="text-brand-700 hover:text-brand-900">
              <Send className="h-4 w-4" />
            </button>
          </div>
        </Panel>
      </div>
    </div>
  );
}
