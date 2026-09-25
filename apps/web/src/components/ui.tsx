<<<<<<< HEAD
import { CheckCircle, XCircle, AlertCircle, Clock, Truck, Route, Wrench, AlertTriangle, Banknote } from 'lucide-react';

const tones = {
  good: 'bg-emerald-100 text-emerald-800',
  warn: 'bg-amber-100 text-amber-900',
  bad: 'bg-rose-100 text-rose-800',
  neutral: 'bg-slate-200 text-slate-700',
};

const stateLabels: Record<string, { label: string; tone: 'good' | 'warn' | 'bad' | 'neutral'; icon: React.ReactNode }> = {
  // Vehicle states
  DISPONIBLE: { label: 'Disponible', tone: 'good', icon: <Truck className="h-3 w-3" /> },
  EN_RUTA: { label: 'En ruta', tone: 'good', icon: <Route className="h-3 w-3" /> },
  EN_MANTENIMIENTO: { label: 'En mantenimiento', tone: 'warn', icon: <Wrench className="h-3 w-3" /> },
  FUERA_SERVICIO: { label: 'Fuera de servicio', tone: 'bad', icon: <XCircle className="h-3 w-3" /> },
  // Trip states
  PROGRAMADO: { label: 'Programado', tone: 'neutral', icon: <Clock className="h-3 w-3" /> },
  EN_CURSO: { label: 'En curso', tone: 'good', icon: <CheckCircle className="h-3 w-3" /> },
  FINALIZADO: { label: 'Finalizado', tone: 'good', icon: <CheckCircle className="h-3 w-3" /> },
  CANCELADO: { label: 'Cancelado', tone: 'bad', icon: <XCircle className="h-3 w-3" /> },
  // Alert states
  PENDIENTE: { label: 'Pendiente', tone: 'warn', icon: <AlertCircle className="h-3 w-3" /> },
  ATENDIDA: { label: 'Atendida', tone: 'good', icon: <CheckCircle className="h-3 w-3" /> },
  DESCARTADA: { label: 'Descartada', tone: 'neutral', icon: <XCircle className="h-3 w-3" /> },
  // Alert types
  MANT_PROXIMO: { label: 'Mantenimiento próximo', tone: 'warn', icon: <Wrench className="h-3 w-3" /> },
  MANT_VENCIDO: { label: 'Mantenimiento vencido', tone: 'bad', icon: <AlertTriangle className="h-3 w-3" /> },
  SIN_COMUNICACION: { label: 'Sin comunicación', tone: 'bad', icon: <AlertTriangle className="h-3 w-3" /> },
  TELEMETRIA_INVALIDA: { label: 'Telemetría inválida', tone: 'warn', icon: <AlertTriangle className="h-3 w-3" /> },
  // Telemetry freshness
  CURRENT: { label: 'Actual', tone: 'good', icon: <CheckCircle className="h-3 w-3" /> },
  STALE: { label: 'Desactualizado', tone: 'warn', icon: <Clock className="h-3 w-3" /> },
  OFFLINE: { label: 'Sin conexión', tone: 'bad', icon: <XCircle className="h-3 w-3" /> },
};

export function StatusPill({
  children,
  tone = 'neutral',
  state,
  icon,
}: {
  children?: React.ReactNode;
  tone?: 'good' | 'warn' | 'bad' | 'neutral';
  state?: string;
  icon?: React.ReactNode;
}) {
  const resolved = state ? stateLabels[state] : null;
  const resolvedTone = resolved?.tone ?? tone;
  const resolvedIcon = icon ?? resolved?.icon;
  const resolvedLabel = resolved?.label ?? children;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${tones[resolvedTone]}`}
    >
      {resolvedIcon}
      {resolvedLabel}
    </span>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
      {children}
    </div>
  );
}

export function ErrorPanel({
  title = 'No se pudo cargar',
  message,
  correlationId,
}: {
  title?: string;
  message: string;
  correlationId?: string;
}) {
  return (
    <div role="alert" className="border-l-4 border-rose-500 bg-rose-50 p-5 text-sm text-rose-950">
      <p className="font-bold">{title}</p>
      <p className="mt-1">{message}</p>
      {correlationId ? (
        <p className="mt-2 font-mono text-xs text-rose-700">ID: {correlationId}</p>
      ) : null}
    </div>
  );
}
=======
export function StatusPill({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'good' | 'warn' | 'bad' | 'neutral' | 'info' }) { return <span className={`status-pill ${tone}`}>{children}</span>; }
export function EmptyState({ children }: { children: React.ReactNode }) { return <div className="empty-state">{children}</div>; }
export function ErrorPanel({ title = 'No se pudo cargar', message, correlationId }: { title?: string; message: string; correlationId?: string }) { return <div role="alert" className="notice panel border-l-4 border-l-rose-500 bg-rose-50 p-5 text-sm text-rose-950"><p className="font-bold">{title}</p><p className="mt-1">{message}</p>{correlationId ? <p className="mt-2 font-mono text-xs text-rose-700">ID: {correlationId}</p> : null}</div>; }
>>>>>>> 25ecd98364cc04e0a740d3fdfc84f8bc57ac4060
