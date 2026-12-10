import { Mic, ShieldCheck, Users, CalendarCheck2, MessageSquareText } from "lucide-react";
import { Panel, PanelHeader } from "@/components/ui";
import { useAppState } from "@/lib/state/AppStateContext";
import VoiceAssistantPanel from "@/components/assistant/VoiceAssistantPanel";

export default function AsesorVirtual() {
  const { leads, visitas, interaccionesAsistente } = useAppState();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl font-semibold text-ink-900">Asesor virtual de voz</h1>
        <p className="mt-1 text-[13px] text-ink-400">
          Prueba conversaciones por voz o texto con la información comercial aprobada de Araca Inmobiliaria
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Panel padded={false} className="xl:col-span-2 flex flex-col">
          <VoiceAssistantPanel variant="full" />
        </Panel>

        <div className="space-y-4 xl:col-span-3">
          <div className="flex items-start gap-2 rounded-xl border border-gold-200 bg-gold-50 px-4 py-3 text-[12px] leading-5 text-gold-900">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            La voz usa el micrófono y el audio del navegador; no es telefonía. Los registros de abajo son solo de esta sesión: no se guardan en el CRM ni generan notificaciones a asesores.
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Panel className="text-center">
              <Mic className="mx-auto h-4 w-4 text-brand-600" />
              <p className="mt-2 font-display text-xl font-semibold text-ink-900">{interaccionesAsistente}</p>
              <p className="text-[11px] text-ink-400">Interacciones en esta sesión</p>
            </Panel>
            <Panel className="text-center">
              <Users className="mx-auto h-4 w-4 text-brand-600" />
              <p className="mt-2 font-display text-xl font-semibold text-ink-900">{leads.length}</p>
              <p className="text-[11px] text-ink-400">Prospectos capturados</p>
            </Panel>
            <Panel className="text-center">
              <CalendarCheck2 className="mx-auto h-4 w-4 text-brand-600" />
              <p className="mt-2 font-display text-xl font-semibold text-ink-900">{visitas.length}</p>
              <p className="text-[11px] text-ink-400">Visitas en esta sesión</p>
            </Panel>
          </div>

          {(leads.length > 0 || visitas.length > 0) && (
            <Panel>
              <PanelHeader
                title="Capturado en esta conversación"
                subtitle="Prospectos y visitas que el asesor virtual acaba de registrar"
              />
              <div className="space-y-2">
                {leads.map((l) => (
                  <div key={l.id} className="flex items-center justify-between rounded-lg border border-ink-100 p-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                        <MessageSquareText className="h-3.5 w-3.5" />
                      </div>
                      <div>
                        <p className="text-[13.5px] font-medium text-ink-900">{l.nombre}</p>
                        <p className="text-[12px] text-ink-400">{l.proyecto} · {l.telefono}</p>
                      </div>
                    </div>
                    <span className="text-[12.5px] font-medium text-brand-700">Score {l.score}</span>
                  </div>
                ))}
                {visitas.map((v) => (
                  <div key={v.id} className="flex items-center justify-between rounded-lg border border-ink-100 p-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gold-50 text-gold-700">
                        <CalendarCheck2 className="h-3.5 w-3.5" />
                      </div>
                      <div>
                        <p className="text-[13.5px] font-medium text-ink-900">{v.nombre}</p>
                        <p className="text-[12px] text-ink-400">{v.proyecto} · {v.dia}</p>
                      </div>
                    </div>
                    <span className="text-[12.5px] font-medium text-signal-green">Visita agendada</span>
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
