import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core'

import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler'

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { ProductsModule } from './products/products.module';
import { OrdersModule } from './orders/orders.module';
import { DeliveryModule } from './delivery/delivery.module';
import { WhatsappModule } from './whatsapp/whatsapp.module';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { AuditModule } from './audit/audit.module';
import { StoreDriverAccessModule } from './store-driver-access/store-driver-access.module';
import { StoreConfigModule } from './store-config/store-config.module';
import { TrackingModule } from './tracking/tracking.module';
import { TicketsModule } from './tickets/tickets.module';
import { StoreInvitesModule } from './store-invites/store-invites.module';

import { SyntheticModule } from './synthetic/synthetic.module';

@Module({
  imports: [

    ThrottlerModule.forRoot([{
      ttl: 60,
      limit: 300,
    }]),

    ProductsModule,
    OrdersModule,
    DeliveryModule,
    WhatsappModule,
    PrismaModule,
    AuthModule,
    UsersModule,
    AuditModule,
    StoreDriverAccessModule,
    StoreConfigModule,
    TrackingModule,
    TicketsModule,
    StoreInvitesModule,
    SyntheticModule,
  ],

  controllers: [
    AppController,
  ],

  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
