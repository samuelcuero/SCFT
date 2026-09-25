'use client';

import { useSearchParams } from 'next/navigation';
import { CheckCircle, XCircle, AlertCircle, Info } from 'lucide-react';

export function Notice({ success, error }: { success?: string; error?: string }) {
  if (!success && !error) return null;

  if (success) {
    return (
      <div role="status" className="notice panel border-l-4 border-l-emerald-500 bg-emerald-50 p-4 mb-4">
        <div className="flex items-start gap-2">
          <CheckCircle className="h-5 w-5 text-emerald-600 flex-shrink-0" />
          <div>
            <p className="font-medium text-emerald-900">Operación exitosa</p>
            <p className="text-sm text-emerald-700 mt-1">{success}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div role="alert" className="notice panel border-l-4 border-l-rose-500 bg-rose-50 p-4 mb-4">
      <div className="flex items-start gap-2">
        <XCircle className="h-5 w-5 text-rose-600 flex-shrink-0" />
        <div>
          <p className="font-medium text-rose-900">No se pudo completar</p>
          <p className="text-sm text-rose-700 mt-1">{error}</p>
        </div>
      </div>
    </div>
  );
}