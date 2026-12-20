import { useState } from "react";
import { ArrowUpRight, CalendarDays, CheckCircle2, ChevronRight, Clock3, FileText, Headphones, LogOut, MessageCircle, Mic, Wallet, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth/AuthContext";
import { useApi } from "@/lib/hooks/useApi";
import { empresa } from "@/lib/catalogo";
import { fmtFecha, fmtSoles } from "@/lib/formato";
import { EstadoConsulta } from "@/components/ui";
import VoiceAssistantPanel from "@/components/assistant/VoiceAssistantPanel";
import LotesChatSidebar from "@/components/assistant/LotesChatSidebar";

interface Cuota {
  numero: number;
  venceEl: string;
  monto: number;
  pagado: number;
  estado: "PENDIENTE" | "PARCIAL" | "PAGADA" | "VENCIDA" | "ANULADA";
}

interface MiCuenta {
  vinculado: boolean;
  nombre?: string;
  etapa?: string;
  proyecto?: string | null;
  ubicacion?: string | null;
  asesor?: string | null;
  asesorWhatsapp?: string | null;
  lote?: string | null;
  manzana?: string | null;
  areaM2?: number | null;
  precioLista?: number | null;
  plan?: {
    montoTotal: number;
    cuotaInicial: number;
    numeroCuotas: number;
    tasaAnual: number;
    pagado: number;
    cuotas: Cuota[];
  };
  documentos?: { id: number; nombre: string; tipo: string; bytes: number | null; estado: string; fecha: string }[];
  movimientos?: { tipo: string; resumen: string; fecha: string }[];
}

const ESTADO_DOCUMENTO: Record<string, { texto: string; clase: string }> = {
  VERIFICADO: { texto: "Verificado", clase: "bg-[#edf5ef] text-[#28734b]" },
  PENDIENTE: { texto: "En revisión", clase: "bg-[#f7f0dd] text-[#80601e]" },
  RECHAZADO: { texto: "Requiere corrección", clase: "bg-red-50 text-red-700" },
  VENCIDO: { texto: "Vencido", clase: "bg-red-50 text-red-700" },
};

const TITULO_MOVIMIENTO: Record<string, string> = {
  VISITA: "Visita al proyecto",
  LLAMADA: "Llamada con tu asesor",
  REUNION: "Reunión",
  WHATSAPP: "Mensaje de tu asesor",
};

function fmtPeso(bytes: number | null) {
  if (!bytes) return "";
  return bytes >= 1_048_576 ? `${(bytes / 1_048_576).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

function diasHasta(fecha: string) {
  const objetivo = new Date(`${fecha}T00:00:00`);
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  return Math.round((objetivo.getTime() - hoy.getTime()) / 86_400_000);
}

function Modal({ titulo, etiqueta, subtitulo, onCerrar, children, pie }: {
  titulo: string;
  etiqueta: string;
  subtitulo?: string;
  onCerrar: () => void;
  children: React.ReactNode;
  pie?: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4" role="dialog" aria-modal="true" aria-label={titulo} onClick={onCerrar}>
      <section className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[2rem] bg-[#fbfaf7] shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 bg-[#11110f] px-6 py-5 text-white sm:px-8">
          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-gold-300">{etiqueta}</p>
            <h2 className="mt-2 font-display text-2xl font-semibold">{titulo}</h2>
            {subtitulo && <p className="mt-1 text-[12.5px] text-white/70">{subtitulo}</p>}
          </div>
          <button onClick={onCerrar} aria-label={`Cerrar ${titulo.toLowerCase()}`} className="shrink-0 rounded-full p-2 text-white/70 transition hover:bg-white/10 hover:text-white"><X className="h-5 w-5" /></button>
        </div>
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4 sm:p-6">{children}</div>
        {pie && <div className="border-t border-black/5 px-6 py-4 text-[12.5px] text-ink-600 sm:px-8">{pie}</div>}
      </section>
    </div>
  );
}

export default function ClientePortal() {
  const { usuario, cerrarSesion } = useAuth();
  const navigate = useNavigate();
  const nombre = usuario?.nombre.split(" ")[0] ?? "";
  const [chatAbierto, setChatAbierto] = useState(false);
  const [vozAbierta, setVozAbierta] = useState(false);
  const [documentosAbiertos, setDocumentosAbiertos] = useState(false);
  const [calendarioAbierto, setCalendarioAbierto] = useState(false);
  const consulta = useApi<MiCuenta>("/api/v1/portal/mi-cuenta");
  const cuenta = consulta.data;

  const plan = cuenta?.plan;
  const cuotas = plan?.cuotas ?? [];
  const proxima = cuotas.find((c) => c.estado !== "PAGADA" && c.estado !== "ANULADA");
  const pendientes = cuotas.filter((c) => c.estado !== "PAGADA" && c.estado !== "ANULADA").length;
  const pctPagado = plan ? Math.min(100, Math.round((Number(plan.pagado) / Number(plan.montoTotal)) * 100)) : 0;
  const ubicacionLote = cuenta?.lote ? `Lote ${cuenta.lote} · Manzana ${cuenta.manzana}` : "";
  const subtitulo = [cuenta?.proyecto, ubicacionLote].filter(Boolean).join(" · ");
  const documentos = cuenta?.documentos ?? [];
  const movimientos = cuenta?.movimientos ?? [];
  const whatsappAsesor = (cuenta?.asesorWhatsapp || empresa.whatsapp).replace(/\D/g, "");

  function salir() {
    cerrarSesion();
    navigate("/login", { replace: true });
  }

  return (
    <div className="portal-shell min-h-screen px-4 py-6 sm:px-6 sm:py-8 lg:px-12">
      <div className="mx-auto max-w-6xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="font-display text-[15px] font-semibold text-ink-800">{empresa.nombreComercial}</p>
          <button onClick={salir} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-medium text-ink-600 transition hover:bg-black/5">
            <LogOut className="h-3.5 w-3.5" /> Cerrar sesión
          </button>
        </div>

        <div className="overflow-hidden rounded-[2rem] bg-brand-900 p-7 text-white shadow-elevated sm:p-10">
          <p className="text-[13px] font-semibold text-gold-300">Tu espacio Araca</p>
          <h1 className="mt-3 font-display text-[34px] font-semibold leading-tight sm:text-5xl">Hola{nombre ? `, ${nombre}` : ""}</h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-brand-100 sm:text-[16px]">
            Aquí puedes revisar tu lote, tus cuotas, tus documentos y hablar con tu asesor.
          </p>
        </div>

        {!cuenta ? (
          <div className="mt-6 rounded-[2rem] border border-black/5 bg-white p-6">
            <EstadoConsulta cargando={consulta.isLoading} error={consulta.error} onReintentar={() => consulta.refetch()} />
          </div>
        ) : !cuenta.vinculado ? (
          <div className="mt-6 rounded-[2rem] border border-black/5 bg-white p-6 sm:p-8">
            <h2 className="font-display text-xl font-semibold text-ink-900">Todavía no vemos una compra a tu nombre</h2>
            <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-ink-600">
              Cuando separes un lote, tu asesor vinculará tu cuenta y aquí verás tu plan de pagos y tus documentos.
              Mientras tanto, puedes consultar proyectos, precios y visitas.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button onClick={() => setChatAbierto(true)} className="inline-flex items-center gap-2 rounded-xl bg-brand-900 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-brand-800">
                <MessageCircle className="h-4 w-4" /> Consultar por mensaje
              </button>
              <a href={`https://wa.me/${empresa.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-ink-200 px-4 py-2.5 text-[13px] font-semibold text-ink-700 hover:bg-ink-50">
                Escribir por WhatsApp
              </a>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
              <section className="overflow-hidden rounded-[2rem] border border-black/5 bg-white p-6 shadow-[0_18px_55px_-30px_rgba(8,26,49,0.32)] sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-gold-700">Tu inversión</p>
                    <h2 className="mt-2 font-display text-[28px] font-semibold leading-tight text-ink-900">{cuenta.proyecto ?? "Proyecto por asignar"}</h2>
                    <p className="mt-1 text-[14px] text-ink-600">{[ubicacionLote, cuenta.ubicacion].filter(Boolean).join(" · ")}</p>
                  </div>
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-[#f2ead5] px-3 py-1 text-[12px] font-semibold text-[#80601e]">
                    {cuenta.etapa === "CLIENTE" ? "Compra confirmada" : cuenta.etapa === "RESERVA" ? "Reserva confirmada" : "En proceso"}
                  </span>
                </div>
                <div className="mt-7 grid gap-5 sm:grid-cols-[1fr_1.1fr]">
                  <div className="flex min-h-40 flex-col justify-between rounded-2xl bg-[#11110f] p-5 text-white">
                    <div>
                      <p className="text-[12px] text-gold-300">Área del lote</p>
                      <p className="mt-3 font-display text-4xl font-semibold">{cuenta.areaM2 ? Math.round(cuenta.areaM2) : "–"} <span className="text-lg text-brand-200">m²</span></p>
                    </div>
                    <p className="mt-6 text-[13px] text-brand-100">{cuenta.asesor ? `Tu asesor: ${cuenta.asesor}` : "Asesor por asignar"}</p>
                  </div>
                  <div className="space-y-4">
                    {plan ? (
                      <>
                        <div>
                          <div className="flex justify-between gap-3 text-[14px]"><span className="text-ink-600">Pagado hasta hoy</span><strong className="tabular-nums text-ink-800">{fmtSoles(plan.pagado)}</strong></div>
                          <div className="mt-2 h-2 rounded-full bg-ink-100" role="progressbar" aria-valuenow={pctPagado} aria-valuemin={0} aria-valuemax={100} aria-label="Avance de pago">
                            <div className="h-2 rounded-full bg-gold-500" style={{ width: `${pctPagado}%` }} />
                          </div>
                          <p className="mt-1 text-[12px] text-ink-500">{pctPagado} % del total</p>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="rounded-xl bg-ink-50 p-3"><p className="text-[12px] text-ink-500">Precio del lote</p><p className="mt-1 text-[14px] font-semibold tabular-nums text-ink-800">{fmtSoles(plan.montoTotal)}</p></div>
                          <div className="rounded-xl bg-ink-50 p-3"><p className="text-[12px] text-ink-500">Plan</p><p className="mt-1 text-[14px] font-semibold text-ink-800">{plan.numeroCuotas} meses{Number(plan.tasaAnual) === 0 ? " sin intereses" : ""}</p></div>
                        </div>
                      </>
                    ) : (
                      <p className="text-[14px] leading-relaxed text-ink-600">Tu asesor está preparando tu plan de pagos.</p>
                    )}
                    <button onClick={() => setChatAbierto(true)} className="flex items-center gap-2 text-[13px] font-semibold text-brand-700 hover:text-brand-900">Consultar sobre mi lote <ArrowUpRight className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              </section>

              <section className="rounded-[2rem] bg-[#11110f] p-6 text-white shadow-[0_18px_55px_-30px_rgba(8,26,49,0.45)]">
                <p className="text-[12px] font-semibold text-gold-300">Tu próxima fecha</p>
                {proxima ? (
                  <>
                    <div className="mt-5 flex items-center gap-3">
                      <div className="shrink-0 rounded-2xl bg-gold-300 p-3 text-brand-900"><CalendarDays className="h-5 w-5" /></div>
                      <div><p className="font-display text-2xl font-semibold">{fmtFecha(proxima.venceEl)}</p><p className="text-[12.5px] text-brand-200">Cuota {proxima.numero} de {plan?.numeroCuotas}</p></div>
                    </div>
                    <div className="mt-6 border-t border-white/10 pt-5">
                      <div className="flex items-center justify-between gap-3"><span className="text-[12.5px] text-brand-200">Monto</span><strong className="text-lg tabular-nums">{fmtSoles(proxima.monto, 2)}</strong></div>
                      <p className="mt-3 flex items-center gap-2 text-[12.5px] text-brand-200">
                        <Clock3 className="h-3.5 w-3.5" />
                        {(() => {
                          const dias = diasHasta(proxima.venceEl);
                          return dias > 1 ? `Faltan ${dias} días` : dias === 1 ? "Vence mañana" : dias === 0 ? "Vence hoy" : `Venció hace ${-dias} días`;
                        })()}
                      </p>
                    </div>
                  </>
                ) : (
                  <p className="mt-5 text-[14px] leading-relaxed text-brand-100">{plan ? "Completaste todas tus cuotas. ¡Felicitaciones!" : "Aún no tienes cuotas programadas."}</p>
                )}
                {plan && (
                  <button onClick={() => setCalendarioAbierto(true)} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 py-3 text-[13px] font-semibold transition hover:bg-white/20">
                    Ver calendario de pagos <ChevronRight className="h-4 w-4" />
                  </button>
                )}
              </section>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { icon: Wallet, title: "Mis cuotas", value: plan ? `${pendientes} pendientes` : "Sin plan", detail: plan ? `Plan de ${plan.numeroCuotas} meses` : "Tu asesor lo preparará", action: () => plan && setCalendarioAbierto(true) },
                { icon: FileText, title: "Documentos", value: documentos.length === 1 ? "1 documento" : `${documentos.length} documentos`, detail: "Contratos, planos y constancias", action: () => setDocumentosAbiertos(true) },
                { icon: MessageCircle, title: "Tu asesor", value: cuenta.asesor ?? "Por asignar", detail: "Escríbele por WhatsApp", action: () => window.open(`https://wa.me/${whatsappAsesor}`, "_blank", "noopener") },
                { icon: Headphones, title: "Consultas", value: "Texto o voz", detail: "Precios, visitas y formas de pago", action: () => setChatAbierto(true) },
              ].map(({ icon: Icon, title, value, detail, action }) => (
                <button type="button" onClick={action} key={title} className="min-w-0 rounded-2xl border border-black/5 bg-white/80 p-5 text-left shadow-[0_14px_40px_-25px_rgba(8,26,49,0.4)] transition hover:bg-white">
                  <Icon className="h-5 w-5 text-brand-700" />
                  <p className="mt-4 text-[12.5px] font-semibold text-ink-500">{title}</p>
                  <p className="mt-2 break-words font-display text-lg font-semibold leading-snug text-ink-900">{value}</p>
                  <p className="mt-1 text-[12.5px] text-ink-500">{detail}</p>
                </button>
              ))}
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <section className="rounded-[2rem] border border-black/5 bg-white/80 p-6 shadow-sm">
                <p className="text-[12px] font-semibold text-gold-700">Últimos movimientos</p>
                <h2 className="mt-2 font-display text-xl font-semibold text-ink-900">Tu seguimiento</h2>
                <div className="mt-5 space-y-4">
                  {movimientos.length === 0 && <p className="text-[13px] text-ink-500">Aún no hay movimientos registrados.</p>}
                  {movimientos.map((m) => (
                    <div key={`${m.fecha}-${m.tipo}`} className="flex gap-3">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-signal-green" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap justify-between gap-x-3"><p className="text-[13px] font-semibold text-ink-800">{TITULO_MOVIMIENTO[m.tipo] ?? "Actualización"}</p><span className="text-[12px] text-ink-500">{fmtFecha(m.fecha)}</span></div>
                        <p className="mt-1 text-[13px] leading-relaxed text-ink-600">{m.resumen}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
              <section className="rounded-[2rem] border border-[#d9c99d]/40 bg-[#eee8dc] p-6">
                <p className="text-[12px] font-semibold text-gold-800">¿Tienes dudas?</p>
                <h2 className="mt-2 font-display text-xl font-semibold text-ink-900">Consulta sobre tu lote</h2>
                <p className="mt-2 max-w-md text-[13px] leading-relaxed text-ink-600">Escribe o pregunta por voz. La conversación no se guarda en tu cuenta.</p>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <button onClick={() => setChatAbierto(true)} className="flex items-center gap-3 rounded-2xl bg-white p-4 text-left shadow-sm transition hover:shadow-md">
                    <span className="shrink-0 rounded-xl bg-brand-100 p-2 text-brand-700"><MessageCircle className="h-4 w-4" /></span>
                    <span className="min-w-0"><strong className="block text-[13px] text-ink-800">Consultar por mensaje</strong><small className="text-[12px] text-ink-500">Preguntas sobre lotes</small></span>
                  </button>
                  <button onClick={() => setVozAbierta(true)} className="flex items-center gap-3 rounded-2xl bg-brand-900 p-4 text-left text-white shadow-sm transition hover:bg-brand-800">
                    <span className="shrink-0 rounded-xl bg-gold-300 p-2 text-brand-900"><Mic className="h-4 w-4" /></span>
                    <span className="min-w-0"><strong className="block text-[13px]">Consultar por voz</strong><small className="text-[12px] text-brand-200">Proyectos, precios y visitas</small></span>
                  </button>
                </div>
                <button onClick={() => setDocumentosAbiertos(true)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-ink-200 bg-white/60 py-3 text-[13px] font-semibold text-ink-700 hover:bg-white">
                  <FileText className="h-4 w-4" /> Abrir mis documentos
                </button>
              </section>
            </div>
          </>
        )}
      </div>

      {documentosAbiertos && (
        <Modal
          titulo="Mis documentos"
          etiqueta="Archivo personal"
          subtitulo={subtitulo}
          onCerrar={() => setDocumentosAbiertos(false)}
          pie="Para recibir una copia firmada, pídela a tu asesor por WhatsApp."
        >
          {documentos.length === 0 && <p className="py-6 text-center text-[13px] text-ink-500">Todavía no hay documentos en tu archivo.</p>}
          {documentos.map((d) => {
            const estado = ESTADO_DOCUMENTO[d.estado] ?? { texto: d.estado, clase: "bg-ink-50 text-ink-600" };
            return (
              <div key={d.id} className="flex items-center gap-3 rounded-2xl border border-black/5 bg-white p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f2ead5] text-[#80601e]"><FileText className="h-5 w-5" /></div>
                <div className="min-w-0 flex-1">
                  <p className="break-words text-[13px] font-semibold text-ink-800">{d.nombre}</p>
                  <p className="mt-1 text-[12px] text-ink-500">{["PDF", fmtPeso(d.bytes), fmtFecha(d.fecha)].filter(Boolean).join(" · ")}</p>
                </div>
                <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-semibold ${estado.clase}`}>{estado.texto}</span>
              </div>
            );
          })}
        </Modal>
      )}

      {calendarioAbierto && plan && (
        <Modal
          titulo="Calendario de cuotas"
          etiqueta="Plan de pagos"
          subtitulo={subtitulo}
          onCerrar={() => setCalendarioAbierto(false)}
          pie={`Plan de ${plan.numeroCuotas} meses · inicial de ${fmtSoles(plan.cuotaInicial)} · ${pendientes === 1 ? "1 cuota pendiente" : `${pendientes} cuotas pendientes`}.`}
        >
          {cuotas.map((c) => (
            <div key={c.numero} className="flex items-center justify-between gap-3 rounded-2xl border border-black/5 bg-white p-4">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-ink-800">Cuota {c.numero} · {fmtFecha(c.venceEl)}</p>
                <p className="mt-1 text-[12px] text-ink-500">{c.estado === "PAGADA" ? "Pagada" : c.estado === "VENCIDA" ? "Vencida" : c === proxima ? "Próxima cuota" : "Programada"}</p>
              </div>
              <strong className={`shrink-0 text-[14px] tabular-nums ${c.estado === "PAGADA" ? "text-signal-green" : "text-brand-700"}`}>{fmtSoles(c.monto, 2)}</strong>
            </div>
          ))}
        </Modal>
      )}

      <LotesChatSidebar abierto={chatAbierto} onCerrar={() => setChatAbierto(false)} lado="derecha" />
      {vozAbierta && (
        <div className="fixed bottom-4 right-4 z-40 w-[min(420px,calc(100vw-2rem))]">
          <div className="mb-2 flex justify-end">
            <button onClick={() => setVozAbierta(false)} className="rounded-full bg-brand-900 px-3 py-1.5 text-[12.5px] font-medium text-white">Cerrar asistente</button>
          </div>
          <VoiceAssistantPanel variant="compact" />
        </div>
      )}
    </div>
  );
}
