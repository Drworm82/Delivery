export class ConversationEngine {

  /* #########################################################
     MAIN ENTRY
  ######################################################### */

  static handleMessage(

    text: string,

  ) {

    const normalized =

      text
        .trim()
        .toLowerCase()

    /* #######################################################
       GREETING
    ####################################################### */

    if (

      normalized === 'hola'

      ||

      normalized === 'menu'

      ||

      normalized === 'inicio'
    ) {

      return `
🛒 OpenClaw Commerce

👋 Bienvenido

━━━━━━━━━━

1️⃣ Ver productos
2️⃣ Buscar producto
3️⃣ Ver carrito
4️⃣ Estado pedido
5️⃣ Hablar repartidor
`
    }

    /* #######################################################
       PRODUCTS
    ####################################################### */

    if (

      normalized === '1'

      ||

      normalized.includes(
        'producto',
      )
    ) {

      return `
🛍 PRODUCTOS

🍕 Pizza ........ $180
🍔 Hamburguesa .. $120
🥤 Coca Cola .... $35
🍟 Papas ........ $60

Escribe el nombre del producto 😄
`
    }

    /* #######################################################
       CART
    ####################################################### */

    if (

      normalized === '3'

      ||

      normalized.includes(
        'carrito',
      )
    ) {

      return `
🛒 TU CARRITO

Actualmente vacío 😄
`
    }

    /* #######################################################
       TRACKING
    ####################################################### */

    if (

      normalized === '4'

      ||

      normalized.includes(
        'pedido',
      )
    ) {

      return `
📦 ESTADO PEDIDO

No tienes pedidos activos 😄
`
    }

    /* #######################################################
       DELIVERY
    ####################################################### */

    if (

      normalized === '5'

      ||

      normalized.includes(
        'repartidor',
      )
    ) {

      return `
🚚 REPARTIDOR

Un repartidor te atenderá pronto 😄
`
    }

    /* #######################################################
       PRODUCT MATCHES
    ####################################################### */

    if (

      normalized.includes(
        'pizza',
      )
    ) {

      return `
🍕 Pizza agregada al carrito

🛒 Carrito:

1x Pizza ........ $180

TOTAL: $180
`
    }

    if (

      normalized.includes(
        'hamburguesa',
      )
    ) {

      return `
🍔 Hamburguesa agregada

🛒 Carrito:

1x Hamburguesa .. $120

TOTAL: $120
`
    }

    /* #######################################################
       DEFAULT
    ####################################################### */

    return `
🤖 No entendí el mensaje.

Escribe:

• hola
• productos
• carrito
• pedido
`
  }
}
