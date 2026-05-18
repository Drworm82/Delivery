import { Module } from '@nestjs/common'
import { StoreConfigController } from './store-config.controller'
import { StoreConfigService } from './store-config.service'
import { PrismaModule } from '../prisma/prisma.module'

@Module({
  imports: [PrismaModule],
  controllers: [StoreConfigController],
  providers: [StoreConfigService],
  exports: [StoreConfigService],
})
export class StoreConfigModule {}
