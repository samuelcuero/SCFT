import { BadRequestException } from '@nestjs/common';
import { normalizeOsmAndQuery, readOsmAndCredential } from './osmand.dto';

const credential = 'sctf_test_tracker_credential';
const base = {
  id: credential,
  timestamp: '1767268800',
  lat: '3.4516',
  lon: '-76.5320',
  accuracy: '8.5',
};

describe('OsmAnd telemetry normalization', () => {
  it('normalizes Traccar units and optional measurements', () => {
    const result = normalizeOsmAndQuery({
      ...base,
      speed: '10',
      bearing: '271.4',
      altitude: '1012.5',
      batt: '74.6',
    }, 42n);
    expect(result).toMatchObject({
      lat: 3.4516,
      lng: -76.532,
      precisionM: 8.5,
      velocidadKmh: 18.52,
      rumbo: 271,
      altitudM: 1012.5,
      nivelBateria: 75,
      reportedValid: true,
    });
    expect(result.payloadOriginal).not.toHaveProperty('id');
    expect(JSON.stringify(result)).not.toContain(credential);
  });

  it('accepts epoch seconds, milliseconds, and ISO timestamps deterministically', () => {
    const seconds = normalizeOsmAndQuery(base, 42n);
    const milliseconds = normalizeOsmAndQuery({ ...base, timestamp: '1767268800000' }, 42n);
    const iso = normalizeOsmAndQuery({ ...base, timestamp: '2026-01-01T12:00:00.000Z' }, 42n);
    expect(seconds.idMensaje).toBe(milliseconds.idMensaje);
    expect(milliseconds.idMensaje).toBe(iso.idMensaje);
    expect(seconds.idMensaje).toHaveLength(64);
  });

  it('preserves the sender validity flag for quality classification', () => {
    expect(normalizeOsmAndQuery({ ...base, valid: 'false' }, 42n).reportedValid).toBe(false);
    expect(normalizeOsmAndQuery({ ...base, valid: '0' }, 42n).reportedValid).toBe(false);
  });

  it('rejects missing credentials and malformed protocol fields', () => {
    expect(() => readOsmAndCredential({})).toThrow(BadRequestException);
    expect(() => normalizeOsmAndQuery({ ...base, lat: 'not-a-number' }, 42n)).toThrow(BadRequestException);
  });
});
