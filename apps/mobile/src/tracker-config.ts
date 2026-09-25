import type { Config } from 'react-native-traccar-client-sdk';
import { assertSafeIngestionUrl } from './environment';

export function buildTrackerConfig(
  credential: string,
  telemetry: { intervalSeconds: number; ingestionUrl: string },
): Config {
  return {
    serverUrl: assertSafeIngestionUrl(telemetry.ingestionUrl),
    deviceId: credential,
    buffer: true,
    location: {
      accuracy: 'HIGH',
      intervalSeconds: telemetry.intervalSeconds,
      distanceMeters: 0,
      angleDegrees: 0,
      stopDetection: true,
      stopTimeoutSeconds: 60,
    },
    notification: { text: 'Rastreo SCTF activo' },
  };
}

export function redactDiagnostic(message: string, credential: string) {
  return message
    .replaceAll(credential, '[REDACTED]')
    .replace(/([?&]id=)[^&\s]+/gi, '$1[REDACTED]');
}
