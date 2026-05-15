import { Module } from '@nestjs/common'

import { WhatsappController } from './whatsapp.controller'
import { WhatsappService } from './whatsapp.service'

import { OrdersModule } from '../orders/orders.module'

@Module({

  imports: [
    OrdersModule,
  ],

  controllers: [
    WhatsappController,
  ],

  providers: [
    WhatsappService,
  ],
})
export class WhatsappModule {}
