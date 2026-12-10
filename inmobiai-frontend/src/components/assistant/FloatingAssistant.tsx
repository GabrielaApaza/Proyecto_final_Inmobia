import { useState } from "react";
import { PhoneCall, X } from "lucide-react";
import clsx from "clsx";
import VoiceAssistantPanel from "@/components/assistant/VoiceAssistantPanel";

export default function FloatingAssistant() {
  const [abierto, setAbierto] = useState(false);

  return (
    <>
      {abierto && (
        <div className="fixed bottom-24 right-6 z-40 flex max-h-[calc(100vh-7rem)] w-[min(410px,calc(100vw-2rem))] origin-bottom-right animate-in fade-in zoom-in-95 slide-in-from-bottom-3 flex-col overflow-hidden rounded-[26px] border border-ink-200 bg-[#fffdf8] shadow-[0_24px_70px_-24px_rgba(41,37,30,0.42)] ring-1 ring-black/10">
          <div className="relative overflow-hidden bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700 px-5 pb-5 pt-5">
            <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-gold-400/10 blur-2xl" />
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gold-400/15 text-gold-300 ring-1 ring-gold-300/30">
                  <PhoneCall className="h-4 w-4" />
                </div>
                <div className="leading-tight">
                  <p className="font-display text-[14px] font-bold text-white">Asistente de voz</p>
                  <p className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-brand-100">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#b9e8a7]" /> Disponible para ayudarte
                  </p>
                </div>
              </div>
              <button
                onClick={() => setAbierto(false)}
                aria-label="Cerrar asistente virtual"
                className="rounded-full border border-white/20 p-2 text-white transition-colors hover:bg-white/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="bg-[#fffdf8]">
            <VoiceAssistantPanel variant="compact" />
          </div>
        </div>
      )}

      <button
        onClick={() => setAbierto((v) => !v)}
        aria-label={abierto ? "Cerrar asistente virtual" : "Abrir asistente virtual"}
        className={clsx(
          "fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full text-gold-200 shadow-2xl shadow-brand-900/30 ring-1 ring-white/10 transition-all duration-300 hover:scale-105 active:scale-95",
          "bg-gradient-to-br from-brand-700 via-brand-800 to-ink-950",
          abierto && "rotate-90"
        )}
        title={abierto ? "Cerrar asistente virtual" : "Abrir asistente virtual"}
      >
        {!abierto && (
          <span className="absolute inset-0 -z-10 animate-pulse-ring rounded-full bg-gold-400/40" />
        )}
        {abierto ? <X className="h-5 w-5" /> : <PhoneCall className="h-5 w-5" strokeWidth={2.2} />}
      </button>
    </>
  );
}
