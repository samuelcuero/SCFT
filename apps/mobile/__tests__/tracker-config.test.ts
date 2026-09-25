import { buildTrackerConfig, redactDiagnostic } from '../src/tracker-config';
import { getCurrentDevice } from '../src/device-api';

describe('tracker configuration', () => {
  it('uses the accepted Android telemetry defaults', () => {
    const config = buildTrackerConfig('sctf_secret_device_key', {
      intervalSeconds: 30,
      ingestionUrl: 'https://api.sctf.example/api/v1/telemetry/osmand',
    });
    expect(config).toMatchObject({
      buffer: true,
      deviceId: 'sctf_secret_device_key',
      location: {
        accuracy: 'HIGH', intervalSeconds: 30, distanceMeters: 0,
        angleDegrees: 0, stopDetection: true, stopTimeoutSeconds: 60,
      },
      notification: { text: 'Rastreo SCTF activo' },
    });
  });

  it('removes credentials from diagnostic text', () => {
    const secret = 'sctf_secret_device_key';
    const output = redactDiagnostic(`GET /osmand?id=${secret}&lat=3.4 ${secret}`, secret);
    expect(output).not.toContain(secret);
    expect(output).toContain('[REDACTED]');
  });

  it('rewrites a localhost API response to the reachable emulator origin in debug', () => {
    const config = buildTrackerConfig('sctf_secret_device_key', {
      intervalSeconds: 30,
      ingestionUrl: 'http://localhost:4001/api/v1/telemetry/osmand',
    });
    expect(config.serverUrl).toBe('http://10.0.2.2:4001/api/v1/telemetry/osmand');
  });

  it('rejects an incomplete device configuration before tracking starts', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue(new Response(JSON.stringify({ active: true }), { status: 200 }));

    await expect(getCurrentDevice('sctf_secret_device_key')).rejects.toEqual(
      expect.objectContaining({ status: 0, message: 'SCTF devolvió una configuración incompleta.' }),
    );
  });
});
