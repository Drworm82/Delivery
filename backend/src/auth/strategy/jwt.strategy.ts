import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'

import { PassportStrategy } from '@nestjs/passport'

import {
  ExtractJwt,
  Strategy,
} from 'passport-jwt'

import { PrismaService } from '../../prisma/prisma.service'

export interface JwtPayload {
  sub: string
  email: string
  role: string
  storeId: string | null
}

@Injectable()
export class JwtStrategy
  extends PassportStrategy(Strategy) {

  constructor(
    private prisma: PrismaService,
  ) {
    super({

      jwtFromRequest:
        ExtractJwt.fromAuthHeaderAsBearerToken(),

      ignoreExpiration: false,

      secretOrKey:
        process.env.JWT_SECRET!,
    })
  }

  async validate(
    payload: JwtPayload,
  ) {

    const user =
      await this.prisma.user.findUnique({

        where: {
          id: payload.sub,
        },
      })

    if (!user) {

      throw new UnauthorizedException()
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      storeId: user.storeId,
      vehicle: user.vehicle,
      isAvailable: user.isAvailable,
      pauseReason: user.pauseReason ?? undefined,
      maxWeightKg: user.maxWeightKg ?? undefined,
    }
  }
}
