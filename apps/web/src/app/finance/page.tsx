import { closeTripFinancially, createExpense, createIncome, reopenTripFinancially } from '../actions';
import { ApiError, fetchExpenseCategories, fetchFinancialSummary, fetchTrips } from '@/lib/api';
import { Notice } from '@/components/notice';
import { PageHeader } from '@/components/page-header';
import { ApiErrorPanel } from '@/components/api-error-panel';
import { SubmitButton } from '@/components/submit-button';

export default async function FinancePage({ searchParams }: { searchParams: Promise<{ success?: string; error?: string; tripId?: string }> }) {
  const query = await searchParams;
  const [categoriesResult, tripsResult] = await Promise.allSettled([fetchExpenseCategories(), fetchTrips()]);
  const categories = categoriesResult.status === 'fulfilled' ? categoriesResult.value : null;
  const trips = tripsResult.status === 'fulfilled' ? tripsResult.value : null;
  let summary = null;
  let summaryError: ApiError | null = null;
  if (query.tripId) {
    try { summary = await fetchFinancialSummary(query.tripId); }
    catch (cause) { summaryError = cause as ApiError; }
  }
  const mutationReady = Boolean(query.tripId) && categories !== null && trips !== null;

  return <>
    <PageHeader eyebrow="Control económico" title="Finanzas" description="Registro básico de ingresos y gastos por viaje. El motor de imputación permanece pendiente." />
    <Notice {...query} />
    {categoriesResult.status === 'rejected' ? <ApiErrorPanel error={categoriesResult.reason as ApiError} /> : null}
    {tripsResult.status === 'rejected' ? <ApiErrorPanel error={tripsResult.reason as ApiError} /> : null}
    {summaryError ? <ApiErrorPanel error={summaryError} /> : null}
    <form className="mb-6 flex max-w-md gap-2"><select name="tripId" defaultValue={query.tripId} disabled={trips === null} className="flex-1 rounded border bg-white px-3 py-2 text-sm disabled:bg-slate-100"><option value="">Seleccione un viaje</option>{trips?.map((trip) => <option key={trip.id} value={trip.id}>{trip.origen} → {trip.destino}</option>)}</select><button disabled={trips === null} className="rounded bg-slate-950 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">Consultar</button></form>
    {summary ? <>
      <section className="mb-6 grid gap-px overflow-hidden rounded-lg border bg-slate-300 md:grid-cols-4">{[['Ingresos',summary.totalIngresos],['Gastos',summary.totalGastos],['Margen',summary.margenNeto],['Margen %',summary.margenPct]].map(([label,value]) => <article key={label as string} className="bg-white p-5"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{label}</p><p className="mt-3 font-display text-2xl font-semibold tabular-nums">{Number(value).toLocaleString('es-CO')}</p></article>)}</section>
      <section className="mb-6 grid gap-4 rounded-lg border border-amber-200 bg-amber-50 p-5 md:grid-cols-2"><div><h2 className="font-semibold text-amber-950">Cierre financiero — MVP parcial</h2><p className="mt-1 text-xs text-amber-900">La asignación de costos fijos y aprobación por RBAC aún están planificadas.</p></div><div className="grid gap-3"><form action={closeTripFinancially.bind(null, query.tripId!)} className="flex gap-2"><input name="observaciones" placeholder="Observaciones opcionales" className="min-w-0 flex-1 rounded border px-3 py-2 text-sm" /><SubmitButton pendingText="Cerrando…" className="rounded bg-amber-900 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Cerrar</SubmitButton></form><form action={reopenTripFinancially.bind(null, query.tripId!)} className="flex gap-2"><input required name="motivo" placeholder="Motivo de reapertura" className="min-w-0 flex-1 rounded border px-3 py-2 text-sm" /><SubmitButton pendingText="Reabriendo…" className="rounded border border-amber-900 px-3 py-2 text-xs font-bold text-amber-950 disabled:opacity-50">Reabrir</SubmitButton></form></div></section>
    </> : null}
    <section className="grid gap-6 md:grid-cols-2">
      <form action={createIncome} className="rounded-lg border bg-white p-6"><h2 className="font-display text-xl font-semibold">Registrar ingreso</h2><input type="hidden" name="viajeId" value={query.tripId ?? ''} /><div className="mt-4 grid gap-3"><input required name="concepto" placeholder="Concepto" className="rounded border px-3 py-2" /><input required name="valor" type="number" min="0" step="0.01" placeholder="Valor" className="rounded border px-3 py-2" /></div><SubmitButton disabled={!mutationReady} pendingText="Guardando…" className="mt-4 rounded bg-emerald-700 px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">Guardar ingreso</SubmitButton></form>
      <form action={createExpense} className="rounded-lg border bg-white p-6"><h2 className="font-display text-xl font-semibold">Registrar gasto</h2><input type="hidden" name="viajeId" value={query.tripId ?? ''} /><div className="mt-4 grid gap-3"><select required disabled={categories === null} name="categoriaId" className="rounded border px-3 py-2 disabled:bg-slate-100"><option value="">Categoría</option>{categories?.map((category) => <option key={category.id} value={category.id}>{category.nombre}</option>)}</select><input required name="valor" type="number" min="0" step="0.01" placeholder="Valor" className="rounded border px-3 py-2" /><input required name="fechaGasto" type="date" className="rounded border px-3 py-2" /><input name="descripcion" placeholder="Descripción" className="rounded border px-3 py-2" /></div><SubmitButton disabled={!mutationReady} pendingText="Guardando…" className="mt-4 rounded bg-cyan-700 px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">Guardar gasto</SubmitButton></form>
    </section>
  </>;
}
