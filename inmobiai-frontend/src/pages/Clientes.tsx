import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Panel, PageHeader, ScoreBar, StageBadge, ScoreBadge, fmtMoney } from "@/components/ui";
import { useAuth } from "@/lib/auth/AuthContext";
import { BACKEND_URL } from "@/lib/api";

interface ClienteApi {
  id: number;
  nombre: string;
  telefono: string;
  presupuesto: number | null;
  etapa: "PROSPECTO" | "CONTACTADO" | "VISITA_AGENDADA" | "RESERVA" | "CLIENTE";
  scoreIA: number | null;
  nivelScore: "ALTA" | "MEDIA" | "BAJA" | null;
  ultimaInteraccion: string | null;
  asesor: { nombre: string } | null;
  proyectoInteres: { nombre: string } | null;
}

const etapaLabel: Record<ClienteApi["etapa"], string> = {
  PROSPECTO: "Prospecto",
  CONTACTADO: "Contactado",
  VISITA_AGENDADA: "Visita agendada",
  RESERVA: "Reserva",
  CLIENTE: "Cliente",
};

const etapas = ["Todos", "Prospecto", "Contactado", "Visita agendada", "Reserva", "Cliente"] as const;

export default function Clientes() {
  const [filtro, setFiltro] = useState<(typeof etapas)[number]>("Todos");
  const [clientes, setClientes] = useState<ClienteApi[]>([]);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);
  const navigate = useNavigate();
  const { usuario } = useAuth();

  useEffect(() => {
    if (!usuario?.token) {
      setCargando(false);
      setError("Inicia sesión para consultar el CRM.");
      return;
    }
    fetch(`${BACKEND_URL}/api/v1/clientes`, {
      headers: { Authorization: `Bearer ${usuario.token}` },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("No se pudo cargar la cartera.");
        return response.json() as Promise<ClienteApi[]>;
      })
      .then(setClientes)
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargando(false));
  }, [usuario?.token]);

  const visibles = clientes
    .filter((c) => filtro === "Todos" || etapaLabel[c.etapa] === filtro)
    .sort((a, b) => (b.scoreIA ?? 0) - (a.scoreIA ?? 0));

  return (
    <div className="space-y-7">
      <PageHeader eyebrow="Relaciones" title="Clientes y prospectos" subtitle="Una vista clara de las personas que están más cerca de decidir." />

      {cargando && <Panel>Consultando la cartera...</Panel>}
      {error && <Panel className="border-red-200 bg-red-50 text-red-700">{error}</Panel>}

      <div className="flex gap-2">
        {etapas.map((e) => (
          <button
            key={e}
            onClick={() => setFiltro(e)}
            className={`rounded-full px-3.5 py-2 text-[12px] font-semibold transition-colors ${
              filtro === e
                ? "bg-brand-700 text-white"
                : "border border-ink-100 bg-white text-ink-500 hover:border-ink-200"
            }`}
          >
            {e}
          </button>
        ))}
      </div>

      <Panel padded={false}>
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="border-b border-ink-100 bg-ink-50/70 text-ink-400">
              <th className="px-5 py-3 font-medium">Cliente</th>
              <th className="px-5 py-3 font-medium">Proyecto de interés</th>
              <th className="px-5 py-3 font-medium">Presupuesto</th>
              <th className="px-5 py-3 font-medium">Etapa</th>
              <th className="px-5 py-3 font-medium">Score IA</th>
              <th className="px-5 py-3 font-medium">Asesor</th>
              <th className="px-5 py-3 font-medium">Última interacción</th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((c) => (
              <tr
                key={c.id}
                onClick={() => navigate(`/clientes/${c.id}`)}
                className="cursor-pointer border-t border-ink-100 hover:bg-ink-50"
              >
                <td className="px-5 py-3">
                  <p className="font-medium text-ink-900">{c.nombre}</p>
                  <p className="text-[12px] text-ink-400">{c.telefono}</p>
                </td>
                <td className="px-5 py-3 text-ink-600">{c.proyectoInteres?.nombre ?? "Sin proyecto"}</td>
                <td className="px-5 py-3 text-ink-600">{c.presupuesto == null ? "Sin presupuesto" : fmtMoney(c.presupuesto)}</td>
                <td className="px-5 py-3">
                  <StageBadge stage={etapaLabel[c.etapa]} />
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2">
                    <ScoreBar value={c.scoreIA ?? 0} />
                    <ScoreBadge level={(c.nivelScore ?? "BAJA") === "ALTA" ? "Alta" : (c.nivelScore ?? "BAJA") === "MEDIA" ? "Media" : "Baja"} />
                  </div>
                </td>
                <td className="px-5 py-3 text-ink-600">{c.asesor?.nombre ?? "Sin asignar"}</td>
                <td className="px-5 py-3 text-ink-400">{c.ultimaInteraccion ? new Date(c.ultimaInteraccion).toLocaleString("es-PE") : "Sin actividad"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
