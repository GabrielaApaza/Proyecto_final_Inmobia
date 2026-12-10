import { createContext, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { BACKEND_URL } from "@/lib/api";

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

const SESSION_KEY = "inmobia.sesion";

const CUENTAS_DEMO: UsuarioSesion[] = [
  {
    nombre: "Gerencia Demo",
    email: "gerencia.demo@example.invalid",
    rol: "GERENTE",
  },
  {
    nombre: "Cliente Demo",
    email: "cliente.demo@example.invalid",
    rol: "CLIENTE",
  },
];

const PASSWORDS_DEMO: Record<string, string> = {
  "gerencia.demo@example.invalid": "solo-demo-local",
  "cliente.demo@example.invalid": "cliente-demo-local",
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(() => {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UsuarioSesion;
    } catch {
      return null;
    }
  });

  async function iniciarSesion(email: string, password: string) {
    const emailNormalizado = email.trim().toLowerCase();
    const cuentaDemo = CUENTAS_DEMO.find(
      (cuenta) => cuenta.email.toLowerCase() === emailNormalizado
    );
    try {
      const response = await fetch(`${BACKEND_URL}/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailNormalizado, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (import.meta.env.DEV && cuentaDemo && PASSWORDS_DEMO[cuentaDemo.email] === password) {
          localStorage.setItem(SESSION_KEY, JSON.stringify(cuentaDemo));
          setUsuario(cuentaDemo);
          return { ok: true };
        }
        return { ok: false, mensaje: data.mensaje ?? "No pudimos iniciar sesión." };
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
      if (import.meta.env.DEV && cuentaDemo && PASSWORDS_DEMO[cuentaDemo.email] === password) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(cuentaDemo));
        setUsuario(cuentaDemo);
        return { ok: true };
      }
      return { ok: false, mensaje: "El servidor no está disponible. Verifica la conexión." };
    }
  }

  async function registrarUsuario(input: Parameters<AuthContextValue["registrarUsuario"]>[0]) {
    const email = input.email.trim().toLowerCase();
    if (!input.nombre.trim() || !email || input.password.length < 6) {
      return { ok: false, mensaje: "Completa los datos y usa una contraseña de al menos 6 caracteres." };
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
      const data = await response.json();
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

  const value = useMemo(() => ({ usuario, iniciarSesion, registrarUsuario, cerrarSesion }), [usuario]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return context;
}
