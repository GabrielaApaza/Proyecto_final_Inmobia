// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuth } from "@/lib/auth/AuthContext";
import Clientes from "./Clientes";

vi.mock("@/lib/auth/AuthContext", () => ({ useAuth: vi.fn() }));
vi.mock("react-router-dom", () => ({ useNavigate: () => vi.fn() }));

const authMock = vi.mocked(useAuth);
const fetchMock = vi.fn();

function usarCuenta(email: string, token?: string) {
  authMock.mockReturnValue({
    usuario: { nombre: "Personal de prueba", email, rol: "GERENTE", token },
    iniciarSesion: async () => ({ ok: true }),
    registrarUsuario: async () => ({ ok: true }),
    cerrarSesion: () => {},
  });
}

function renderizar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={cliente}>
      <Clientes />
    </QueryClientProvider>
  );
}

function respuesta(status: number, cuerpo?: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => {
      if (cuerpo === undefined) throw new Error("sin cuerpo");
      return cuerpo;
    },
  };
}

const cartera = [
  {
    id: 1, nombre: "Ana Torres Benavides", telefono: "+51 951 000 001", email: null, origen: "WHATSAPP",
    presupuesto: 30000, etapa: "VISITA_AGENDADA", scoreIA: 82, nivelScore: "ALTA", explicacionScore: null,
    ultimaInteraccion: new Date().toISOString(), asesor: { nombre: "Rosa Quispe", email: "r@x.pe" },
    proyectoInteres: { nombre: "El Naranjal" },
  },
  {
    id: 2, nombre: "Jorge Salazar Núñez", telefono: "+51 951 000 002", email: null, origen: "REFERIDO",
    presupuesto: null, etapa: "PROSPECTO", scoreIA: 35, nivelScore: "BAJA", explicacionScore: null,
    ultimaInteraccion: null, asesor: null, proyectoInteres: null,
  },
];

describe("cartera de clientes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("muestra la cartera del backend y permite filtrar por nombre", async () => {
    usarCuenta("gerencia@araca.example", "token-valido");
    fetchMock.mockResolvedValue(respuesta(200, cartera));
    renderizar();

    expect(await screen.findByText("Ana Torres Benavides")).toBeTruthy();
    expect(screen.getByText("Jorge Salazar Núñez")).toBeTruthy();
    expect(screen.getByText("2 registros")).toBeTruthy();

    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar en la cartera" }), {
      target: { value: "Jorge" },
    });

    expect(screen.getByText("Jorge Salazar Núñez")).toBeTruthy();
    expect(screen.queryByText("Ana Torres Benavides")).toBeNull();
    expect(screen.getByText("1 registro")).toBeTruthy();
  });

  it("muestra el estado vacío cuando la cartera no tiene registros", async () => {
    usarCuenta("gerencia@araca.example", "token-valido");
    fetchMock.mockResolvedValue(respuesta(200, []));
    renderizar();

    expect(await screen.findByText("La cartera todavía no tiene registros")).toBeTruthy();
  });

  it("explica un error de permisos con un mensaje claro", async () => {
    usarCuenta("asesor@araca.example", "token-sin-permisos");
    fetchMock.mockResolvedValue(respuesta(403));
    renderizar();

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByText("Tu cuenta no tiene permiso para ver esta información.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeTruthy();
  });
});
