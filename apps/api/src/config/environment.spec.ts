import { validateEnvironment } from './environment';

describe('environment validation', () => {
  const valid = {
    DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/sctf',
    MANAGEMENT_API_KEY: 'a-secure-local-key',
  };

  it('coerces defaults for a valid environment', () => {
    expect(validateEnvironment(valid)).toMatchObject({
      PORT: 4001,
      CORS_ORIGINS: 'http://localhost:3000',
      PUBLIC_API_URL: 'http://localhost:4001/api/v1',
      TELEMETRY_INTERVAL_SECONDS: 30,
    });
  });

  it('reports variable names without leaking values', () => {
    expect(() => validateEnvironment({ MANAGEMENT_API_KEY: 'secret-value' })).toThrow('DATABASE_URL');
    try { validateEnvironment({ MANAGEMENT_API_KEY: 'secret-value' }); }
    catch (error) { expect(String(error)).not.toContain('secret-value'); }
  });
});
