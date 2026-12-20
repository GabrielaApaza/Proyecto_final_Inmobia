import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import Clientes from "@/pages/Clientes";
import ClienteDetalle from "@/pages/ClienteDetalle";
import Proyectos from "@/pages/Proyectos";
import Recomendador from "@/pages/Recomendador";
import Conversaciones from "@/pages/Conversaciones";
import Oportunidades from "@/pages/Oportunidades";
import Estadisticas from "@/pages/Estadisticas";
import CuotasSimulador from "@/pages/CuotasSimulador";
import Login from "@/pages/Login";
import { AppStateProvider } from "@/lib/state/AppStateContext";
import { AuthProvider, useAuth } from "@/lib/auth/AuthContext";
import { ThemeProvider } from "@/lib/theme/ThemeContext";
import ClientePortal from "@/pages/ClientePortal";
import Gerente from "@/pages/Gerente";
import AsesorVirtual from "@/pages/AsesorVirtual";

function ProtectedLayout() {
  const { usuario } = useAuth();
  if (!usuario) return <Navigate to="/login" replace />;
  if (usuario.rol === "CLIENTE") return <Navigate to="/mi-portal" replace />;
  return <Layout />;
}

function ProtectedClientPortal() {
  const { usuario } = useAuth();
  if (!usuario) return <Navigate to="/login" replace />;
  if (usuario.rol !== "CLIENTE") return <PortalClienteNoDisponible />;
  return <ClientePortal />;
}

function PortalClienteNoDisponible() {
  const navigate = useNavigate();
  const { usuario, cerrarSesion } = useAuth();

  function abrirCuentaCliente() {
    cerrarSesion();
    navigate("/login?registro=cliente", { replace: true });
  }

  return (
    <div className="portal-shell flex min-h-screen items-center justify-center px-6 py-10">
      <div className="w-full max-w-lg rounded-[2rem] border border-black/5 bg-white p-8 text-center shadow-[0_24px_70px_-35px_rgba(8,26,49,0.45)] sm:p-10">
        <p className="text-[11.5px] font-semibold text-[#80601e]">Portal del cliente</p>
        <h1 className="mt-3 font-display text-2xl font-semibold text-ink-900">Esta es una cuenta del equipo</h1>
        <p className="mx-auto mt-3 max-w-sm text-[13px] leading-relaxed text-ink-500">
          La sesión del CRM se mantiene intacta. Para consultar el portal debes entrar con una cuenta de cliente.
        </p>
        <div className="mt-6 rounded-2xl bg-[#f7f0dd] px-4 py-3 text-left text-[12px] leading-relaxed text-[#614617]">
          <strong>Sesión actual:</strong> {usuario?.nombre} · {usuario?.rol}
        </div>
        <button onClick={abrirCuentaCliente} className="mt-6 w-full rounded-xl bg-[#11110f] py-3.5 text-[13px] font-semibold text-white transition hover:bg-[#292923]">
          Entrar con una cuenta cliente
        </button>
        <button onClick={() => navigate("/", { replace: true })} className="mt-3 w-full rounded-xl border border-black/10 py-3 text-[12px] font-semibold text-ink-600 transition hover:bg-ink-50">
          Volver al espacio de trabajo
        </button>
      </div>
    </div>
  );
}

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false } },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <ThemeProvider>
        <AppStateProvider>
          <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/mi-portal" element={<ProtectedClientPortal />} />
          <Route element={<ProtectedLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/clientes" element={<Clientes />} />
            <Route path="/clientes/:id" element={<ClienteDetalle />} />
            <Route path="/proyectos" element={<Proyectos />} />
            <Route path="/recomendador" element={<Recomendador />} />
            <Route path="/conversaciones" element={<Conversaciones />} />
            <Route path="/oportunidades" element={<Oportunidades />} />
            <Route path="/simulador-cuotas" element={<CuotasSimulador />} />
            <Route path="/estadisticas" element={<Estadisticas />} />
            <Route path="/ia" element={<Navigate to="/estadisticas" replace />} />
            <Route path="/asesor-virtual" element={<AsesorVirtual />} />
            <Route path="/gerente" element={<Gerente />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
          </BrowserRouter>
        </AppStateProvider>
      </ThemeProvider>
    </AuthProvider>
    </QueryClientProvider>
  );
}
