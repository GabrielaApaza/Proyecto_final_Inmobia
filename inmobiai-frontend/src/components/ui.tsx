import type { ReactNode, ButtonHTMLAttributes } from "react";
import clsx from "clsx";
import type { ScoreLevel } from "@/data/mockData";
import { ArrowUpRight } from "lucide-react";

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
        "rounded-[22px] border border-ink-200/90 bg-white/95 shadow-panel backdrop-blur-sm",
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
      <div>
        {eyebrow && (
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-600">
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-[30px] font-extrabold tracking-[-0.02em] text-ink-900">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-600">{subtitle}</p>}
      </div>
      {action}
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
        "inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition-all hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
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
        "inline-flex items-center rounded-md px-2.5 py-1 text-[12px] font-semibold uppercase tracking-wide",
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
      <div>
        <h3 className="font-display text-[18px] font-bold text-ink-900">{title}</h3>
        {subtitle && <p className="mt-1 text-[14px] text-ink-600">{subtitle}</p>}
      </div>
      {action}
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
        "inline-flex items-center rounded-md px-2.5 py-1 text-[13px] font-medium",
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
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-ink-100">
        <div className={clsx("h-full rounded-full", color)} style={{ width: `${value}%` }} />
      </div>
      <span className="font-mono text-[12px] text-ink-500">{value}</span>
    </div>
  );
}

export function StageBadge({ stage }: { stage: string }) {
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
        "inline-flex items-center rounded-full border px-2.5 py-1 text-[12px] font-medium",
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
  deltaTone?: "positive" | "negative";
}) {
  return (
    <Panel className="relative overflow-hidden">
      <p className="text-[13px] font-medium text-ink-600">{label}</p>
      <p className="mt-2 font-display text-[28px] font-extrabold tracking-tight text-ink-900">{value}</p>
      {delta && (
        <p
          className={clsx(
            "mt-1 text-[12px] font-medium",
            deltaTone === "positive" ? "text-signal-green" : "text-signal-red"
          )}
        >
          {delta}
        </p>
      )}
      <ArrowUpRight className="absolute right-4 top-4 h-4 w-4 text-brand-300" />
    </Panel>
  );
}

export function fmtMoney(n: number) {
  return new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN", maximumFractionDigits: 0 }).format(n);
}
