import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/ui';

export default function SettingsPage() {
  return <>
    <PageHeader eyebrow="Administración" title="Configuración" description="La gestión de usuarios y permisos aún no está habilitada en esta versión." />
    <EmptyState>Esta sección estará disponible cuando se implemente la autenticación por usuario.</EmptyState>
  </>;
}
