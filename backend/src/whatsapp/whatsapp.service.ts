import { Injectable } from '@nestjs/common'

import { OrdersService } from '../orders/orders.service'

import { ConversationEngine } from './conversation.engine'

@Injectable()
export class WhatsappService {

  constructor(

    private readonly ordersService:
    OrdersService,

  ) {}

  /* #########################################################
     HANDLE INCOMING EVENTS
  ######################################################### */

  async handleIncoming(body: any) {

    console.log(
      '\n📲 WHATSAPP EVENT:\n',
    )

    console.log(

      JSON.stringify(
        body,
        null,
        2,
      ),
    )

    const message =

      body
        ?.entry?.[0]
        ?.changes?.[0]
        ?.value?.messages?.[0]

    if (!message) {
      return
    }

    if (message.type !== 'text') {
      return
    }

    const from =
      message.from

    const text =
      message.text.body

    console.log(
      '\n📝 MESSAGE:',
      text,
    )

    /* #######################################################
       CONVERSATION ENGINE
    ####################################################### */

    const response =

      ConversationEngine
        .handleMessage(text)

    console.log(
      '\n🤖 BOT RESPONSE:\n',
    )

    console.log(response)

    /* #######################################################
       SEND WHATSAPP MESSAGE
    ####################################################### */

    await this.sendTextMessage(

      from,

      response,
    )
  }

  /* #########################################################
     SEND TEXT MESSAGE
  ######################################################### */

  async sendTextMessage(

    to: string,

    text: string,

  ) {

    const url =

      `https://graph.facebook.com/v22.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`

    const response =

      await fetch(

        url,

        {
          method: 'POST',

          headers: {

            Authorization:
              `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,

            'Content-Type':
              'application/json',
          },

          body: JSON.stringify({

            messaging_product:
              'whatsapp',

            to,

            type:
              'text',

            text: {
              body: text,
            },
          }),
        },
      )

    const data =
      await response.json()

    console.log(
      '\n📤 WHATSAPP RESPONSE:\n',
    )

    console.log(
      JSON.stringify(
        data,
        null,
        2,
      ),
    )
  }
}
