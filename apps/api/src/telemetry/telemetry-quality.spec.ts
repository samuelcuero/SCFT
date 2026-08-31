import { evaluateTelemetryQuality, haversineMeters } from './telemetry-quality';

const position = { idMensaje: 'm1', tDispositivo: '2026-08-31T12:00:00.000Z', lat: 3.4516, lng: -76.532, precisionM: 8 };

describe('telemetry quality and distance', () => {
  it('accepts a plausible position', () => expect(evaluateTelemetryQuality(position)).toBe('VALIDO'));
  it('rejects inaccurate, impossible-speed, and zero coordinates', () => {
    expect(evaluateTelemetryQuality({ ...position, precisionM: 51 })).toBe('INVALIDO');
    expect(evaluateTelemetryQuality({ ...position, velocidadKmh: 161 })).toBe('INVALIDO');
    expect(evaluateTelemetryQuality({ ...position, lat: 0, lng: 0 })).toBe('INVALIDO');
  });
  it('calculates segment distance without using origin-to-destination shortcuts', () => {
    expect(haversineMeters({ lat: 3.4516, lng: -76.532 }, { lat: 3.4526, lng: -76.532 })).toBeCloseTo(111.2, 0);
  });
});
