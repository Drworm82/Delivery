import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma/prisma.module';
import { OrdersModule } from '../orders/orders.module';

import { SyntheticController } from './synthetic.controller';
import { SyntheticService } from './synthetic.service';

@Module({

  imports: [
    PrismaModule,
    OrdersModule,
  ],

  controllers: [
    SyntheticController,
  ],

  providers: [
    SyntheticService,
  ],
})
export class SyntheticModule {}
