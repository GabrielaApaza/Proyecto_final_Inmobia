// Heurística de score de lead, alineada 1:1 con inmobiai-ai-service/app/routers/lead_scoring.py
// para que el comportamiento del CRM y el del microservicio de IA sean consistentes.

import type { Cliente, ScoreLevel } from "@/data/mockData";

const PESO_ORIGEN: Record<Cliente["origen"], number> = {
  Referido: 20,
  "Asesor virtual": 8,
  Llamada: 15,
  WhatsApp: 12,
  "Formulario web": 5,
};

const PESO_ETAPA: Record<Cliente["etapa"], number> = {
  Prospecto: 0,
  Contactado: 10,
  "Visita agendada": 25,
  Reserva: 40,
  Cliente: 45,
};

export interface ScoreInput {
  origen: Cliente["origen"];
  etapa: Cliente["etapa"];
  numeroInteracciones: number;
  diasSinContacto: number;
}

export interface ScoreResultado {
  score: number;
  nivel: ScoreLevel;
  explicacion: string;
}

export function calcularScore(input: ScoreInput): ScoreResultado {
  let score = 30;
  score += PESO_ORIGEN[input.origen] ?? 5;
  score += PESO_ETAPA[input.etapa] ?? 0;
  score += Math.min(input.numeroInteracciones, 10) * 2;

  const penalizacionRecencia = Math.min(Math.floor(input.diasSinContacto / 2), 25);
  score -= penalizacionRecencia;
  score = Math.max(0, Math.min(100, score));

  const nivel: ScoreLevel = score >= 75 ? "Alta" : score >= 45 ? "Media" : "Baja";

  const razones: string[] = [];
  if (input.origen === "Referido" || input.origen === "Llamada") {
    razones.push(`origen de alta calidad (${input.origen.toLowerCase()})`);
  }
  if (input.etapa === "Visita agendada" || input.etapa === "Reserva") {
    razones.push("avanzó a una etapa comercial concreta");
  }
  if (penalizacionRecencia > 10) {
    razones.push("sin interacción reciente, lo que reduce la urgencia estimada");
  }
  if (razones.length === 0) {
    razones.push("actividad e información aún limitadas para un diagnóstico más preciso");
  }

  return {
    score,
    nivel,
    explicacion: `Score de ${score}/100 — ${razones.join("; ")}.`,
  };
}

/** Prioriza una lista de clientes combinando score y recencia, igual que haría el copiloto comercial. */
export function priorizarClientes(clientes: Cliente[]): Cliente[] {
  return [...clientes].sort((a, b) => {
    const pesoEtapaA = PESO_ETAPA[a.etapa] ?? 0;
    const pesoEtapaB = PESO_ETAPA[b.etapa] ?? 0;
    const urgenciaA = a.score + pesoEtapaA - a.diasSinContacto;
    const urgenciaB = b.score + pesoEtapaB - b.diasSinContacto;
    return urgenciaB - urgenciaA;
  });
}
