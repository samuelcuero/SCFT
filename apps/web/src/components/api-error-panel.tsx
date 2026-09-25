import { ApiError } from '@/lib/api';
import { ErrorPanel } from './ui';

export function ApiErrorPanel({ error }: { error: ApiError }) {
  let title = 'No se pudo cargar';
  if (error.status === 0) {
    title = error.message.startsWith('Faltan ') ? 'Configuración incompleta' : 'API no disponible';
  } else if (error.status === 401) {
    title = 'Credencial de administración rechazada';
  } else if (error.status === 503) {
    title = 'API aún no está lista';
  }

  return <ErrorPanel title={title} message={error.message} correlationId={error.correlationId} />;
}
