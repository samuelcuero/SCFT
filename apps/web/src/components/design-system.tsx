import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';

export function KpiCard({
  label,
  value,
  icon: Icon,
  note,
  tone = 'good',
}: {
  label: string;
  value: React.ReactNode;
  icon: LucideIcon;
  note?: string;
  tone?: 'good' | 'warn' | 'bad' | 'info' | 'neutral';
}) {
  return (
    <article className="kpi-card">
      <span className="kpi-label">{label}</span>
      <span className="kpi-icon"><Icon size={17} /></span>
      <div className="kpi-value tabular-nums">{value}</div>
      {note ? <span className={`kpi-note ${tone}`}>{note}</span> : null}
    </article>
  );
}

export function FilterTabs({ items, selected }: { items: Array<{ label: string; href: string; count?: number }>; selected?: string }) {
  return <nav className="filter-tabs" aria-label="Filtros">{items.map((item) => <Link key={item.href} href={item.href} aria-current={selected === item.href ? 'page' : undefined} className={`filter-tab${selected === item.href ? ' is-selected' : ''}`}>{item.label}{item.count !== undefined ? ` (${item.count})` : ''}</Link>)}</nav>;
}

export function Panel({ title, icon: Icon, action, children, className = '' }: { title: string; icon?: LucideIcon; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return <section className={`panel ${className}`}><header className="panel-heading"><h2 className="flex items-center gap-2">{Icon ? <Icon size={16} className="text-blue-600" /> : null}{title}</h2>{action}</header>{children}</section>;
}

export function DataTable({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className="data-table-wrap"><table className={`data-table ${className}`}>{children}</table></div>;
}

