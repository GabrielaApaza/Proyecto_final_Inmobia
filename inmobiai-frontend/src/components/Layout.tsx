import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutGrid,
  Users,
  Building2,
  Target,
  MessagesSquare,
  Radar,
  BarChart3,
  BriefcaseBusiness,
  Calculator,
  Mic,
  Search,
  Bell,
  ChevronDown,
  ChevronRight,
  MoreHorizontal,
  Check,
  LogOut,
  Moon,
  Sun,
  Menu,
} from "lucide-react";
import clsx from "clsx";
import FloatingAssistant from "@/components/assistant/FloatingAssistant";
import LotesChatSidebar from "@/components/assistant/LotesChatSidebar";
import { empresa } from "@/lib/catalogo";
import { fmtHace } from "@/lib/formato";
import { useApi, useApiPost } from "@/lib/hooks/useApi";
import { useAuth } from "@/lib/auth/AuthContext";
import { useTheme } from "@/lib/theme/ThemeContext";

interface NotificacionApi {
  id: number;
  tipo: string;
  titulo: string;
  mensaje: string;
  entidadTipo: string | null;
  entidadId: number | null;
  leida: boolean;
  fecha: string;
}

function destinoNotificacion(n: NotificacionApi): string {
  if (n.entidadTipo === "CLIENTE" && n.entidadId) return `/clientes/${n.entidadId}`;
  if (n.entidadTipo === "PROYECTO") return "/proyectos";
  if (n.entidadTipo === "CONVERSACION") return "/conversaciones";
  return "/";
}

const primaryNav = [
  { to: "/", label: "Dashboard", icon: LayoutGrid, end: true, tone: "bg-gold-300 text-brand-900" },
  { to: "/clientes", label: "Clientes y prospectos", icon: Users, tone: "bg-brand-500/20 text-brand-200" },
  { to: "/proyectos", label: "Proyectos y lotes", icon: Building2, tone: "bg-gold-500/20 text-gold-200" },
  { to: "/conversaciones", label: "Conversaciones", icon: MessagesSquare, tone: "bg-gold-400/20 text-gold-200" },
];

const secondaryNav = [
  { to: "/recomendador", label: "Sugerencias de lotes", icon: Target, tone: "bg-brand-400/20 text-brand-200" },
  { to: "/oportunidades", label: "Oportunidades", icon: Radar, tone: "bg-brand-400/20 text-brand-200" },
  { to: "/simulador-cuotas", label: "Simulador de cuotas", icon: Calculator, tone: "bg-gold-400/20 text-gold-200" },
  { to: "/estadisticas", label: "Estadísticas", icon: BarChart3, tone: "bg-brand-400/20 text-brand-200" },
  { to: "/asesor-virtual", label: "Consultas por voz", icon: Mic, tone: "bg-gold-400/20 text-gold-200" },
];

