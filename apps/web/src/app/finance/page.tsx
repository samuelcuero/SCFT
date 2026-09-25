import { ApiError, fetchExpenseCategories, fetchFinancialSummary, fetchTrips } from '@/lib/api';
import { PageHeader } from '@/components/page-header';
import { ApiErrorPanel } from '@/components/api-error-panel';
import { FinanceContent } from './finance-content';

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