import { Module } from '@nestjs/common';
import { FleetController } from './fleet.controller';
import { FleetService } from './fleet.service';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  controllers: [FleetController],
  providers: [FleetService, PrismaService],
  exports: [FleetService],
})
export class FleetModule {}
