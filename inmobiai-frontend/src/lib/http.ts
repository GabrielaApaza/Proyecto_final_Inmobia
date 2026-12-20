import { BACKEND_URL } from "@/lib/api";

export const SESSION_KEY = "inmobia.sesion";
export const EVENTO_SESION_VENCIDA = "inmobia:sesion-vencida";

export class ErrorApi extends Error {
  status: number;
  constructor(status: number, mensaje: string) {
    super(mensaje);
    this.status = status;
  }
}

function tokenActual(): string | undefined {
  try {
    return (JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null") as { token?: string } | null)?.token;
  } catch {
    return undefined;
  }
}

const MENSAJES: Record<number, string> = {
  401: "Tu sesión venció. Vuelve a iniciar sesión.",
  403: "Tu cuenta no tiene permiso para ver esta información.",
  404: "No encontramos lo que buscas.",
};

/**
 * Llama al backend con el token de la sesión. Si responde 401, avisa a la app
 * (AuthContext cierra la sesión) en lugar de dejar la pantalla con un error mudo.
 */
export async function apiFetch<T>(ruta: string, init: RequestInit = {}): Promise<T> {
  const token = tokenActual();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  let respuesta: Response;
  try {
    respuesta = await fetch(`${BACKEND_URL}${ruta}`, { ...init, headers });
  } catch {
    throw new ErrorApi(0, "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.");
  }
  if (respuesta.status === 401 && token) {
    window.dispatchEvent(new Event(EVENTO_SESION_VENCIDA));
  }
  if (!respuesta.ok) {
    let mensaje = MENSAJES[respuesta.status] ?? "No pudimos cargar la información. Inténtalo de nuevo.";
    try {
      const cuerpo = (await respuesta.json()) as { mensaje?: string };
      if (cuerpo?.mensaje) mensaje = cuerpo.mensaje;
    } catch {
      // Respuesta sin cuerpo JSON: se usa el mensaje genérico.
    }
    throw new ErrorApi(respuesta.status, mensaje);
  }
  if (respuesta.status === 204) return undefined as T;
  return (await respuesta.json()) as T;
}
