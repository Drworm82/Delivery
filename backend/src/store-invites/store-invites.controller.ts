import { Controller, Post, Get, Param, Req, UseGuards, ForbiddenException } from '@nestjs/common'
import { SkipThrottle } from '@nestjs/throttler'
import { StoreInvitesService } from './store-invites.service'
import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard'

@Controller('store-invites')
export class StoreInvitesController {
  constructor(private readonly service: StoreInvitesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@Req() req: any) {
    if (req.user.role !== 'STORE_ADMIN') {
      throw new ForbiddenException('Solo tenderos pueden generar invites')
    }
    if (!req.user.storeId) {
      throw new ForbiddenException('Tu cuenta no tiene tienda asignada')
    }
    return this.service.createInvite(req.user.id, req.user.role, req.user.storeId)
  }

  @SkipThrottle()
  @Get('validate/:token')
  async validate(@Param('token') token: string) {
    return this.service.validateToken(token)
  }
}
