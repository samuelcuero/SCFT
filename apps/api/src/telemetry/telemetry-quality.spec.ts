import { classifyTelemetryFreshness, evaluateTelemetryQuality, haversineMeters } from './telemetry-quality';

const position = { idMensaje: 'm1', tDispositivo: '2026-08-31T12:00:00.000Z', lat: 3.4516, lng: -76.532, precisionM: 8 };

describe('telemetry quality and distance', () => {
  it('accepts a plausible position', () => expect(evaluateTelemetryQuality(position)).toBe('VALIDO'));
  it('rejects inaccurate, impossible-speed, and zero coordinates', () => {
    expect(evaluateTelemetryQuality({ ...position, precisionM: 51 })).toBe('INVALIDO');
    expect(evaluateTelemetryQuality({ ...position, velocidadKmh: 161 })).toBe('INVALIDO');
    expect(evaluateTelemetryQuality({ ...position, lat: 0, lng: 0 })).toBe('INVALIDO');
    expect(evaluateTelemetryQuality({ ...position, reportedValid: false })).toBe('INVALIDO');
  });
  it('calculates segment distance without using origin-to-destination shortcuts', () => {
    expect(haversineMeters({ lat: 3.4516, lng: -76.532 }, { lat: 3.4526, lng: -76.532 })).toBeCloseTo(111.2, 0);
  });
  it('classifies freshness using the device acquisition time', () => {
    const now = Date.parse('2026-01-01T12:00:00.000Z');
    expect(classifyTelemetryFreshness(new Date(now - 30_000), now)).toBe('CURRENT');
    expect(classifyTelemetryFreshness(new Date(now - 120_000), now)).toBe('STALE');
    expect(classifyTelemetryFreshness(new Date(now - 301_000), now)).toBe('OFFLINE');
  });
});
