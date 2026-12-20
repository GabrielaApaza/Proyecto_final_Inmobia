import { Panel, PanelHeader } from "@/components/ui";
import { useAppState } from "@/lib/state/AppStateContext";
import VoiceAssistantPanel from "@/components/assistant/VoiceAssistantPanel";

export default function AsesorVirtual() {
  const { leads, visitas, interaccionesAsistente } = useAppState();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[26px] font-bold leading-tight text-ink-900">Consultas de lotes</h1>
        <p className="mt-2 text-[15px] text-ink-600">
          Pregunta por proyectos, precios, visitas y formas de pago por texto o voz.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Panel padded={false} className="xl:col-span-2 flex flex-col">
          <VoiceAssistantPanel variant="full" />
        </Panel>

        <div className="space-y-4 xl:col-span-3">
          <div className="rounded-xl border border-ink-100 bg-white px-4 py-3 text-[12px] leading-5 text-ink-600">
            El micrófono se activa durante la conversación. Los registros de esta vista duran solo esta sesión: no se guardan en el CRM ni notifican al equipo.
          </div>
          <Panel className="grid grid-cols-3 divide-x divide-ink-100 text-center">
            <div className="px-2">
              <p className="font-display text-xl font-medium text-ink-900">{interaccionesAsistente}</p>
              <p className="text-[12px] text-ink-500">Mensajes</p>
            </div>
            <div className="px-2">
              <p className="font-display text-xl font-medium text-ink-900">{leads.length}</p>
              <p className="text-[12px] text-ink-500">Prospectos</p>
            </div>
            <div className="px-2">
              <p className="font-display text-xl font-medium text-ink-900">{visitas.length}</p>
              <p className="text-[12px] text-ink-500">Visitas</p>
            </div>
          </Panel>

          {(leads.length > 0 || visitas.length > 0) && (
            <Panel>
              <PanelHeader
                title="Actividad de esta sesión"
                subtitle="Prospectos y visitas registrados durante esta consulta"
              />
              <div className="space-y-2">
                {leads.map((l) => (
                  <div key={l.id} className="flex items-center justify-between gap-3 rounded-lg border border-ink-100 p-3">
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-medium text-ink-900">{l.nombre}</p>
                      <p className="text-[12px] text-ink-400">{l.proyecto} · {l.telefono}</p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap text-[12.5px] font-medium text-brand-700">Prioridad {l.score}/100</span>
                  </div>
                ))}
                {visitas.map((v) => (
                  <div key={v.id} className="flex items-center justify-between gap-3 rounded-lg border border-ink-100 p-3">
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-medium text-ink-900">{v.nombre}</p>
                      <p className="text-[12px] text-ink-400">{v.proyecto} · {v.dia}</p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap text-[12.5px] font-medium text-signal-green">Visita agendada</span>
                  </div>
                ))}
              </div>
            </Panel>
          )}

        </div>
      </div>
    </div>
  );
}
