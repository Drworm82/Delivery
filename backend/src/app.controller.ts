import {
  Body,
  Controller,
  Get,
  HttpException,
  Param,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common'

import type { Response } from 'express'

import {

  exec,

  execSync,

} from 'child_process'

import { PrismaClient, UserRole } from '@prisma/client'

import { JwtAuthGuard } from './auth/guard/jwt-auth.guard'
import { RolesGuard } from './auth/guard/roles.guard'
import { Roles } from './auth/decorator/roles.decorator'

@Controller()
export class AppController {
  prisma = new PrismaClient()

  /* ##############################################
     ROOT
  ############################################## */

  @Get()
  getHello() {

    return {
      ok: true,
    }
  }

  /* ##############################################
     HEARTBEAT
  ############################################## */

  @Post('heartbeat')
  async heartbeat(
    @Body() body: any,
  ) {

    console.log(
      'HEARTBEAT:',
      body.storeId,
    )

    const backend =
      body.pm2?.find(
        (p) => p.name === 'backend'
      )

    const admin =
      body.pm2?.find(
        (p) => p.name === 'admin'
      )

    const driver =
      body.pm2?.find(
        (p) => p.name === 'driver'
      )

    await this.prisma.storeStatus.upsert({

      where: {
        storeId: body.storeId,
      },

      update: {

        hostname:
          body.hostname,

        ip:
          body.network?.ip,

        uptime:
          body.uptime,

        memoryUsed:
          BigInt(
            body.memory?.used || 0
          ),

        memoryTotal:
          BigInt(
            body.memory?.total || 0
          ),

        cpuUsage:
          body.cpu?.usage,

        backendStatus:
          backend?.status,

        adminStatus:
          admin?.status,

        driverStatus:
          driver?.status,

        lastSeen:
          new Date(),
      },

      create: {

        storeId:
          body.storeId,

        hostname:
          body.hostname,

        ip:
          body.network?.ip,

        uptime:
          body.uptime,

        memoryUsed:
          BigInt(
            body.memory?.used || 0
          ),

        memoryTotal:
          BigInt(
            body.memory?.total || 0
          ),

        cpuUsage:
          body.cpu?.usage,

        backendStatus:
          backend?.status,

        adminStatus:
          admin?.status,

        driverStatus:
          driver?.status,
      },
    })

    return {

      ok: true,

      saved: true,
    }
  }

  /* ##############################################
     STORES
  ############################################## */

  @Get('stores')
  async stores() {

    const stores =
      await this.prisma.storeStatus.findMany({

        orderBy: {
          lastSeen: 'desc',
        },
      })

    return JSON.parse(

      JSON.stringify(

        stores,

        (_, value) =>

          typeof value === 'bigint'
            ? value.toString()
            : value,
      ),
    )
  }

  /* ##############################################
     WHATSAPP VERIFY
  ############################################## */

  @Get('webhook')
  verifyWebhook(

    @Query('hub.mode')
    mode: string,

    @Query('hub.verify_token')
    token: string,

    @Query('hub.challenge')
    challenge: string,

    @Res()
    res: Response,
  ) {

    const VERIFY_TOKEN =
      'tiendita_verify'

    if (

      mode ===
        'subscribe'

      &&

      token ===
        VERIFY_TOKEN
    ) {

      return res
        .status(200)
        .send(challenge)
    }

    return res
      .sendStatus(403)
  }

  /* ##############################################
     SHUTDOWN
  ############################################## */

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  @Post('restart/:service')
restartService(
  @Param('service')
  service: string,
) {

  const allowed = [

    'backend',
    'admin',
    'driver',
  ]

  if (
    !allowed.includes(service)
  ) {

    return {
      ok: false,
      error: 'Invalid service',
    }
  }

  exec(
    `pm2 restart ${service}`
  )

  return {

    ok: true,

    restarted:
      service,
  }
}
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SUPER_ADMIN)
@Get('logs/:service')
getLogs(

  @Param('service')
  service: string,
) {

  const allowed = [

    'backend',
    'admin',
    'driver',
  ]

  if (
    !allowed.includes(service)
  ) {

    return {
      ok: false,
      error: 'Invalid service',
    }
  }

  try {

    const logs = execSync(

      `pm2 logs ${service} --lines 30 --nostream`,

      {
        encoding: 'utf8',
      }
    )

    return {

      ok: true,

      service,

      logs,
    }

  } catch (err: any) {

    return {

      ok: false,

      error:
        err.message,
    }
  }
}
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SUPER_ADMIN)
@Post('shutdown')
shutdown() {
  // TODO: Re-enable only after hardened auth and confirmation flow exist.
  throw new HttpException(
    { message: 'Shutdown endpoint temporarily disabled for safety' },
    503,
  )

  exec(
    'sudo /usr/sbin/shutdown now'
  )

  return {
    success: true,
  }
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SUPER_ADMIN)
@Post('deploy/backend')
deployBackend() {

  exec(

    `
cd /srv/tiendita/backend && \
git pull && \
npm install && \
npx prisma generate && \
pm2 restart backend
    `
  )

  return {

    ok: true,

    deploy: 'started',
  }
}
}
