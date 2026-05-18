import {
  Controller,
  Get,
  Param,
  UseGuards,
} from '@nestjs/common'

import { UserRole } from '@prisma/client'

import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard'
import { RolesGuard } from '../auth/guard/roles.guard'
import { Roles } from '../auth/decorator/roles.decorator'

import { UsersService } from './users.service'

@Controller('users')
export class UsersController {

  constructor(
    private readonly usersService: UsersService,
  ) {}

  @Get('drivers')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async findAllDrivers() {

    return this.usersService.findAllDrivers()
  }

  @Get('drivers/:id/metrics')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  async getDriverMetrics(
    @Param('id') id: string,
  ) {

    return this.usersService.getDriverMetrics(id)
  }
}
