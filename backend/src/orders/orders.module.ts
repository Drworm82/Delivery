import { Module } from '@nestjs/common'

import { OrdersController } from './orders.controller'
import { OrdersService } from './orders.service'

import { PrismaModule } from '../prisma/prisma.module'
import { AuditModule } from '../audit/audit.module'
import { StoreDriverAccessModule } from '../store-driver-access/store-driver-access.module'
import { StoreConfigModule } from '../store-config/store-config.module'

@Module({

  imports: [
    PrismaModule,
    AuditModule,
    StoreDriverAccessModule,
    StoreConfigModule,
  ],

  controllers: [
    OrdersController,
  ],

  providers: [
    OrdersService,
  ],

  exports: [
    OrdersService,
  ],
})
export class OrdersModule {}
