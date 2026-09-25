<<<<<<< HEAD
import { SidebarNav, MobileHeader } from './sidebar-nav';

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--canvas)] text-slate-950">
      <SidebarNav />
      <div className="lg:pl-64">
        <MobileHeader />
        <main id="main-content" className="mx-auto max-w-[1500px] p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
=======
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity, Bell, Banknote, ChevronDown, LayoutDashboard,
  Route, Search, Settings2, Truck, Users, Wrench,
} from 'lucide-react';

const navigation = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/trips', label: 'Viajes', icon: Route },
  { href: '/vehicles', label: 'Flota', icon: Truck },
  { href: '/maintenance', label: 'Mantenimiento', icon: Wrench },
  { href: '/finance', label: 'Finanzas', icon: Banknote },
  { href: '/drivers', label: 'Conductores', icon: Users },
  { href: '/settings', label: 'Configuración', icon: Settings2 },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)]">
    <aside className="app-sidebar">
      <Link href="/" className="brand-lockup" aria-label="SCTF, ir al dashboard">
        <span className="brand-mark">S</span>
        <span><strong>SCTF</strong><small>TELEMETRÍA COLOMBIA</small></span>
      </Link>
      <nav aria-label="Navegación principal" className="sidebar-nav">
        {navigation.map(({ href, label, icon: Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={`sidebar-link${active ? ' is-active' : ''}`}>
            <Icon aria-hidden="true" size={18} strokeWidth={2} /><span>{label}</span>{active ? <i /> : null}
          </Link>;
        })}
      </nav>
      <div className="sidebar-spacer" />
      <div className="sidebar-server"><span className="status-dot" /><div><strong>Servicio API</strong><small>Consulte el estado en Dashboard</small></div><span className="server-ok">API</span></div>
      <div className="sidebar-version">v2.4.0 <span>·</span> Bogotá, CO</div>
    </aside>

    <div className="app-main">
      <header className="app-topbar">
        <div className="mobile-brand"><span className="brand-mark">S</span><strong>SCTF</strong></div>
        <label className="global-search"><Search size={17} /><input aria-label="Buscar" placeholder="Buscar por placa, conductor, alerta…" readOnly /><kbd>⌘ K</kbd></label>
        <div className="topbar-tools">
          <button className="country-button" type="button"><span className="colombia-flag" aria-hidden="true" />Colombia<ChevronDown size={14} /></button>
          <button className="icon-button notification-button" type="button" aria-label="Notificaciones"><Bell size={19} /><i /></button>
          <span className="topbar-divider" />
          <div className="profile-block"><span className="profile-avatar">CM</span><span><strong>Carlos Montoya</strong><small>Supervisión de Operaciones</small></span></div>
        </div>
      </header>
      <main id="main-content" className="app-content">{children}</main>
      <footer className="app-statusbar"><span><i className="status-dot" /> Estado del sistema</span><span className="status-latency">Consulte la conexión y métricas en Dashboard</span><span className="status-updated"><Activity size={14} /> Vista visual</span></footer>
      <div className="mobile-nav" aria-label="Navegación móvil">
        {[navigation[0], navigation[1], navigation[2], navigation[3], navigation[4], navigation[6]].map(({ href, label, icon: Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={active ? 'is-active' : ''}><Icon size={18} /><span>{label === 'Mantenimiento' ? 'Taller' : label}</span></Link>;
        })}
      </div>
    </div>
  </div>;
}
>>>>>>> 25ecd98364cc04e0a740d3fdfc84f8bc57ac4060
