import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { LocalActorService } from './local-actor.service';

@Module({
  imports: [PrismaModule],
  providers: [LocalActorService],
  exports: [LocalActorService],
})
export class LocalActorModule {}
