import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common'

import { AuthService } from './auth.service'

import { RegisterDto } from './dto/register.dto'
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

  @Post('register')
  async register(
    @Body() dto: RegisterDto,
  ) {

    return this.authService.register(dto)
  }

  /* #########################################################
     LOGIN
  ######################################################### */

  @Post('login')
  async login(
    @Body() dto: LoginDto,
  ) {

    return this.authService.login(dto)
  }

  /* #########################################################
     PROFILE (requires auth)
  ######################################################### */

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  getProfile(
    @Req() req: any,
  ) {

    return req.user
  }
}
