import { useState } from "react";
import { Mic, X } from "lucide-react";
import VoiceAssistantPanel from "@/components/assistant/VoiceAssistantPanel";

export default function FloatingAssistant() {
  const [abierto, setAbierto] = useState(false);

  return (
    <>
      {abierto && (
        <div className="fixed bottom-24 right-6 z-40 flex max-h-[calc(100vh-6rem)] w-[min(410px,calc(100vw-2rem))] origin-bottom-right animate-in fade-in zoom-in-95 slide-in-from-bottom-3 flex-col overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-elevated">
          <div className="bg-brand-900 px-5 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white">
                  <Mic className="h-4 w-4" />
                </div>
                <div className="leading-tight">
                  <p className="font-display text-[14px] font-medium text-white">Consulta por voz</p>
                  <p className="mt-1 text-[12px] text-brand-100">Proyectos, precios y visitas</p>
                </div>
              </div>
              <button
                onClick={() => setAbierto(false)}
                aria-label="Cerrar consulta por voz"
                className="rounded-full p-2 text-white transition-colors hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="bg-white">
            <VoiceAssistantPanel variant="compact" />
          </div>
        </div>
      )}

      <button
        onClick={() => setAbierto((v) => !v)}
        aria-label={abierto ? "Cerrar consulta por voz" : "Abrir consulta por voz"}
        className="fixed bottom-6 right-6 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-brand-800 text-white shadow-lg transition-colors hover:bg-brand-900 active:bg-brand-950"
        title={abierto ? "Cerrar consulta por voz" : "Abrir consulta por voz"}
      >
        {abierto ? <X className="h-5 w-5" /> : <Mic className="h-5 w-5" strokeWidth={1.8} />}
      </button>
    </>
  );
}
