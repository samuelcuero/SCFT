import './globals.css';
import type { Metadata } from 'next';
import { QueryProvider } from '@/providers/query-provider';
import { AppShell } from '@/components/app-shell';
import { ToastProvider, Toaster } from '@/components/toast';

export const metadata: Metadata = {
  title: 'SCTF — Sistema de Control y Telemetría de Flotas',
  description: 'Torre de control y telemetría en tiempo real',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        <a href="#main-content" className="sr-only z-50 bg-white p-3 focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Saltar al contenido</a>
        <ToastProvider>
          <QueryProvider>
            <AppShell>{children}</AppShell>
            <Toaster />
          </QueryProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
