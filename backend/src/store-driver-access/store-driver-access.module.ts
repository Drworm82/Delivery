import { Module } from '@nestjs/common'
import { StoreDriverAccessController } from './store-driver-access.controller'
import { StoreDriverAccessService } from './store-driver-access.service'
import { PrismaModule } from '../prisma/prisma.module'

@Module({
  imports: [PrismaModule],
  controllers: [StoreDriverAccessController],
  providers: [StoreDriverAccessService],
  exports: [StoreDriverAccessService],
})
export class StoreDriverAccessModule {}
