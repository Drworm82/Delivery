import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'

import { JwtService } from '@nestjs/jwt'

import * as bcrypt from 'bcrypt'

import { PrismaService } from '../prisma/prisma.service'

import { RegisterDto } from './dto/register.dto'
import { LoginDto } from './dto/login.dto'

import { UserRole } from '@prisma/client'

const BCRYPT_ROUNDS = 12

@Injectable()
export class AuthService {

  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  /* #########################################################
     REGISTER
  ######################################################### */

  async register(dto: RegisterDto) {

    const existing =
      await this.prisma.user.findUnique({

        where: {
          email: dto.email,
        },
      })

    if (existing) {

      throw new ConflictException(
        'Email already registered',
      )
    }

    /* -----------------------------------------------------
       Role safety: public registration cannot create
       SUPER_ADMIN
    ----------------------------------------------------- */

    let role = dto.role ?? UserRole.STORE_ADMIN

    if (role === UserRole.SUPER_ADMIN) {

      role = UserRole.STORE_ADMIN
    }

    if (
      role !== UserRole.DRIVER
      &&
      role !== UserRole.STORE_ADMIN
    ) {

      role = UserRole.STORE_ADMIN
    }

    /* -----------------------------------------------------
       Hash password
    ----------------------------------------------------- */

    const hashed =
      await bcrypt.hash(
        dto.password,
        BCRYPT_ROUNDS,
      )

    /* -----------------------------------------------------
       Create user
    ----------------------------------------------------- */

    const user =
      await this.prisma.user.create({

        data: {
          email: dto.email,
          name: dto.name,
          password: hashed,
          role,
          storeId: dto.storeId ?? null,
        },
      })

    const token =
      this.signToken(user)

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        storeId: user.storeId,
      },
      token,
    }
  }

  /* #########################################################
     LOGIN
  ######################################################### */

  async login(dto: LoginDto) {

    const user =
      await this.prisma.user.findUnique({

        where: {
          email: dto.email,
        },
      })

    if (!user) {

      throw new UnauthorizedException(
        'Invalid credentials',
      )
    }

    const valid =
      await bcrypt.compare(
        dto.password,
        user.password,
      )

    if (!valid) {

      throw new UnauthorizedException(
        'Invalid credentials',
      )
    }

    const token =
      this.signToken(user)

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        storeId: user.storeId,
      },
      token,
    }
  }

  /* #########################################################
     SEED SUPER ADMIN (non-production only)
  ######################################################### */

  async seedSuperAdmin() {

    if (
      process.env.NODE_ENV === 'production'
    ) {

      return
    }

    const count =
      await this.prisma.user.count()

    if (count > 0) {

      return
    }

    const hashed =
      await bcrypt.hash(
        'admin123',
        BCRYPT_ROUNDS,
      )

    await this.prisma.user.create({

      data: {
        email: 'admin@tiendita.com',
        name: 'Super Admin',
        password: hashed,
        role: UserRole.SUPER_ADMIN,
      },
    })

    console.log(
      '\n✨ SUPER_ADMIN seeded: admin@tiendita.com / admin123\n',
    )
  }

  /* #########################################################
     SIGN TOKEN
  ######################################################### */

  signToken(user: {
    id: string
    email: string
    role: string
    storeId: string | null
  }) {

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      storeId: user.storeId,
    }

    return this.jwt.sign(payload)
  }
}
