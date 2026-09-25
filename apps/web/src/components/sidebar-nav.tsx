'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  Banknote,
  Gauge,
  LayoutDashboard,
  Menu,
  Route,
  Settings2,
  Truck,
  Users,
  Wrench,
  X,
} from 'lucide-react';

const navigation = [
  { href: '/', label: 'Control', icon: LayoutDashboard },
  { href: '/vehicles', label: 'Flota', icon: Truck },
  { href: '/drivers', label: 'Conductores', icon: Users },
  { href: '/trips', label: 'Viajes', icon: Route },
  { href: '/maintenance', label: 'Taller', icon: Wrench },
  { href: '/finance', label: 'Finanzas', icon: Banknote },
];

export function SidebarNav() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 border-r border-slate-800 bg-slate-950 text-white lg:flex lg:flex-col transform transition-transform duration-300 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
        aria-label="Navegación principal"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-6 lg:justify-start lg:gap-4">
          <Link href="/" className="flex items-center gap-3 text-lg font-semibold tracking-[0.16em]">
            <Gauge className="h-6 w-6 text-cyan-400" />
            SCTF
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden rounded-md p-1 text-slate-400 hover:text-white"
            aria-label="Cerrar menú"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 p-3" aria-label="Navegación principal">
          {navigation.map(({ href, label, icon: Icon }) => {
            const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-sm transition ${
                  active
                    ? 'bg-slate-900 text-white border-l-2 border-cyan-400'
                    : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-cyan-400' : 'text-slate-500'}`} />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-slate-800 p-5 text-xs text-slate-500">
          <span className="flex items-center gap-2">
            <Activity className="h-3.5 w-3.5 text-amber-400" />
            MVP técnico
          </span>
          <span className="mt-2 flex items-center gap-2">
            <Settings2 className="h-3.5 w-3.5" />
            Auth temporal
          </span>
        </div>
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed bottom-4 right-4 z-40 rounded-full bg-cyan-700 p-3 text-white shadow-lg hover:bg-cyan-800"
        aria-label="Abrir menú"
        aria-expanded={mobileOpen}
      >
        {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>
    </>
  );
}

export function MobileHeader() {
  return (
    <header className="sticky top-0 z-20 flex min-h-16 flex-wrap items-center gap-x-5 gap-y-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur md:px-8 lg:h-16 lg:flex-nowrap lg:py-0">
      <Link href="/" className="font-semibold tracking-[0.14em] lg:hidden">
        SCTF
      </Link>
      <div className="ml-auto hidden items-center gap-2 text-xs text-slate-500 lg:flex">
        <span className="h-2 w-2 rounded-full bg-amber-400" /> Entorno local
      </div>
    </header>
  );
}