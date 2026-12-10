import { useState } from "react";
import { ArrowDownToLine, ArrowUpRight, CalendarDays, CheckCircle2, ChevronRight, Clock3, Download, FileText, Headphones, MessageCircle, Mic, Wallet, X } from "lucide-react";
import { useAuth } from "@/lib/auth/AuthContext";
import VoiceAssistantPanel from "@/components/assistant/VoiceAssistantPanel";
import LotesChatSidebar from "@/components/assistant/LotesChatSidebar";

export default function ClientePortal() {
  const { usuario } = useAuth();
  const nombre = usuario?.nombre.split(" ")[0] ?? "cliente";
  const [chatAbierto, setChatAbierto] = useState(false);
  const [vozAbierta, setVozAbierta] = useState(false);
  const [documentosAbiertos, setDocumentosAbiertos] = useState(false);
  const [calendarioAbierto, setCalendarioAbierto] = useState(false);
  const documentos = [
    { nombre: "Constancia de separación", tipo: "PDF", fecha: "28 sep 2026", peso: "1.2 MB", estado: "Firmado" },
    { nombre: "Contrato de compraventa", tipo: "PDF", fecha: "30 sep 2026", peso: "2.8 MB", estado: "Pendiente de firma" },
    { nombre: "Plano de ubicación — Mz. B", tipo: "PDF", fecha: "15 sep 2026", peso: "840 KB", estado: "Disponible" },
    { nombre: "Cronograma de pagos", tipo: "PDF", fecha: "15 sep 2026", peso: "420 KB", estado: "Disponible" },
  ];

  return (
    <div className="portal-shell min-h-screen px-6 py-8 lg:px-12">
      <div className="mx-auto max-w-6xl">
      <div className="relative overflow-hidden rounded-[2rem] bg-brand-900 p-8 text-white shadow-elevated sm:p-10">
        <div className="absolute -right-10 -top-20 h-64 w-64 rounded-full border border-gold-300/25" />
        <div className="absolute -right-2 -top-12 h-40 w-40 rounded-full border border-gold-300/20" />
        <div className="relative"><p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-gold-300">Tu espacio Araca</p>
        <h1 className="mt-3 font-display text-4xl font-semibold sm:text-5xl">Hola, {nombre}</h1>
        <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-brand-100">
          Aquí puedes revisar tus proyectos, cuotas, documentos y el seguimiento de tu asesor.
        </p></div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <section className="relative overflow-hidden rounded-[2rem] border border-black/5 bg-white p-6 shadow-[0_18px_55px_-30px_rgba(8,26,49,0.32)] sm:p-8">
          <div className="absolute right-0 top-0 h-32 w-32 rounded-bl-[5rem] bg-[#f7f0dd]" />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-gold-700">Tu inversión</p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-ink-900">Residencial San Isidro</h2>
              <p className="mt-1 text-[14px] text-ink-600">Lote 24 · Manzana B · La Joya, Arequipa</p>
            </div>
            <span className="rounded-full bg-[#f2ead5] px-3 py-1 text-[10px] font-semibold text-[#80601e]">Reserva confirmada</span>
          </div>
          <div className="relative mt-7 grid gap-5 sm:grid-cols-[1fr_1.1fr]">
            <div className="min-h-40 overflow-hidden rounded-2xl bg-[#11110f] p-5 text-white" style={{ backgroundImage: "linear-gradient(135deg,rgba(15,15,13,.86),rgba(52,43,25,.45)),linear-gradient(145deg,transparent 48%,rgba(235,220,174,.22) 49%,transparent 50%)" }}>
              <p className="text-[12px] uppercase tracking-[0.16em] text-gold-300">Área del lote</p>
              <p className="mt-3 font-display text-4xl font-semibold">200 <span className="text-lg text-brand-200">m²</span></p>
              <p className="mt-8 text-[13px] text-brand-100">Plano y ubicación disponibles</p>
            </div>
            <div className="space-y-4">
              <div><div className="flex justify-between text-[14px]"><span className="text-ink-600">Separación pagada</span><strong className="text-ink-800">S/ 3,000</strong></div><div className="mt-2 h-2 rounded-full bg-ink-100"><div className="h-2 w-[25%] rounded-full bg-gold-500" /></div></div>
              <div className="grid grid-cols-2 gap-3"><div className="rounded-xl bg-ink-50 p-3"><p className="text-[10px] text-ink-400">Precio acordado</p><p className="mt-1 text-[14px] font-semibold text-ink-800">S/ 29,900</p></div><div className="rounded-xl bg-ink-50 p-3"><p className="text-[10px] text-ink-400">Plan elegido</p><p className="mt-1 text-[14px] font-semibold text-ink-800">24 meses</p></div></div>
              <button onClick={() => setChatAbierto(true)} className="flex items-center gap-2 text-[12px] font-semibold text-brand-700 hover:text-brand-900">Consultar sobre mi lote <ArrowUpRight className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        </section>

        <section className="rounded-[2rem] bg-[#11110f] p-6 text-white shadow-[0_18px_55px_-30px_rgba(8,26,49,0.45)]">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-300">Tu próxima fecha</p>
          <div className="mt-5 flex items-center gap-3"><div className="rounded-2xl bg-gold-300 p-3 text-brand-900"><CalendarDays className="h-5 w-5" /></div><div><p className="font-display text-2xl font-semibold">15 NOV</p><p className="text-[12px] text-brand-200">Próxima cuota mensual</p></div></div>
          <div className="mt-6 border-t border-white/10 pt-5"><div className="flex items-center justify-between"><span className="text-[12px] text-brand-200">Monto programado</span><strong className="text-lg">S/ 1,121</strong></div><div className="mt-3 flex items-center gap-2 text-[11px] text-brand-200"><Clock3 className="h-3.5 w-3.5" /> Faltan 23 días</div></div>
          <button onClick={() => setCalendarioAbierto(true)} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 py-3 text-[12px] font-semibold transition hover:bg-white/20">Ver calendario de pagos <ChevronRight className="h-4 w-4" /></button>
        </section>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: Wallet, title: "Mis cuotas", value: "S/ 1,121 próximos", detail: "Plan de 24 meses sin intereses", action: () => setCalendarioAbierto(true) },
          { icon: FileText, title: "Documentos", value: "4 documentos", detail: "Contratos y constancias listos", action: () => setDocumentosAbiertos(true) },
          { icon: MessageCircle, title: "Seguimiento", value: "Asesora Demo A", detail: "Tu asesora está disponible", action: () => setChatAbierto(true) },
          { icon: Headphones, title: "Asistencia", value: "Disponible 24/7", detail: "Chatbot y asistente de voz de lotes", action: () => setChatAbierto(true) },
        ].map(({ icon: Icon, title, value, detail, action }) => (
          <button type="button" onClick={action} key={title} className="rounded-2xl border border-black/5 bg-white/80 p-5 text-left shadow-[0_14px_40px_-25px_rgba(8,26,49,0.4)] backdrop-blur transition hover:-translate-y-0.5 hover:bg-white">
            <Icon className="h-5 w-5 text-brand-700" />
            <p className="mt-4 text-[12px] font-semibold uppercase tracking-wide text-ink-400">{title}</p>
            <p className="mt-2 font-display text-lg font-semibold text-ink-900">{value}</p>
            <p className="mt-1 text-[12px] text-ink-500">{detail}</p>
          </button>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1fr]">
        <section className="rounded-[2rem] border border-black/5 bg-white/80 p-6 shadow-sm">
          <div className="flex items-center justify-between"><div><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-700">Últimos movimientos</p><h2 className="mt-2 font-display text-xl font-semibold text-ink-900">Tu seguimiento</h2></div><button onClick={() => setChatAbierto(true)} className="text-[11px] font-semibold text-brand-700">Ver todo</button></div>
          <div className="mt-5 space-y-4">
            {[
              ["05 oct", "Asesoría completada", "Tu asesora Demo A confirmó las condiciones de tu reserva.", true],
              ["28 sep", "Documento disponible", "Se agregó la constancia de separación de tu lote.", true],
              ["15 sep", "Reserva confirmada", "Tu lote 24, manzana B, quedó reservado a tu nombre.", true],
            ].map(([fecha, titulo, detalle, done]) => <div key={titulo as string} className="flex gap-3"><div className="mt-0.5"><CheckCircle2 className={`h-4 w-4 ${done ? "text-signal-green" : "text-ink-300"}`} /></div><div className="flex-1"><div className="flex justify-between gap-3"><p className="text-[12px] font-semibold text-ink-800">{titulo}</p><span className="text-[10px] text-ink-400">{fecha}</span></div><p className="mt-1 text-[11px] leading-relaxed text-ink-500">{detalle}</p></div></div>)}
          </div>
        </section>
        <section className="rounded-[2rem] border border-[#d9c99d]/40 bg-[#eee8dc] p-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-800">Atención personalizada</p><h2 className="mt-2 font-display text-xl font-semibold text-ink-900">Estamos contigo en cada paso</h2><p className="mt-2 max-w-md text-[12px] leading-relaxed text-ink-600">Resuelve dudas sobre lotes con el chat o el asistente de voz. Estas conversaciones no se guardan en tu cuenta.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2"><button onClick={() => setChatAbierto(true)} className="flex items-center gap-3 rounded-2xl bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5"><span className="rounded-xl bg-brand-100 p-2 text-brand-700"><MessageCircle className="h-4 w-4" /></span><span><strong className="block text-[12px] text-ink-800">Chat con IA</strong><small className="text-[10px] text-ink-500">Preguntas sobre lotes</small></span></button><button onClick={() => setVozAbierta(true)} className="flex items-center gap-3 rounded-2xl bg-brand-900 p-4 text-left text-white shadow-sm transition hover:-translate-y-0.5"><span className="rounded-xl bg-gold-300 p-2 text-brand-900"><Mic className="h-4 w-4" /></span><span><strong className="block text-[12px]">Asistente de voz</strong><small className="text-[10px] text-brand-200">Habla con tu asistente</small></span></button></div>
          <button onClick={() => setDocumentosAbiertos(true)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-ink-200 bg-white/60 py-3 text-[11px] font-semibold text-ink-700"><FileText className="h-4 w-4" /> Abrir mis documentos</button>
        </section>
      </div>
      </div>
      {documentosAbiertos && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]">
          <section className="w-full max-w-2xl overflow-hidden rounded-[2rem] bg-[#fbfaf7] shadow-2xl">
            <div className="flex items-start justify-between bg-[#11110f] px-6 py-5 text-white sm:px-8">
              <div><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-300">Archivo personal</p><h2 className="mt-2 font-display text-2xl font-semibold">Mis documentos</h2><p className="mt-1 text-[12px] text-white/60">Residencial San Isidro · Lote 24 · Mz. B</p></div>
              <button onClick={() => setDocumentosAbiertos(false)} aria-label="Cerrar documentos" className="rounded-full p-2 text-white/60 transition hover:bg-white/10 hover:text-white"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-2 p-4 sm:p-6">
              {documentos.map((documento) => (
                <div key={documento.nombre} className="flex items-center gap-3 rounded-2xl border border-black/5 bg-white p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f2ead5] text-[#80601e]"><FileText className="h-5 w-5" /></div>
                  <div className="min-w-0 flex-1"><p className="truncate text-[12px] font-semibold text-ink-800">{documento.nombre}</p><p className="mt-1 text-[10px] text-ink-400">{documento.tipo} · {documento.peso} · {documento.fecha}</p></div>
                  <span className={`hidden rounded-full px-2.5 py-1 text-[10px] font-semibold sm:inline-flex ${documento.estado === "Pendiente de firma" ? "bg-[#f7f0dd] text-[#80601e]" : "bg-[#edf5ef] text-[#28734b]"}`}>{documento.estado}</span>
                  <button type="button" title={`Descargar ${documento.nombre}`} onClick={() => window.alert(`Descarga demo: ${documento.nombre}`)} className="rounded-xl border border-black/5 p-2 text-ink-500 transition hover:bg-[#f2ead5] hover:text-[#80601e]"><ArrowDownToLine className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 border-t border-black/5 px-6 py-4 text-[11px] text-ink-500 sm:px-8"><Download className="h-4 w-4 text-[#80601e]" /> Tus documentos se mantienen asociados a tu cuenta.</div>
          </section>
        </div>
      )}
      {calendarioAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]">
          <section className="w-full max-w-lg overflow-hidden rounded-[2rem] bg-[#fbfaf7] shadow-2xl">
            <div className="flex items-start justify-between bg-[#11110f] px-6 py-5 text-white sm:px-8">
              <div><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-300">Plan de pagos</p><h2 className="mt-2 font-display text-2xl font-semibold">Calendario de cuotas</h2><p className="mt-1 text-[12px] text-white/60">Residencial San Isidro · Lote 24 · Mz. B</p></div>
              <button onClick={() => setCalendarioAbierto(false)} aria-label="Cerrar calendario" className="rounded-full p-2 text-white/60 transition hover:bg-white/10 hover:text-white"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-2 p-4 sm:p-6">
              {[["15 nov 2026", "S/ 1,121", "Próxima cuota"], ["15 dic 2026", "S/ 1,121", "Cuota programada"], ["15 ene 2027", "S/ 1,121", "Cuota programada"]].map(([fecha, monto, estado]) => (
                <div key={fecha} className="flex items-center justify-between rounded-2xl border border-black/5 bg-white p-4">
                  <div><p className="text-[12px] font-semibold text-ink-800">{fecha}</p><p className="mt-1 text-[10px] text-ink-400">{estado}</p></div>
                  <strong className="text-[13px] text-brand-700">{monto}</strong>
                </div>
              ))}
            </div>
            <div className="border-t border-black/5 px-6 py-4 text-[11px] text-ink-500 sm:px-8">Plan de 24 meses sin intereses · 23 cuotas pendientes.</div>
          </section>
        </div>
      )}
      <LotesChatSidebar abierto={chatAbierto} onCerrar={() => setChatAbierto(false)} />
      {vozAbierta && <div className="fixed bottom-5 right-5 z-40 w-[min(420px,calc(100vw-2rem))]"><div className="mb-2 flex justify-end"><button onClick={() => setVozAbierta(false)} className="rounded-full bg-brand-900 px-3 py-1 text-[11px] text-white">Cerrar asistente</button></div><VoiceAssistantPanel variant="compact" /></div>}
    </div>
  );
}
