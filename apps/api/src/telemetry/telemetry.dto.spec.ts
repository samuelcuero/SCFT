import { TelemetryPositionSchema, TelemetryBatchSchema } from './dto/telemetry.dto';

describe('Telemetry DTOs', () => {
  describe('TelemetryPositionSchema', () => {
    const validPosition = {
      idMensaje: 'msg-001',
      tDispositivo: '2026-08-30T20:00:00.000Z',
      lat: 4.6097,
      lng: -74.0817,
      precisionM: 10.5,
    };

    it('should validate a valid position', () => {
      const result = TelemetryPositionSchema.safeParse(validPosition);
      expect(result.success).toBe(true);
    });

    it('should reject invalid latitude', () => {
      const result = TelemetryPositionSchema.safeParse({
        ...validPosition,
        lat: 91,
      });
      expect(result.success).toBe(false);
    });

    it('should reject invalid longitude', () => {
      const result = TelemetryPositionSchema.safeParse({
        ...validPosition,
        lng: -181,
      });
      expect(result.success).toBe(false);
    });

    it('should reject empty idMensaje', () => {
      const result = TelemetryPositionSchema.safeParse({
        ...validPosition,
        idMensaje: '',
      });
      expect(result.success).toBe(false);
    });

    it('should accept optional fields', () => {
      const result = TelemetryPositionSchema.safeParse({
        ...validPosition,
        velocidadKmh: 60,
        rumbo: 180,
        altitudM: 2600,
        movimiento: true,
        nivelBateria: 85,
      });
      expect(result.success).toBe(true);
    });
  });

  describe('TelemetryBatchSchema', () => {
    it('should validate a valid batch', () => {
      const result = TelemetryBatchSchema.safeParse({
        positions: [
          {
            idMensaje: 'msg-001',
            tDispositivo: '2026-08-30T20:00:00.000Z',
            lat: 4.6097,
            lng: -74.0817,
            precisionM: 10.5,
          },
        ],
      });
      expect(result.success).toBe(true);
    });

    it('should reject empty batch', () => {
      const result = TelemetryBatchSchema.safeParse({
        positions: [],
      });
      expect(result.success).toBe(false);
    });

    it('should reject batch exceeding 100 items', () => {
      const positions = Array.from({ length: 101 }, (_, i) => ({
        idMensaje: `msg-${i}`,
        tDispositivo: '2026-08-30T20:00:00.000Z',
        lat: 4.6097,
        lng: -74.0817,
        precisionM: 10.5,
      }));

      const result = TelemetryBatchSchema.safeParse({ positions });
      expect(result.success).toBe(false);
    });
  });
});
