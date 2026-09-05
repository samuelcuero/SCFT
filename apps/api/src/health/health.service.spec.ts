import { Test, TestingModule } from '@nestjs/testing';
import { HealthService } from './health.service';
import { PrismaService } from '../prisma/prisma.service';

describe('HealthService', () => {
  let service: HealthService;
  let prismaService: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HealthService,
        {
          provide: PrismaService,
          useValue: {
            client: {
              $queryRaw: jest.fn()
                .mockResolvedValueOnce([{ name: 'sctf_schema_migrations' }])
                .mockResolvedValueOnce([{ count: 7n }]),
            },
          },
        },
      ],
    }).compile();

    service = module.get<HealthService>(HealthService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('check', () => {
    it('should return ok status when database is connected', async () => {
      const result = await service.check();

      expect(result.status).toBe('ok');
      expect(result.database).toBe('connected');
      expect(result.timestamp).toBeDefined();
      expect(result.uptime).toBeDefined();
      expect(result.version).toBeDefined();
    });

    it('should return error status when database is disconnected', async () => {
      prismaService.client.$queryRaw = jest.fn().mockRejectedValue(new Error('Connection failed'));

      const result = await service.check();

      expect(result.status).toBe('error');
      expect(result.database).toBe('disconnected');
    });

    it('should report an unmigrated database separately', async () => {
      prismaService.client.$queryRaw = jest.fn().mockResolvedValue([{ name: null }]);

      const result = await service.ready();

      expect(result.status).toBe('error');
      expect(result.database).toBe('unmigrated');
    });
  });
});
