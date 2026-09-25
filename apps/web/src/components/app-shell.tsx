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