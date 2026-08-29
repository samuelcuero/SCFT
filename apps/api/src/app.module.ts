import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FleetModule } from './fleet/fleet.module';
import { TelemetryModule } from './telemetry/telemetry.module';
import { PrismaService } from './prisma/prisma.service';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    FleetModule,
    TelemetryModule,
  ],
  controllers: [],
  providers: [PrismaService],
})
export class AppModule {}
