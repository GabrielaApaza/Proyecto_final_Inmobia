import type { ReactNode, ButtonHTMLAttributes } from "react";
import clsx from "clsx";
import type { ScoreLevel } from "@/types/crm";

export function Panel({
  children,
  className,
  padded = true,
}: {
  children: ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <div
      className={clsx(
        "min-w-0 rounded-2xl border border-ink-200/80 bg-white shadow-panel",
        padded && "p-5",
        className
      )}
    >
      {children}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1.5 text-[13px] font-semibold text-brand-600">
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-[26px] font-bold leading-tight tracking-[-0.01em] text-ink-900 [text-wrap:balance] sm:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-600 [text-wrap:pretty]">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Button({
  children,
  className,
  variant = "primary",
  size = "md",
  ...props
}: {
  children: ReactNode;
  className?: string;
  variant?: "primary" | "gold" | "ghost" | "outline";
  size?: "sm" | "md";
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  const variants: Record<string, string> = {
    primary: "bg-brand-800 text-white hover:bg-brand-900",
    gold: "bg-gold-600 text-white hover:bg-gold-700",
    ghost: "text-ink-500 hover:bg-ink-50 hover:text-ink-800",
    outline: "border border-ink-300 bg-white/80 text-ink-800 hover:border-brand-300 hover:bg-brand-50",
  };
  const sizes: Record<string, string> = {
    sm: "px-3 py-2 text-[13px]",
    md: "px-4 py-2.5 text-[14px]",
  };
  return (
    <button
      className={clsx(
        "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function EstadoBadge({ estado }: { estado: string }) {
  const map: Record<string, string> = {
    Preventa: "bg-brand-100 text-brand-700",
    "Últimos lotes": "bg-gold-100 text-gold-800",
  };
  return (
    <span
      className={clsx(
        "inline-flex items-center whitespace-nowrap rounded-md px-2.5 py-1 text-[12px] font-semibold",
        map[estado] ?? "bg-ink-100 text-ink-500"
      )}
    >
      {estado}
    </span>
  );
}

export function PanelHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h3 className="font-display text-[17px] font-semibold leading-snug text-ink-900">{title}</h3>
        {subtitle && <p className="mt-1 text-[14px] leading-snug text-ink-600">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

const levelStyles: Record<ScoreLevel, string> = {
  Alta: "bg-signal-green-bg text-signal-green",
  Media: "bg-signal-amber-bg text-signal-amber",
  Baja: "bg-signal-red-bg text-signal-red",
};

export function ScoreBadge({ level }: { level: ScoreLevel }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center whitespace-nowrap rounded-md px-2.5 py-1 text-[13px] font-medium",
        levelStyles[level]
      )}
    >
      {level}
    </span>
  );
}

export function ScoreBar({ value }: { value: number }) {
  const color =
    value >= 75 ? "bg-signal-green" : value >= 45 ? "bg-signal-amber" : "bg-signal-red";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-ink-100">
        <div className={clsx("h-full rounded-full", color)} style={{ width: `${value}%` }} />
      </div>
      <span className="w-7 shrink-0 text-right font-mono text-[12px] tabular-nums text-ink-500">{value}</span>
    </div>
  );
}

export function StageBadge({ stage }: { stage: string }) {
  stage = ETAPAS_API[stage] ?? stage;
  const map: Record<string, string> = {
    Prospecto: "bg-ink-100 text-ink-500",
    Contactado: "bg-brand-100 text-brand-700",
    "Visita agendada": "bg-signal-amber-bg text-signal-amber",
    Reserva: "bg-signal-green-bg text-signal-green",
    Cliente: "bg-brand-700 text-white",
  };
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-md px-2 py-0.5 text-[12px] font-medium whitespace-nowrap",
        map[stage] ?? "bg-ink-100 text-ink-500"
      )}
    >
      {stage}
    </span>
  );
}

export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "brand" }) {
  return (
    <span
      className={clsx(
        "inline-flex max-w-full items-center break-words rounded-full border px-2.5 py-1 text-[12.5px] font-medium",
        tone === "brand"
          ? "border-brand-200 bg-brand-50 text-brand-700"
          : "border-ink-100 bg-ink-50 text-ink-500"
      )}
    >
      {children}
    </span>
  );
}

export function StatCard({
  label,
  value,
  delta,
  deltaTone = "positive",
}: {
  label: string;
  value: string;
  delta?: string;
  deltaTone?: "positive" | "negative" | "neutral";
}) {
  return (
    <Panel className="flex flex-col">
      <p className="text-[13px] font-medium leading-snug text-ink-600">{label}</p>
      <p className="mt-2 font-display text-[22px] font-bold leading-tight tracking-tight tabular-nums text-ink-900 [overflow-wrap:anywhere] sm:text-[24px]">{value}</p>
      {delta && (
        <p
          className={clsx(
            "mt-1.5 text-[12.5px] font-medium leading-snug",
            deltaTone === "positive" ? "text-signal-green" : deltaTone === "negative" ? "text-signal-red" : "text-ink-500"
          )}
        >
          {delta}
        </p>
      )}
    </Panel>
  );
}

const ETAPAS_API: Record<string, string> = {
  PROSPECTO: "Prospecto",
  CONTACTADO: "Contactado",
  VISITA_AGENDADA: "Visita agendada",
  RESERVA: "Reserva",
  CLIENTE: "Cliente",
};

/** Mensaje uniforme mientras una consulta carga, falla o no trae datos. */
export function EstadoConsulta({
  cargando,
  error,
  vacio,
  mensajeVacio = "Todavía no hay información para mostrar.",
  onReintentar,
}: {
  cargando?: boolean;
  error?: unknown;
  vacio?: boolean;
  mensajeVacio?: string;
  onReintentar?: () => void;
}) {
  if (cargando) {
    return (
      <div className="flex items-center justify-center gap-2 py-10 text-[13px] text-ink-500" role="status">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink-200 border-t-brand-600" />
        Cargando…
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center" role="alert">
        <p className="max-w-sm text-[13px] leading-relaxed text-ink-600">
          {error instanceof Error ? error.message : "No pudimos cargar la información."}
        </p>
        {onReintentar && (
          <button onClick={onReintentar} className="rounded-xl border border-ink-200 px-4 py-2 text-[12.5px] font-semibold text-ink-700 transition-colors hover:bg-ink-50">
            Reintentar
          </button>
        )}
      </div>
    );
  }
  if (vacio) return <p className="py-10 text-center text-[13px] text-ink-500">{mensajeVacio}</p>;
  return null;
}

export function fmtMoney(n: number) {
  return new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN", maximumFractionDigits: 0 }).format(n);
}
