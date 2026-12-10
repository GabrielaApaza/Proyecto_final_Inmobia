import { createContext, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { calcularScore } from "@/lib/assistant/scoring";
import type { ScoreLevel } from "@/data/mockData";

export interface LeadSesion {
  id: string;
  nombre: string;
  telefono: string;
  proyecto: string;
  score: number;
  nivel: ScoreLevel;
  creadoEn: Date;
}

export interface VisitaSesion {
  id: string;
  nombre: string;
  telefono: string;
  proyecto: string;
  dia: string;
  creadaEn: Date;
}

interface AppStateValue {
  leads: LeadSesion[];
  visitas: VisitaSesion[];
  interaccionesAsistente: number;
  registrarInteraccion: () => void;
  crearProspecto: (input: { nombre: string; telefono: string; proyecto: string }) => LeadSesion;
  agendarVisita: (input: { nombre: string; telefono: string; proyecto: string; dia: string }) => VisitaSesion;
}

const AppStateContext = createContext<AppStateValue | null>(null);

let contadorId = 1;

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [leads, setLeads] = useState<LeadSesion[]>([]);
  const [visitas, setVisitas] = useState<VisitaSesion[]>([]);
  const [interaccionesAsistente, setInteracciones] = useState(0);

  const registrarInteraccion = () => setInteracciones((n) => n + 1);

  const crearProspecto: AppStateValue["crearProspecto"] = ({ nombre, telefono, proyecto }) => {
    const resultado = calcularScore({
      origen: "Asesor virtual",
      etapa: "Prospecto",
      numeroInteracciones: 1,
      diasSinContacto: 0,
    });
    const lead: LeadSesion = {
      id: `SES-${contadorId++}`,
      nombre,
      telefono,
      proyecto,
      score: resultado.score,
      nivel: resultado.nivel,
      creadoEn: new Date(),
    };
    setLeads((prev) => {
      const yaExiste = prev.some((l) => l.telefono === telefono);
      return yaExiste ? prev : [lead, ...prev];
    });
    return lead;
  };

  const agendarVisita: AppStateValue["agendarVisita"] = ({ nombre, telefono, proyecto, dia }) => {
    const visita: VisitaSesion = { id: `VIS-${contadorId++}`, nombre, telefono, proyecto, dia, creadaEn: new Date() };
    setVisitas((prev) => [visita, ...prev]);
    return visita;
  };

  const value = useMemo(
    () => ({ leads, visitas, interaccionesAsistente, registrarInteraccion, crearProspecto, agendarVisita }),
    [leads, visitas, interaccionesAsistente]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error("useAppState debe usarse dentro de AppStateProvider");
  return ctx;
}
