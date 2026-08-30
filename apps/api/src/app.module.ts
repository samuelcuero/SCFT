import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthModule } from './health/health.module';
import { FleetModule } from './fleet/fleet.module';
import { TelemetryModule } from './telemetry/telemetry.module';
import { OperationsModule } from './operations/operations.module';
import { MaintenanceModule } from './maintenance/maintenance.module';
import { FinanceModule } from './finance/finance.module';
import { PrismaService } from './prisma/prisma.service';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    HealthModule,
    FleetModule,
    TelemetryModule,
    OperationsModule,
    MaintenanceModule,
    FinanceModule,
  ],
  controllers: [],
  providers: [PrismaService],
})
export class AppModule {}
