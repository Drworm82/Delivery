import {
  Body,
  Controller,
  Get,
  Post,
  Query,
} from '@nestjs/common'

import { WhatsappService } from './whatsapp.service'

@Controller('whatsapp')
export class WhatsappController {

  constructor(

    private readonly whatsappService:
    WhatsappService,

  ) {}

  /* #########################################################
     VERIFY WEBHOOK
  ######################################################### */

  @Get('webhook')
  verify(

    @Query('hub.mode')
    mode: string,

    @Query('hub.verify_token')
    token: string,

    @Query('hub.challenge')
    challenge: string,

  ) {

    if (

      mode === 'subscribe'

      &&

      token === process.env.WHATSAPP_VERIFY_TOKEN
    ) {

      return challenge
    }

    return 'verification failed'
  }

  /* #########################################################
     RECEIVE EVENTS
  ######################################################### */

  @Post('webhook')
  async receive(

    @Body()
    body: any,

  ) {

    await this.whatsappService
      .handleIncoming(body)

    return {
      success: true,
    }
  }
}
