<<<<<<< HEAD
import { ApiError, fetchExpenseCategories, fetchFinancialSummary, fetchTrips } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { ApiErrorPanel } from '@/components/api-error-panel';
import { FinanceContent } from './finance-content';
=======
import { closeTripFinancially, createExpense, createIncome, reopenTripFinancially } from '../actions';
import { ApiError, fetchExpenseCategories, fetchFinancialSummary, fetchTrips, toApiError } from '@/lib/api';
import { Notice } from '@/components/notice';
import { PageHeader } from '@/components/page-header';
import { ApiErrorPanel } from '@/components/api-error-panel';
import { SubmitButton } from '@/components/submit-button';
import { DataTable, KpiCard, Panel } from '@/components/design-system';
import { Banknote, CircleDollarSign, Fuel, TrendingUp, Wrench } from 'lucide-react';

const trendBars = [68, 82, 61, 90, 77, 95];
const trendMonths = ['Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep'];
const currency = (value: number) => `$ ${Number(value).toLocaleString('es-CO', { maximumFractionDigits: 0 })}`;
>>>>>>> 25ecd98364cc04e0a740d3fdfc84f8bc57ac4060

export default async function FinancePage({ searchParams }: { searchParams: Promise<{ tripId?: string }> }) {
  const query = await searchParams;
  const [categoriesResult, tripsResult] = await Promise.allSettled([
    fetchExpenseCategories(),
    fetchTrips(),
  ]);
  const categories = categoriesResult.status === 'fulfilled' ? categoriesResult.value : null;
  const trips = tripsResult.status === 'fulfilled' ? tripsResult.value : null;

  let summary = null;
  let summaryError: ApiError | null = null;
  if (query.tripId) {
<<<<<<< HEAD
    try {
      summary = await fetchFinancialSummary(query.tripId);
    } catch (cause) {
      summaryError = cause as ApiError;
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Control económico"
        title="Finanzas"
        description="Registro básico de ingresos y gastos por viaje. El motor de imputación permanece pendiente."
      />
      {categoriesResult.status === 'rejected' && <ApiErrorPanel error={categoriesResult.reason as ApiError} />}
      {tripsResult.status === 'rejected' && <ApiErrorPanel error={tripsResult.reason as ApiError} />}
      {summaryError && <ApiErrorPanel error={summaryError} />}
      <FinanceContent
        tripId={query.tripId}
        trips={trips ?? []}
        categories={categories ?? []}
        summary={summary}
      />
    </>
  );
}
=======
    try { summary = await fetchFinancialSummary(query.tripId); } catch (cause) { summaryError = toApiError(cause); }
  }
  const selectedTrip = trips?.find((trip) => trip.id === query.tripId);
  const mutationReady = Boolean(query.tripId) && categories !== null && trips !== null;
  const expensePct = summary && summary.totalIngresos > 0 ? Math.min(100, Math.max(0, (summary.totalGastos / summary.totalIngresos) * 100)) : 0;

  return <>
    <PageHeader eyebrow="Control económico" title="Finanzas y rentabilidad" description="Consulte ingresos, gastos y margen por viaje. La imputación de costos avanzados sigue en preparación." />
    <Notice {...query} />
    {categoriesResult.status === 'rejected' ? <ApiErrorPanel error={toApiError(categoriesResult.reason)} /> : null}
    {tripsResult.status === 'rejected' ? <ApiErrorPanel error={toApiError(tripsResult.reason)} /> : null}
    {summaryError ? <ApiErrorPanel error={summaryError} /> : null}
    <form className="finance-toolbar panel" aria-label="Consultar finanzas">
      <label className="form-field flex-1">Viaje<select name="tripId" defaultValue={query.tripId} disabled={trips === null}><option value="">Seleccione un viaje</option>{trips?.map((trip) => <option key={trip.id} value={trip.id}>{trip.origen} → {trip.destino}</option>)}</select></label>
      <button className="primary-button self-end" disabled={trips === null}>Consultar</button>
    </form>
    <section className="kpi-grid mb-5">
      <KpiCard label="Ingresos del viaje" value={summary ? currency(summary.totalIngresos) : '—'} icon={Banknote} note={selectedTrip ? `${selectedTrip.origen} → ${selectedTrip.destino}` : 'Seleccione un viaje'} />
      <KpiCard label="Gastos variables" value={summary ? currency(summary.totalGastos) : '—'} icon={Fuel} note={summary ? 'Gasto registrado' : 'Sin resumen financiero'} tone="warn" />
      <KpiCard label="Margen neto" value={summary ? currency(summary.margenNeto) : '—'} icon={CircleDollarSign} note={summary ? 'Cálculo de API' : 'Seleccione un viaje'} />
      <KpiCard label="Margen porcentual" value={summary ? `${Number(summary.margenPct).toFixed(1)}%` : '—'} icon={TrendingUp} note={summary ? 'Sobre ingresos' : 'Sin datos disponibles'} />
    </section>
    <section className="finance-grid">
      <Panel title="Rentabilidad por viaje" icon={TrendingUp} action={<span className="text-[10px] text-slate-500">Datos del viaje consultado</span>}>
        {summary && selectedTrip ? <DataTable>
          <thead><tr><th>ID viaje</th><th>Ruta</th><th>Ingresos</th><th>Gastos</th><th>Margen</th><th>Margen %</th></tr></thead>
          <tbody><tr><td className="cell-primary">VJ-{selectedTrip.id}</td><td className="cell-primary">{selectedTrip.origen} → {selectedTrip.destino}</td><td>{currency(summary.totalIngresos)}</td><td>{currency(summary.totalGastos)}</td><td className="cell-primary">{currency(summary.margenNeto)}</td><td><span className={`status-pill ${summary.margenPct >= 0 ? 'good' : 'bad'}`}>{Number(summary.margenPct).toFixed(1)}%</span></td></tr></tbody>
        </DataTable> : <div className="p-4 text-xs text-slate-500">Elija un viaje para cargar su resumen de ingresos, gastos y margen.</div>}
        {summary ? <div className="financial-close">
          <div><strong>Cierre financiero · MVP parcial</strong><small>La asignación de costos fijos y aprobación por roles están pendientes.</small></div>
          <div className="flex flex-wrap gap-2"><form action={closeTripFinancially.bind(null, query.tripId!)} className="flex gap-2"><input name="observaciones" placeholder="Observaciones opcionales" className="table-input wide" /><SubmitButton pendingText="Cerrando…" className="secondary-button">Cerrar</SubmitButton></form><form action={reopenTripFinancially.bind(null, query.tripId!)} className="flex gap-2"><input required name="motivo" placeholder="Motivo de reapertura" className="table-input wide" /><SubmitButton pendingText="Reabriendo…" className="secondary-button">Reabrir</SubmitButton></form></div>
        </div> : null}
      </Panel>
      <Panel title="Composición de costos" icon={CircleDollarSign}>
        {summary ? <div className="cost-breakdown"><div className="cost-donut" style={{ background: `conic-gradient(var(--blue) 0 ${expensePct}%, #10b981 ${expensePct}% 100%)` }}><span><small>MARGEN</small><strong>{currency(summary.margenNeto)}</strong></span></div><div className="cost-legend"><p><i className="blue" /> Gastos registrados <strong>{currency(summary.totalGastos)}</strong></p><p><i className="green" /> Margen neto <strong>{currency(summary.margenNeto)}</strong></p><p className="cost-caption">Composición calculada con gastos e ingresos de la API.</p></div></div> : <div className="chart-placeholder">Seleccione un viaje para mostrar la composición de sus costos.</div>}
      </Panel>
      <Panel title="Evolución mensual" icon={TrendingUp} action={<span className="sample-caption">Composición visual de referencia</span>}>
        <div className="monthly-chart" role="img" aria-label="Gráfico ilustrativo de tendencia mensual">
          <div className="chart-axis"><span>$ 100M</span><span>$ 50M</span><span>$ 0</span></div><div className="chart-bars">{trendBars.map((height, index) => <div className="chart-bar-item" key={trendMonths[index]}><i style={{ height: `${height}%` }} /><span>{trendMonths[index]}</span></div>)}</div>
        </div><p className="chart-footnote">El API actual no entrega una serie mensual agregada; el gráfico es decorativo.</p>
      </Panel>
    </section>
    <section className="mt-5 grid gap-5 md:grid-cols-2">
      <form action={createIncome} className="panel p-5"><h2 className="panel-title">Registrar ingreso</h2><p className="mb-4 mt-1 text-[11px] text-slate-500">Añada un ingreso al viaje seleccionado.</p><input type="hidden" name="viajeId" value={query.tripId ?? ''} /><div className="grid gap-3 sm:grid-cols-2"><label className="form-field">Concepto<input required name="concepto" placeholder="Flete, subsidio…" /></label><label className="form-field">Valor<input required name="valor" type="number" min="0" step="0.01" placeholder="0" /></label></div><SubmitButton disabled={!mutationReady} pendingText="Guardando…" className="primary-button mt-4 disabled:opacity-50">Guardar ingreso</SubmitButton></form>
      <form action={createExpense} className="panel p-5"><h2 className="panel-title">Registrar gasto</h2><p className="mb-4 mt-1 text-[11px] text-slate-500">Categorice un gasto asociado al viaje.</p><input type="hidden" name="viajeId" value={query.tripId ?? ''} /><div className="grid gap-3 sm:grid-cols-2"><label className="form-field">Categoría<select required disabled={categories === null} name="categoriaId"><option value="">Seleccione categoría</option>{categories?.map((category) => <option key={category.id} value={category.id}>{category.nombre}</option>)}</select></label><label className="form-field">Valor<input required name="valor" type="number" min="0" step="0.01" placeholder="0" /></label><label className="form-field">Fecha<input required name="fechaGasto" type="date" /></label><label className="form-field">Descripción<input name="descripcion" placeholder="Detalle opcional" /></label></div><SubmitButton disabled={!mutationReady} pendingText="Guardando…" className="primary-button mt-4 disabled:opacity-50"><Wrench size={14} /> Guardar gasto</SubmitButton></form>
    </section>
  </>;
}
>>>>>>> 25ecd98364cc04e0a740d3fdfc84f8bc57ac4060
