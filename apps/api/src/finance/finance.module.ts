import { Module } from '@nestjs/common';
import { FinanceController } from './finance.controller';
import { FinanceService } from './finance.service';
import { LocalActorModule } from '../actors/local-actor.module';

@Module({
  controllers: [FinanceController],
  imports: [LocalActorModule],
  providers: [FinanceService],
  exports: [FinanceService],
})
export class FinanceModule {}
