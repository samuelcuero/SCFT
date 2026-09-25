import { Module } from '@nestjs/common';
import { MaintenanceController } from './maintenance.controller';
import { MaintenanceService } from './maintenance.service';
import { LocalActorModule } from '../actors/local-actor.module';

@Module({
  controllers: [MaintenanceController],
  imports: [LocalActorModule],
  providers: [MaintenanceService],
  exports: [MaintenanceService],
})
export class MaintenanceModule {}
