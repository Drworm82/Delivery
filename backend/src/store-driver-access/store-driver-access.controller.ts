import { Controller, Post, Get, Param, Body, UseGuards, Req } from '@nestjs/common'
import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard'
import { RolesGuard } from '../auth/guard/roles.guard'
import { Roles } from '../auth/decorator/roles.decorator'
import { StoreDriverAccessService } from './store-driver-access.service'
import { LookupDriverDto } from './dto/lookup-driver.dto'
import { UserRole } from '@prisma/client'

@Controller('store-driver-access')
@UseGuards(JwtAuthGuard, RolesGuard)
export class StoreDriverAccessController {
  constructor(private readonly service: StoreDriverAccessService) {}

  @Post('lookup')
  @Roles(UserRole.STORE_ADMIN, UserRole.SUPER_ADMIN)
  async lookup(@Body() dto: LookupDriverDto) {
    return this.service.lookupDriver(dto.email, dto.phone)
  }

  @Post(':driverId/approve')
  @Roles(UserRole.STORE_ADMIN, UserRole.SUPER_ADMIN)
  async approve(@Param('driverId') driverId: string, @Req() req: any) {
    const storeId = req.user.storeId
    if (!storeId) throw new Error('Debes tener una tienda asignada para aprobar repartidores')
    return this.service.approve(driverId, storeId, req.user.id)
  }

  @Post(':driverId/revoke')
  @Roles(UserRole.STORE_ADMIN, UserRole.SUPER_ADMIN)
  async revoke(@Param('driverId') driverId: string, @Req() req: any) {
    const storeId = req.user.storeId
    if (!storeId) throw new Error('Debes tener una tienda asignada para revocar acceso')
    return this.service.revoke(driverId, storeId)
  }

  @Post(':driverId/block')
  @Roles(UserRole.STORE_ADMIN, UserRole.SUPER_ADMIN)
  async block(@Param('driverId') driverId: string, @Req() req: any) {
    const storeId = req.user.storeId
    if (!storeId) throw new Error('Debes tener una tienda asignada para bloquear repartidores')
    return this.service.block(driverId, storeId)
  }

  @Get('store')
  @Roles(UserRole.STORE_ADMIN, UserRole.SUPER_ADMIN)
  async getStoreAccess(@Req() req: any) {
    const storeId = req.user.storeId
    if (!storeId) throw new Error('Debes tener una tienda asignada')
    return this.service.getStoreAccess(storeId)
  }

  @Get('my')
  @Roles(UserRole.DRIVER)
  async getMyAccess(@Req() req: any) {
    return this.service.getMyAccess(req.user.id)
  }

  @Get('signals/:driverId')
  @Roles(UserRole.STORE_ADMIN, UserRole.SUPER_ADMIN)
  async getTrustSignals(@Param('driverId') driverId: string) {
    return this.service.getTrustSignals(driverId)
  }
}
