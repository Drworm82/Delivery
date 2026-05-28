import { Module } from '@nestjs/common'
import { StoreInvitesController } from './store-invites.controller'
import { StoreInvitesService } from './store-invites.service'
import { PrismaModule } from '../prisma/prisma.module'

@Module({
  imports: [PrismaModule],
  controllers: [StoreInvitesController],
  providers: [StoreInvitesService],
  exports: [StoreInvitesService],
})
export class StoreInvitesModule {}
