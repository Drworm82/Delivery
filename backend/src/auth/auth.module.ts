import {
  Module,
  OnModuleInit,
} from '@nestjs/common'

import { JwtModule } from '@nestjs/jwt'

import { AuthController } from './auth.controller'
import { AuthService } from './auth.service'

import { JwtStrategy } from './strategy/jwt.strategy'
import { AuditModule } from '../audit/audit.module'
import { StoreInvitesModule } from '../store-invites/store-invites.module'

@Module({

  imports: [

    StoreInvitesModule,

    AuditModule,

    JwtModule.register({

      secret:
        process.env.JWT_SECRET,

      signOptions: {

        expiresIn:
          (process.env.JWT_EXPIRES_IN ?? '7d') as string & number as any,
      },
    }),
  ],

  controllers: [
    AuthController,
  ],

  providers: [
    AuthService,
    JwtStrategy,
  ],

  exports: [
    AuthService,
  ],
})
export class AuthModule
  implements OnModuleInit {

  constructor(
    private authService: AuthService,
  ) {}

  async onModuleInit() {

    await this.authService.seedSuperAdmin()
  }
}
