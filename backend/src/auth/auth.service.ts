import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'

import { JwtService } from '@nestjs/jwt'

import * as bcrypt from 'bcrypt'

import { PrismaService } from '../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import { StoreInvitesService } from '../store-invites/store-invites.service'

import { RegisterDto } from './dto/register.dto'
import { RegisterDriverDto } from './dto/register-driver.dto'
import { LoginDto } from './dto/login.dto'

import { UserRole } from '@prisma/client'

const BCRYPT_ROUNDS = 12

@Injectable()
export class AuthService {

  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private audit: AuditService,
    private storeInvitesService: StoreInvitesService,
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
       Public registration always creates STORE_ADMIN.
       DRIVER and SUPER_ADMIN must use dedicated flows.
    ----------------------------------------------------- */

    const role = UserRole.STORE_ADMIN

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
        vehicle: user.vehicle,
        isAvailable: user.isAvailable,
        pauseReason: user.pauseReason ?? undefined,
        maxWeightKg: user.maxWeightKg ?? undefined,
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
        vehicle: user.vehicle,
        isAvailable: user.isAvailable,
        pauseReason: user.pauseReason ?? undefined,
        maxWeightKg: user.maxWeightKg ?? undefined,
      },
      token,
    }
  }

  /* #########################################################
     REGISTER DRIVER
  ######################################################### */

  async registerDriver(dto: RegisterDriverDto) {

    let invite: any
    if (dto.inviteToken) {
      invite = await this.storeInvitesService.validateToken(dto.inviteToken)
    }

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

    const hashed =
      await bcrypt.hash(
        dto.password,
        BCRYPT_ROUNDS,
      )

    const vehicle = dto.vehicle

    const user =
      await this.prisma.user.create({

        data: {
          email: dto.email,
          name: dto.name,
          password: hashed,
          role: UserRole.DRIVER,
          phone: dto.phone ?? null,
          vehicle,
          maxWeightKg:
            dto.maxWeightKg
            ?? (
              vehicle.toLowerCase().includes('moto')
                ? 80
                : vehicle.toLowerCase().includes('auto')
                  ? 300
                  : vehicle.toLowerCase().includes('carga')
                    ? 25
                    : 8
            ),
        },
      })

    if (dto.inviteToken) {
      await this.storeInvitesService.markUsed(dto.inviteToken)
      if (invite.referrerStoreId) {
        await this.prisma.user.update({
          where: { id: user.id },
          data: { storeId: invite.referrerStoreId },
        })
        user.storeId = invite.referrerStoreId
      }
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
        vehicle: user.vehicle,
        isAvailable: user.isAvailable,
        pauseReason: user.pauseReason ?? undefined,
        maxWeightKg: user.maxWeightKg ?? undefined,
      },
      token,
    }
  }

  /* #########################################################
     UPDATE AVAILABILITY
  ######################################################### */

  async updateAvailability(
    userId: string,
    isAvailable: boolean,
    pauseReason?: string,
  ) {

    const user =
      await this.prisma.user.findUnique({

        where: { id: userId },
        select: {
          lastAvailabilityToggleAt: true,
          availabilityToggleCount: true,
        },
      })

    /* -------------------------------------------------
        Availability toggle cooldown:
        If >= 5 toggles in the last 10 min, reject
    ------------------------------------------------- */

    const now = Date.now()
    const lastToggle = user?.lastAvailabilityToggleAt
    const toggleCount = user?.availabilityToggleCount ?? 0

    if (lastToggle && (now - lastToggle.getTime()) < 600000) {

      if (toggleCount >= 5) {

        throw new BadRequestException(
          'Demasiados cambios de disponibilidad. Espera 10 minutos.',
        )
      }
    }

    const result =
      await this.prisma.user.update({

        where: { id: userId },

        data: {
          isAvailable,
          pauseReason: isAvailable ? null : (pauseReason ?? null),
          lastActiveAt: new Date(),
          lastAvailabilityToggleAt: new Date(),
          availabilityToggleCount: lastToggle && (now - lastToggle.getTime()) < 600000
            ? toggleCount + 1
            : 1,
        },

        select: {
          id: true,
          isAvailable: true,
          pauseReason: true,
        },
      })

    this.audit.log({

      actorUserId: userId,
      actorRole: 'DRIVER',
      action: 'availability_changed',
      entityType: 'user',
      entityId: userId,
      metadata: {
        isAvailable,
        pauseReason: isAvailable ? null : (pauseReason ?? null),
      },
    })

    return result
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
