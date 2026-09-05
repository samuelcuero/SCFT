export function Notice({ success, error }: { success?: string; error?: string }) {
  if (!success && !error) return null;
  return <div role="status" className={`mb-6 border-l-4 p-4 text-sm ${error ? 'border-rose-500 bg-rose-50 text-rose-900' : 'border-emerald-500 bg-emerald-50 text-emerald-900'}`}>{error || success}</div>;
}
