import Link from 'next/link';
import { Activity, Banknote, Gauge, LayoutDashboard, Route, Settings2, Truck, Users, Wrench } from 'lucide-react';

const navigation = [
  { href: '/', label: 'Control', icon: LayoutDashboard }, { href: '/vehicles', label: 'Flota', icon: Truck },
  { href: '/drivers', label: 'Conductores', icon: Users }, { href: '/trips', label: 'Viajes', icon: Route },
  { href: '/maintenance', label: 'Taller', icon: Wrench }, { href: '/finance', label: 'Finanzas', icon: Banknote },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-[var(--canvas)] text-slate-950">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-800 bg-slate-950 text-white lg:flex lg:flex-col">
      <Link href="/" className="border-b border-slate-800 px-6 py-6"><span className="flex items-center gap-3 text-lg font-semibold tracking-[0.16em]"><Gauge className="h-6 w-6 text-cyan-400" /> SCTF</span><span className="mt-2 block text-[10px] uppercase tracking-[0.22em] text-slate-500">Torre de control</span></Link>
      <nav aria-label="Navegación principal" className="flex-1 space-y-1 p-3">{navigation.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className="flex min-h-11 items-center gap-3 rounded-md px-3 text-sm text-slate-300 transition hover:bg-slate-900 hover:text-white"><Icon className="h-4 w-4 text-slate-500" />{label}</Link>)}</nav>
      <div className="border-t border-slate-800 p-5 text-xs text-slate-500"><span className="flex items-center gap-2"><Activity className="h-3.5 w-3.5 text-amber-400" /> MVP técnico</span><span className="mt-2 flex items-center gap-2"><Settings2 className="h-3.5 w-3.5" /> Auth temporal</span></div>
    </aside>
    <div className="lg:pl-64"><header className="sticky top-0 z-20 flex min-h-16 flex-wrap items-center gap-x-5 gap-y-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur md:px-8 lg:h-16 lg:flex-nowrap lg:py-0"><Link href="/" className="font-semibold tracking-[0.14em] lg:hidden">SCTF</Link><nav aria-label="Navegación móvil" className="order-last -mx-4 flex w-[calc(100%+2rem)] gap-5 overflow-x-auto px-4 pb-1 text-xs lg:hidden">{navigation.slice(1).map((item) => <Link key={item.href} href={item.href} className="shrink-0 py-1">{item.label}</Link>)}</nav><div className="ml-auto hidden items-center gap-2 text-xs text-slate-500 lg:flex"><span className="h-2 w-2 rounded-full bg-amber-400" /> Entorno local</div></header><main id="main-content" className="mx-auto max-w-[1500px] p-4 md:p-8">{children}</main></div>
  </div>;
}
