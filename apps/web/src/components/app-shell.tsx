'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Banknote, LayoutDashboard, Route, Truck, Users, Wrench,
} from 'lucide-react';

const navigation = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/trips', label: 'Viajes', icon: Route },
  { href: '/vehicles', label: 'Flota', icon: Truck },
  { href: '/maintenance', label: 'Mantenimiento', icon: Wrench },
  { href: '/finance', label: 'Finanzas', icon: Banknote },
  { href: '/drivers', label: 'Conductores', icon: Users },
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
      </header>
      <main id="main-content" className="app-content">{children}</main>
      <div className="mobile-nav" aria-label="Navegación móvil">
        {[navigation[0], navigation[1], navigation[2], navigation[3], navigation[4], navigation[5]].map(({ href, label, icon: Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={active ? 'is-active' : ''}><Icon size={18} /><span>{label === 'Mantenimiento' ? 'Taller' : label}</span></Link>;
        })}
      </div>
    </div>
  </div>;
}
