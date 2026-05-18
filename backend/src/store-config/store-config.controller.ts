import { Controller, Get, Put, Param, Body, Req, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard'
import { RolesGuard } from '../auth/guard/roles.guard'
import { Roles } from '../auth/decorator/roles.decorator'
import { StoreConfigService } from './store-config.service'
import { UpdateStoreConfigDto } from './dto/update-store-config.dto'
import { UserRole } from '@prisma/client'

@Controller('store-config')
@UseGuards(JwtAuthGuard, RolesGuard)
export class StoreConfigController {
  constructor(private readonly service: StoreConfigService) {}

  @Get('my')
  @Roles(UserRole.STORE_ADMIN, UserRole.SUPER_ADMIN)
  async getMyConfig(@Req() req: any) {
    const storeId = req.user.storeId
    if (!storeId) throw new Error('Debes tener una tienda asignada')
    return this.service.getConfig(storeId)
  }

  @Put()
  @Roles(UserRole.STORE_ADMIN, UserRole.SUPER_ADMIN)
  async upsertConfig(@Req() req: any, @Body() dto: UpdateStoreConfigDto) {
    const storeId = req.user.storeId
    if (!storeId) throw new Error('Debes tener una tienda asignada')
    return this.service.upsertConfig(storeId, dto)
  }

  @Get(':storeId')
  @Roles(UserRole.SUPER_ADMIN)
  async getConfig(@Param('storeId') storeId: string) {
    return this.service.getConfig(storeId)
  }
}
