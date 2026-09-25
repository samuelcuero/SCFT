import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthModule } from './health/health.module';
import { FleetModule } from './fleet/fleet.module';
import { TelemetryModule } from './telemetry/telemetry.module';
import { OperationsModule } from './operations/operations.module';
import { MaintenanceModule } from './maintenance/maintenance.module';
import { FinanceModule } from './finance/finance.module';
import { PrismaModule } from './prisma/prisma.module';
import { APP_GUARD } from '@nestjs/core';
import { ManagementAuthGuard } from './auth/management-auth.guard';
import { DriversModule } from './drivers/drivers.module';
import { DevicesModule } from './devices/devices.module';
import { validateEnvironment } from './config/environment';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    PrismaModule,
    HealthModule,
    FleetModule,
    DriversModule,
    DevicesModule,
    TelemetryModule,
    OperationsModule,
    MaintenanceModule,
    FinanceModule,
  ],
  controllers: [],
  providers: [{ provide: APP_GUARD, useClass: ManagementAuthGuard }],
})
export class AppModule {}
