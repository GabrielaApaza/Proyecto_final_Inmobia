import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { empresa } from "@/data/mockData";
import { useAuth, type RolUsuario } from "@/lib/auth/AuthContext";
import { ArrowRight, BriefcaseBusiness, Check, Home, ShieldCheck } from "lucide-react";

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { usuario, iniciarSesion, registrarUsuario } = useAuth();
  const [modo, setModo] = useState<"login" | "registro">("login");
  const [tipoCuenta, setTipoCuenta] = useState<"CLIENTE" | "PERSONAL">("CLIENTE");
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("gerencia.demo@example.invalid");
  const [password, setPassword] = useState("solo-demo-local");
  const [codigoPersonal, setCodigoPersonal] = useState("");
  const [rolPersonal, setRolPersonal] = useState<Exclude<RolUsuario, "CLIENTE">>("ASESOR");
  const [whatsappNumero, setWhatsappNumero] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (searchParams.get("registro") === "cliente") setModo("registro");
  }, [searchParams]);

  useEffect(() => {
    if (usuario) navigate(usuario.rol === "CLIENTE" ? "/mi-portal" : "/", { replace: true });
  }, [navigate, usuario]);

  if (usuario) return null;

  async function enviarFormulario(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const resultado = await (modo === "login"
      ? iniciarSesion(email, password)
      : registrarUsuario({
        nombre,
        email,
        password,
        rol: tipoCuenta === "CLIENTE" ? "CLIENTE" : rolPersonal,
        codigoPersonal,
        whatsappNumero: rolPersonal === "ASESOR" ? whatsappNumero : undefined,
      }));
    if (!resultado.ok) {
      setError(resultado.mensaje ?? "No pudimos completar la operación.");
      return;
    }
    navigate(modo === "registro" && tipoCuenta === "CLIENTE" ? "/mi-portal" : "/");
  }

  return (
    <div className="flex min-h-screen w-full bg-[#f7f4ed]">
      <div className="auth-architecture hidden flex-1 flex-col justify-between p-12 text-white lg:flex">
        <div className="flex items-center gap-2.5"><div className="flex h-9 w-9 items-center justify-center rounded-lg border border-gold-400/40 bg-brand-800"><span className="font-display text-[15px] font-semibold text-gold-300">A</span></div><div className="leading-none"><span className="font-display text-[15px] font-semibold">InmobIA</span><span className="block text-[10.5px] uppercase tracking-wider text-brand-300">Araca Inmobiliaria</span></div></div>
        <div className="relative z-10 max-w-md"><p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-300">Araca · Arequipa</p><p className="mt-5 font-display text-4xl font-semibold leading-[1.15]">Espacios para una vida que sí se siente tuya.</p><p className="mt-5 max-w-sm text-[13.5px] leading-relaxed text-brand-100">Una experiencia privada para descubrir, separar y acompañar tu lote. Y un espacio de trabajo para el equipo que hace posible cada proyecto.</p><div className="mt-10 flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-brand-200"><span className="h-px w-10 bg-gold-300/70" /> Lotes con propósito</div></div>
        <p className="text-[12px] text-brand-300">{empresa.razonSocial} © 2026</p>
      </div>

      <div className="flex flex-1 items-center justify-center bg-[#f7f4ed] p-5 sm:p-10">
        <div className={`w-full rounded-[2rem] border border-white/80 bg-white/85 shadow-[0_24px_80px_-38px_rgba(8,26,49,0.42)] backdrop-blur ${modo === "registro" ? "max-w-2xl p-6 sm:p-9" : "max-w-sm p-7 sm:p-9"}`}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-700">{modo === "registro" ? "Bienvenido a Araca" : "Acceso privado"}</p>
              <h1 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-ink-900">{modo === "login" ? "Inicia sesión" : "Crea tu cuenta"}</h1>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-500">{modo === "login" ? "Accede al espacio que corresponde a tu perfil." : "Un espacio pensado para acompañarte desde el primer contacto."}</p>
            </div>
            {modo === "registro" && <div className="hidden h-11 w-11 items-center justify-center rounded-2xl bg-gold-100 text-gold-800 sm:flex"><Home className="h-5 w-5" strokeWidth={1.7} /></div>}
          </div>

          {modo === "registro" && (
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              <button type="button" onClick={() => setTipoCuenta("CLIENTE")} className={`group relative rounded-2xl border p-4 text-left transition ${tipoCuenta === "CLIENTE" ? "border-brand-500 bg-brand-50 shadow-sm" : "border-ink-100 bg-white hover:border-brand-200"}`}>
                {tipoCuenta === "CLIENTE" && <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-brand-700 text-white"><Check className="h-3 w-3" /></span>}
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tipoCuenta === "CLIENTE" ? "bg-brand-700 text-white" : "bg-ink-100 text-ink-500"}`}><Home className="h-4 w-4" strokeWidth={1.8} /></span>
                <span className="mt-3 block text-[13px] font-semibold text-ink-800">Quiero comprar un lote</span>
                <span className="mt-1 block text-[11px] leading-relaxed text-ink-500">Explora proyectos, cuotas y documentos desde tu espacio.</span>
              </button>
              <button type="button" onClick={() => setTipoCuenta("PERSONAL")} className={`group relative rounded-2xl border p-4 text-left transition ${tipoCuenta === "PERSONAL" ? "border-brand-500 bg-brand-50 shadow-sm" : "border-ink-100 bg-white hover:border-brand-200"}`}>
                {tipoCuenta === "PERSONAL" && <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-brand-700 text-white"><Check className="h-3 w-3" /></span>}
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tipoCuenta === "PERSONAL" ? "bg-brand-700 text-white" : "bg-ink-100 text-ink-500"}`}><BriefcaseBusiness className="h-4 w-4" strokeWidth={1.8} /></span>
                <span className="mt-3 block text-[13px] font-semibold text-ink-800">Soy parte del equipo</span>
                <span className="mt-1 block text-[11px] leading-relaxed text-ink-500">Accede al CRM con una invitación autorizada.</span>
              </button>
            </div>
          )}

          <form className="mt-7 space-y-4" onSubmit={enviarFormulario}>
            {modo === "registro" && <div><label className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">Tu nombre</label><input placeholder="¿Cómo te llamamos?" value={nombre} onChange={(e) => setNombre(e.target.value)} required className="mt-2 w-full rounded-xl border border-ink-100 bg-[#fbfaf7] px-4 py-3 text-[13px] text-ink-900 outline-none transition placeholder:text-ink-300 focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-50" /></div>}
            <div className={modo === "registro" ? "grid gap-4 sm:grid-cols-2" : "space-y-4"}>
              <div><label className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">Correo electrónico</label><input type="email" placeholder="nombre@correo.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-2 w-full rounded-xl border border-ink-100 bg-[#fbfaf7] px-4 py-3 text-[13px] text-ink-900 outline-none transition placeholder:text-ink-300 focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-50" /></div>
              <div><label className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">Contraseña</label><input type="password" placeholder="Mínimo 6 caracteres" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} className="mt-2 w-full rounded-xl border border-ink-100 bg-[#fbfaf7] px-4 py-3 text-[13px] text-ink-900 outline-none transition placeholder:text-ink-300 focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-50" /></div>
            </div>
            {modo === "registro" && tipoCuenta === "PERSONAL" && (
              <div className="grid gap-4 rounded-2xl border border-gold-200 bg-gold-50/60 p-4 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">Rol del equipo</label>
                  <select value={rolPersonal} onChange={(e) => setRolPersonal(e.target.value as Exclude<RolUsuario, "CLIENTE">)} className="mt-2 w-full rounded-xl border border-gold-100 bg-white px-3 py-3 text-[13px] text-ink-900 outline-none">
                    <option value="ASESOR">Asesor</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">Código de invitación</label>
                  <input value={codigoPersonal} onChange={(e) => setCodigoPersonal(e.target.value)} required placeholder="Código autorizado" className="mt-2 w-full rounded-xl border border-gold-100 bg-white px-4 py-3 text-[13px] text-ink-900 outline-none placeholder:text-ink-300 focus:border-brand-400" />
                </div>
                {rolPersonal === "ASESOR" && (
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">WhatsApp del asesor</label>
                    <input
                      type="tel"
                      inputMode="tel"
                      value={whatsappNumero}
                      onChange={(e) => setWhatsappNumero(e.target.value)}
                      required
                      placeholder="+51 999 999 999"
                      className="mt-2 w-full rounded-xl border border-gold-100 bg-white px-4 py-3 text-[13px] text-ink-900 outline-none placeholder:text-ink-300 focus:border-brand-400"
                    />
                    <p className="mt-1.5 text-[11px] text-ink-500">Usa el número con WhatsApp activo y el código de país.</p>
                  </div>
                )}
                <p className="flex items-center gap-2 text-[11px] text-ink-500 sm:col-span-2"><ShieldCheck className="h-4 w-4 text-gold-700" /> El acceso del equipo está protegido y requiere autorización.</p>
              </div>
            )}
            {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-[12px] text-red-700">{error}</p>}
            <button type="submit" className="group flex w-full items-center justify-center gap-2 rounded-xl bg-brand-900 py-3.5 text-[13px] font-semibold text-white shadow-lg shadow-brand-900/15 transition hover:bg-brand-800">{modo === "login" ? "Iniciar sesión" : tipoCuenta === "CLIENTE" ? "Crear mi espacio" : "Solicitar acceso al equipo"}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></button>
          </form>
          <button type="button" onClick={() => { setModo(modo === "login" ? "registro" : "login"); setError(""); }} className="mt-5 w-full text-center text-[12.5px] font-semibold text-brand-700 hover:text-brand-900">{modo === "login" ? "¿No tienes cuenta? Regístrate" : "Ya tengo una cuenta"}</button>
          {modo === "login" && import.meta.env.DEV && <p className="mt-4 text-center text-[11px] text-ink-400">Demo local: gerencia.demo@example.invalid / solo-demo-local</p>}
        </div>
      </div>
    </div>
  );
}