export default function Layout() {
  const { usuario, cerrarSesion } = useAuth();
  const { theme, alternarTema } = useTheme();
  const [chatLotesAbierto, setChatLotesAbierto] = useState(false);
  const [masAbierto, setMasAbierto] = useState(false);
  const [menuMovil, setMenuMovil] = useState(false);
  const [notificacionesAbiertas, setNotificacionesAbiertas] = useState(false);
  const [empresaAbierta, setEmpresaAbierta] = useState(false);
  const consultaNotificaciones = useApi<NotificacionApi[]>("/api/v1/crm/notificaciones");
  const marcar = useApiPost(["/api/v1/crm/notificaciones"]);
  const notificaciones = (consultaNotificaciones.data ?? []).map((n) => ({
    id: n.id,
    title: n.titulo,
    body: n.mensaje,
    time: fmtHace(n.fecha),
    read: n.leida,
    to: destinoNotificacion(n),
  }));
  const [busqueda, setBusqueda] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const notificationsRef = useRef<HTMLDivElement>(null);
  const companyRef = useRef<HTMLDivElement>(null);
  const secundariaActiva = secondaryNav.some((item) => location.pathname === item.to);
  const pendientes = notificaciones.filter((notificacion) => !notificacion.read).length;
  const resultadosBusqueda = [
    { label: "Clientes y prospectos", hint: "Relaciones comerciales", to: "/clientes" },
    { label: "Proyectos y lotes", hint: "Inventario disponible", to: "/proyectos" },
    { label: "Conversaciones", hint: "Seguimiento comercial", to: "/conversaciones" },
    { label: "Sugerencias de lotes", hint: "Buscar el lote adecuado", to: "/recomendador" },
  ].filter((resultado) => `${resultado.label} ${resultado.hint}`.toLowerCase().includes(busqueda.toLowerCase()));

  useEffect(() => {
    function cerrarMenus(event: MouseEvent) {
      const target = event.target as Node;
      if (!notificationsRef.current?.contains(target)) setNotificacionesAbiertas(false);
      if (!companyRef.current?.contains(target)) setEmpresaAbierta(false);
    }
    document.addEventListener("mousedown", cerrarMenus);
    return () => document.removeEventListener("mousedown", cerrarMenus);
  }, []);

  function marcarTodasLeidas() {
    marcar.mutate({ ruta: "/api/v1/crm/notificaciones/leer-todas" });
  }

  function abrirNotificacion(id: number, destino: string, leida: boolean) {
    if (!leida) marcar.mutate({ ruta: `/api/v1/crm/notificaciones/${id}/leida` });
    setNotificacionesAbiertas(false);
    navigate(destino);
  }

  function renderNavItem(item: (typeof primaryNav)[number] | (typeof secondaryNav)[number]) {
    return (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={() => setMenuMovil(false)}
        end={"end" in item ? item.end : undefined}
        className={({ isActive }) =>
          clsx(
            "group flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] font-medium transition-colors",
            isActive
              ? "bg-gold-300 text-brand-900"
              : "text-brand-100/75 hover:bg-white/[0.08] hover:text-white"
          )
        }
      >
        {({ isActive }) => (
          <>
            <span className={clsx("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", isActive ? "bg-brand-900/10" : item.tone)}>
              <item.icon className="h-[16px] w-[16px] shrink-0" strokeWidth={2} />
            </span>
            <span className="min-w-0 flex-1 leading-snug">{item.label}</span>
          </>
        )}
      </NavLink>
    );
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-ink-50">
      {menuMovil && (
        <button
          type="button"
          aria-label="Cerrar menú"
          onClick={() => setMenuMovil(false)}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}
      <aside
        id="menu-principal"
        className={clsx(
          "fixed inset-y-0 left-0 z-50 flex h-screen w-[248px] shrink-0 flex-col overflow-y-auto border-r border-white/[0.06] bg-[#17191c] text-ink-100 transition-transform duration-200 lg:static lg:translate-x-0",
          menuMovil ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex items-center gap-3 px-6 py-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-gold-300/30 bg-brand-800 shadow-lg shadow-black/10">
            <span className="font-display text-[15px] font-semibold text-gold-300">A</span>
          </div>
          <div className="leading-none">
            <p className="font-display text-[17px] font-bold tracking-wide text-white">InmobIA</p>
            <p className="mt-1 text-[11.5px] text-brand-300">Araca Inmobiliaria</p>
          </div>
        </div>

        <div className="px-6 pb-2 pt-4 text-[11.5px] font-semibold text-brand-300/70">
          Espacio de trabajo
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {(usuario?.rol === "GERENTE" || usuario?.rol === "ADMINISTRADOR") && renderNavItem({ to: "/gerente", label: "Centro gerencial", icon: BriefcaseBusiness, tone: "bg-gold-500/20 text-gold-200" })}
          {primaryNav.map(renderNavItem)}
          <div className="relative pt-1">
            <button
              onClick={() => setMasAbierto((actual) => !actual)}
              className={clsx(
                "group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[13.5px] font-medium transition-colors",
                secundariaActiva || masAbierto
                  ? "bg-white/[0.08] text-white"
                  : "text-brand-100/75 hover:bg-white/[0.08] hover:text-white"
              )}
              aria-expanded={masAbierto}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.08] text-brand-200">
                <MoreHorizontal className="h-4 w-4" strokeWidth={2.2} />
              </span>
              <span className="min-w-0 flex-1">Más herramientas</span>
              <ChevronRight className={clsx("h-3.5 w-3.5 transition-transform", masAbierto && "rotate-90")} />
            </button>
            {masAbierto && (
              <div className="mt-1 space-y-1 rounded-2xl bg-black/10 p-1.5">
                {secondaryNav.map(renderNavItem)}
              </div>
            )}
          </div>
        </nav>

        <div className="border-t border-white/10 px-5 py-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-300 font-display text-[12px] font-bold text-brand-900">
            {(usuario?.nombre ?? "Usuario").split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 leading-tight">
            <p className="truncate text-[13px] font-medium text-white" title={usuario?.nombre}>{usuario?.nombre}</p>
            <p className="truncate text-[12px] text-white/60">{usuario?.rol === "GERENTE" ? "Gerente comercial" : usuario?.rol === "ADMINISTRADOR" ? "Administrador" : "Asesor comercial"}</p>
            </div>
          </div>
        </div>
      </aside>

      <LotesChatSidebar abierto={chatLotesAbierto} onCerrar={() => setChatLotesAbierto(false)} lado="izquierda" />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex h-[68px] shrink-0 items-center justify-between gap-3 border-b border-ink-200 bg-white px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMenuMovil(true)}
            aria-label="Abrir menú"
            aria-controls="menu-principal"
            aria-expanded={menuMovil}
            className="shrink-0 rounded-full p-2 text-ink-500 transition hover:bg-brand-50 hover:text-brand-700 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="relative hidden min-w-0 flex-1 sm:block">
            <div className="flex max-w-xs items-center gap-2 rounded-2xl border border-ink-100 bg-ink-50 px-3.5 py-2 text-ink-400 transition focus-within:border-brand-300 focus-within:bg-white focus-within:ring-4 focus-within:ring-brand-50">
            <Search className="h-4 w-4" strokeWidth={2} />
            <input
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              placeholder="Buscar cliente, proyecto o lote…"
              aria-label="Buscar sección"
              className="w-full min-w-0 bg-transparent text-[14px] text-ink-700 placeholder:text-ink-400 focus:outline-none"
            />
            </div>
            {busqueda && (
              <div className="absolute left-0 top-12 z-50 w-80 overflow-hidden rounded-2xl border border-ink-100 bg-white p-2 shadow-elevated">
                {resultadosBusqueda.length > 0 ? resultadosBusqueda.map((resultado) => (
                  <button
                    key={resultado.to}
                    onClick={() => {
                      navigate(resultado.to);
                      setBusqueda("");
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition hover:bg-brand-50"
                  >
                    <span>
                      <span className="block text-[13px] font-semibold text-ink-800">{resultado.label}</span>
                      <span className="block text-[12px] text-ink-400">{resultado.hint}</span>
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-brand-400" />
                  </button>
                )) : <p className="px-3 py-3 text-[12px] text-ink-400">No encontramos una sección con ese nombre.</p>}
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2 lg:gap-3">
            <button
              onClick={alternarTema}
              title={theme === "light" ? "Activar modo oscuro" : "Activar modo claro"}
              aria-label={theme === "light" ? "Activar modo oscuro" : "Activar modo claro"}
              className="rounded-full p-2 text-ink-400 transition hover:bg-gold-50 hover:text-gold-800"
            >
              {theme === "light" ? <Moon className="h-[18px] w-[18px]" /> : <Sun className="h-[18px] w-[18px]" />}
            </button>
            <button
              onClick={() => setChatLotesAbierto((v) => !v)}
              className={clsx("rounded-full p-2 text-ink-400 transition-colors hover:bg-brand-50 hover:text-brand-700", chatLotesAbierto && "bg-brand-50 text-brand-700")}
              title="Abrir chat de lotes"
            >
              <MessagesSquare className="h-[18px] w-[18px]" strokeWidth={2} />
            </button>
            <div ref={notificationsRef} className="relative">
              <button
                onClick={() => setNotificacionesAbiertas((actual) => !actual)}
                className={clsx("relative rounded-full p-2 text-ink-400 transition hover:bg-brand-50 hover:text-brand-700", notificacionesAbiertas && "bg-brand-50 text-brand-700")}
                aria-label="Abrir notificaciones"
              >
                <Bell className="h-[18px] w-[18px]" strokeWidth={2} />
                {pendientes > 0 && <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-signal-red px-1 text-[11px] font-bold leading-none text-white">{pendientes > 9 ? "9+" : pendientes}</span>}
              </button>
              {notificacionesAbiertas && (
                <div className="absolute right-0 top-12 z-50 w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-elevated">
                  <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
                    <div>
                      <p className="font-display text-[15px] font-bold text-ink-900">Notificaciones</p>
                      <p className="text-[12px] text-ink-400">{pendientes ? `${pendientes} pendientes de revisar` : "Todo al día"}</p>
                    </div>
                    {pendientes > 0 && <button onClick={marcarTodasLeidas} className="text-[12px] font-semibold text-brand-700 hover:text-brand-900">Marcar leídas</button>}
                  </div>
                  <div className="max-h-72 overflow-y-auto p-2">
                    {notificaciones.length > 0 ? notificaciones.map((notificacion) => (
                      <button
                        key={notificacion.id}
                        onClick={() => abrirNotificacion(notificacion.id, notificacion.to, notificacion.read)}
                        className={clsx("flex w-full gap-3 rounded-xl p-3 text-left transition hover:bg-brand-50", !notificacion.read && "bg-gold-50")}
                      >
                        <span className={clsx("mt-1 h-2 w-2 shrink-0 rounded-full", notificacion.read ? "bg-ink-200" : "bg-gold-600")} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-start gap-1.5 text-[12.5px] font-bold text-ink-800"><span className="min-w-0 break-words">{notificacion.title}</span>{notificacion.read && <Check className="mt-0.5 h-3 w-3 shrink-0 text-signal-green" />}</span>
                          <span className="mt-0.5 block text-[11.5px] leading-relaxed text-ink-500">{notificacion.body}</span>
                          <span className="mt-1 block text-[12px] text-ink-400">{notificacion.time}</span>
                        </span>
                      </button>
                    )) : (
                      <p className="px-3 py-6 text-center text-[12px] text-ink-400">{consultaNotificaciones.isLoading ? "Cargando…" : consultaNotificaciones.isError ? "No pudimos cargar las notificaciones." : "No tienes notificaciones."}</p>
                    )}
                  </div>
                </div>
              )}
            </div>
            <div ref={companyRef} className="relative">
              <button onClick={() => setEmpresaAbierta((actual) => !actual)} className={clsx("flex items-center gap-1.5 rounded-full px-2 py-1.5 text-ink-500 transition hover:bg-brand-50 hover:text-ink-700", empresaAbierta && "bg-brand-50 text-brand-700")}>
                <span className="hidden max-w-[160px] truncate text-[13px] font-medium md:inline">{empresa.nombreComercial}</span>
                <ChevronDown className={clsx("h-3.5 w-3.5 transition-transform", empresaAbierta && "rotate-180")} strokeWidth={2} />
              </button>
              {empresaAbierta && (
                <div className="absolute right-0 top-11 z-50 w-56 rounded-2xl border border-ink-100 bg-white p-2 shadow-elevated">
                  <div className="flex items-center gap-2.5 rounded-xl bg-ink-50 px-3 py-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold-300 text-[12px] font-bold text-brand-900">{(usuario?.nombre ?? "Usuario").split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase()}</div>
                    <div className="min-w-0"><p className="truncate text-[12px] font-bold text-ink-800">{usuario?.nombre}</p><p className="text-[11.5px] text-ink-400">{usuario?.rol === "GERENTE" ? "Gerente comercial" : usuario?.rol === "ADMINISTRADOR" ? "Administrador" : "Asesor comercial"}</p></div>
                  </div>
                  <button onClick={() => { cerrarSesion(); navigate("/login"); }} className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-[12px] text-ink-600 hover:bg-brand-50"><LogOut className="h-3.5 w-3.5" /> Cerrar sesión</button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto bg-ink-50 px-4 pb-24 pt-6 sm:px-6 sm:pt-8 lg:px-10">
          <Outlet />
        </main>
      </div>

      <FloatingAssistant />
    </div>
  );
}
