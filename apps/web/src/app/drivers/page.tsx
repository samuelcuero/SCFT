<<<<<<< HEAD
import { ApiError, fetchDrivers } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { ApiErrorPanel } from '@/components/api-error-panel';
import { DriverList } from './driver-list';

export default async function DriversPage() {
  let drivers = null;
  let error: ApiError | null = null;
  try {
    drivers = await fetchDrivers();
  } catch (cause) {
    error = cause as ApiError;
  }
  return (
    <>
      <PageHeader
        eyebrow="Personal habilitado"
        title="Conductores"
        description="Licencias, vigencias y disponibilidad del equipo de operación."
      />
      {error ? <ApiErrorPanel error={error} /> : null}
      <DriverList drivers={drivers ?? []} />
    </>
  );
}
=======
import { createDriver } from '../actions';
import { ApiError, fetchDrivers, toApiError } from '@/lib/api';
import { EmptyState } from '@/components/ui';
import { Notice } from '@/components/notice';
import { PageHeader } from '@/components/page-header';
import { ApiErrorPanel } from '@/components/api-error-panel';
import { SubmitButton } from '@/components/submit-button';
import { DataTable, Panel } from '@/components/design-system';
import { UserRound, UserRoundPlus } from 'lucide-react';

export default async function DriversPage({ searchParams }: { searchParams: Promise<{ success?: string; error?: string }> }) {
  const notice = await searchParams;
  let drivers = null;
  let error: ApiError | null = null;
  try { drivers = await fetchDrivers(); } catch (cause) { error = toApiError(cause); }

  return <>
    <PageHeader eyebrow="Personal habilitado" title="Directorio de conductores" description="Licencias, vigencias y disponibilidad del equipo de operación." actions={<span className="text-xs text-slate-500">{drivers?.length ?? '—'} conductores</span>} />
    <Notice {...notice} />
    {error ? <ApiErrorPanel error={error} /> : null}
    <section className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <Panel title="Conductores registrados" icon={UserRound}>
        {drivers?.length === 0 ? <div className="p-4"><EmptyState>No hay conductores registrados.</EmptyState></div> : drivers ? <DataTable>
          <thead><tr><th>Nombre</th><th>Documento</th><th>Licencia</th><th>Vencimiento</th><th>Estado</th></tr></thead>
          <tbody>{drivers.map((driver) => <tr key={driver.id}><td className="cell-primary">{driver.nombre}</td><td>{driver.identificacion}</td><td>{driver.licencia}</td><td>{new Date(driver.vencimientoLicencia).toLocaleDateString('es-CO')}</td><td><span className={`status-pill ${driver.activo ? 'good' : 'neutral'}`}>{driver.activo ? 'Activo' : 'Inactivo'}</span></td></tr>)}</tbody>
        </DataTable> : <div className="p-4"><EmptyState>No fue posible cargar los conductores.</EmptyState></div>}
      </Panel>
      <form action={createDriver} className="panel p-5">
        <div className="mb-4 flex items-center gap-2"><span className="section-icon"><UserRoundPlus size={17} /></span><div><h2 className="panel-title">Nuevo conductor</h2><p className="mt-1 text-[11px] text-slate-500">Registre una persona habilitada para viajes.</p></div></div>
        <div className="grid gap-3">{[['nombre','Nombre','text'],['identificacion','Identificación','text'],['licencia','Licencia','text'],['vencimientoLicencia','Vencimiento de licencia','date']].map(([name,label,type]) => <label key={name} className="form-field">{label}<input required name={name} type={type} /></label>)}</div>
        <SubmitButton pendingText="Creando…" className="primary-button mt-4 w-full">Crear conductor</SubmitButton>
      </form>
    </section>
  </>;
}
>>>>>>> 25ecd98364cc04e0a740d3fdfc84f8bc57ac4060
