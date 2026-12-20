import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { BACKEND_URL } from "@/lib/api";
import { EVENTO_SESION_VENCIDA, SESSION_KEY } from "@/lib/http";

export type RolUsuario = "ADMINISTRADOR" | "GERENTE" | "ASESOR" | "CLIENTE";

export interface UsuarioSesion {
  id?: number;
  nombre: string;
  email: string;
  rol: RolUsuario;
  whatsappNumero?: string;
  token?: string;
}

interface AuthContextValue {
  usuario: UsuarioSesion | null;
  iniciarSesion: (email: string, password: string) => Promise<{ ok: boolean; mensaje?: string }>;
  registrarUsuario: (input: {
    nombre: string;
    email: string;
    password: string;
    rol: RolUsuario;
    codigoPersonal?: string;
    whatsappNumero?: string;
  }) => Promise<{ ok: boolean; mensaje?: string }>;
  cerrarSesion: () => void;
}

/** Devuelve true si el JWT ya venció (o no se puede leer). */
function tokenVencido(token?: string): boolean {
  if (!token) return true;
  try {
    const carga = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))) as { exp?: number };
    return typeof carga.exp === "number" && carga.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(() => {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    try {
      const sesion = JSON.parse(raw) as UsuarioSesion;
      if (tokenVencido(sesion.token)) {
        localStorage.removeItem(SESSION_KEY);
        return null;
      }
      return sesion;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const alVencer = () => {
      localStorage.removeItem(SESSION_KEY);
      setUsuario(null);
    };
    window.addEventListener(EVENTO_SESION_VENCIDA, alVencer);
    return () => window.removeEventListener(EVENTO_SESION_VENCIDA, alVencer);
  }, []);

  async function iniciarSesion(email: string, password: string) {
    const emailNormalizado = email.trim().toLowerCase();
    try {
      const response = await fetch(`${BACKEND_URL}/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailNormalizado, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return { ok: false, mensaje: data.mensaje ?? "Correo o contraseña incorrectos." };
      }
      const sesion: UsuarioSesion = {
        id: data.id,
        nombre: data.nombre,
        email: data.email,
        rol: data.rol,
        whatsappNumero: data.whatsappNumero,
        token: data.token,
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(sesion));
      setUsuario(sesion);
      return { ok: true };
    } catch {
      return { ok: false, mensaje: "El servidor no está disponible. Verifica la conexión." };
    }
  }

  async function registrarUsuario(input: Parameters<AuthContextValue["registrarUsuario"]>[0]) {
    const email = input.email.trim().toLowerCase();
    if (!input.nombre.trim() || !email || input.password.length < 8) {
      return { ok: false, mensaje: "Completa los datos y usa una contraseña de al menos 8 caracteres." };
    }
    try {
      const response = await fetch(`${BACKEND_URL}/api/v1/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: input.nombre.trim(),
          email,
          password: input.password,
          rol: input.rol,
          codigoPersonal: input.codigoPersonal,
          whatsappNumero: input.whatsappNumero,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) return { ok: false, mensaje: data.mensaje ?? "No pudimos crear la cuenta." };
      const sesion: UsuarioSesion = {
        id: data.id,
        nombre: data.nombre,
        email: data.email,
        rol: data.rol,
        whatsappNumero: data.whatsappNumero,
        token: data.token,
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(sesion));
      setUsuario(sesion);
      return { ok: true };
    } catch {
      return { ok: false, mensaje: "El servidor no está disponible. Verifica la conexión." };
    }
  }

  function cerrarSesion() {
    localStorage.removeItem(SESSION_KEY);
    setUsuario(null);
  }

  // Si el token vence con la pestaña abierta, se cierra la sesión en ese momento.
  useEffect(() => {
    if (!usuario?.token) return;
    const carga = (() => {
      try {
        return JSON.parse(atob(usuario.token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))) as { exp?: number };
      } catch {
        return {};
      }
    })();
    if (typeof carga.exp !== "number") return;
    const restante = carga.exp * 1000 - Date.now();
    const temporizador = window.setTimeout(() => window.dispatchEvent(new Event(EVENTO_SESION_VENCIDA)), Math.max(0, Math.min(restante, 2_147_000_000)));
    return () => window.clearTimeout(temporizador);
  }, [usuario?.token]);

  const value = useMemo(() => ({ usuario, iniciarSesion, registrarUsuario, cerrarSesion }), [usuario]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return context;
}
