import { NextResponse } from 'next/server';
import { ApiError, fetchLatestTelemetry } from '@/lib/api';

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    return NextResponse.json(await fetchLatestTelemetry(id));
  } catch (cause) {
    const error = cause instanceof ApiError ? cause : new ApiError(500, 'No fue posible consultar la telemetría');
    return NextResponse.json(
      { error: { message: error.message, correlationId: error.correlationId } },
      { status: error.status || 503 },
    );
  }
}
