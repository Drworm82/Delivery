import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common'

import { SkipThrottle, Throttle } from '@nestjs/throttler'

import { AuthService } from './auth.service'

import { RegisterDto } from './dto/register.dto'
import { RegisterDriverDto } from './dto/register-driver.dto'
import { LoginDto } from './dto/login.dto'

import { JwtAuthGuard } from './guard/jwt-auth.guard'

@Controller('auth')
export class AuthController {

  constructor(
    private readonly authService: AuthService,
  ) {}

  /* #########################################################
     REGISTER
  ######################################################### */

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('register')
  async register(
    @Body() dto: RegisterDto,
  ) {

    return this.authService.register(dto)
  }

  /* #########################################################
     REGISTER DRIVER
  ######################################################### */

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('register-driver')
  async registerDriver(
    @Body() dto: RegisterDriverDto,
  ) {

    return this.authService.registerDriver(dto)
  }

  /* #########################################################
     LOGIN
  ######################################################### */

  @Post('login')
  @Throttle({ default: { limit: 10, ttl: 300000 } })
  async login(
    @Body() dto: LoginDto,
  ) {

    return this.authService.login(dto)
  }

  /* #########################################################
     PROFILE (requires auth)
  ######################################################### */

  @SkipThrottle()
  @Get('profile')
  @UseGuards(JwtAuthGuard)
  getProfile(
    @Req() req: any,
  ) {

    return req.user
  }

  /* #########################################################
     AVAILABILITY (DRIVER only)
  ######################################################### */

  @Patch('availability')
  @UseGuards(JwtAuthGuard)
  async updateAvailability(
    @Req() req: any,
    @Body() body: { isAvailable: boolean; pauseReason?: string },
  ) {

    if (req.user.role !== 'DRIVER') {

      throw new ForbiddenException(
        'Only drivers can update availability',
      )
    }

    return this.authService.updateAvailability(
      req.user.id,
      body.isAvailable,
      body.pauseReason,
    )
  }
}
