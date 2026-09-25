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

export function DemoMap({ markers = ['SCTF-402', 'SCTF-110', 'SCTF-228', 'SCTF-992', 'SCTF-647'] }: { markers?: string[] }) {
  const points = [[24, 26], [43, 39], [66, 24], [58, 61], [34, 70], [76, 75]];
  return <div className="demo-map" role="img" aria-label="Mapa esquemático de Colombia con marcadores de referencia">
    <div className="map-topline"><span>COLOMBIA <small>· COBERTURA OPERATIVA</small></span><span className="map-live"><i /> VISTA ESQUEMÁTICA</span></div>
    <svg className="map-art" viewBox="0 0 900 520" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <path className="map-country" d="M394 31 448 51 477 91 524 103 541 136 583 142 605 182 651 204 663 246 705 263 720 303 770 321 782 367 738 383 715 424 668 433 633 473 595 459 568 426 532 437 510 407 478 410 459 379 422 383 404 350 370 343 356 309 326 293 323 258 291 239 304 207 293 174 318 153 322 119 349 102 359 69 385 64Z" />
      <path className="map-border" d="M394 31 448 51 477 91 524 103 541 136 583 142 605 182 651 204 663 246 705 263 720 303 770 321 782 367 738 383 715 424 668 433 633 473 595 459 568 426 532 437 510 407 478 410 459 379 422 383 404 350 370 343 356 309 326 293 323 258 291 239 304 207 293 174 318 153 322 119 349 102 359 69 385 64Z" />
      <path className="map-road" d="M335 179c70 28 101 52 157 64s101 14 175 79M353 298c67-37 111-38 157-21s90 70 141 101M408 88c8 78 25 112 67 162s43 81 24 144M314 222c92 15 143 14 229-26" />
      <path className="map-river" d="M365 123c17 26 42 42 35 78s38 37 25 72 38 37 20 76M505 137c-29 34-3 61 22 82s3 50 26 70 43 40 27 73" />
      <circle className="map-city" cx="440" cy="250" r="5" /><circle className="map-city" cx="525" cy="220" r="4" /><circle className="map-city" cx="492" cy="329" r="4" />
      <text x="451" y="243">BOGOTÁ</text><text x="535" y="214">MEDELLÍN</text><text x="500" y="347">CALI</text>
    </svg>
    {markers.slice(0, points.length).map((label, index) => <span key={`${label}-${index}`} className={`map-marker marker-${index}`} style={{ left: `${points[index][0]}%`, top: `${points[index][1]}%` }}><i />{label}</span>)}
    <div className="map-scale"><span>0</span><i /><span>120 km</span></div>
    <div className="map-compass">N</div>
  </div>;
}
