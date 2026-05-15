import './style.css'

import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

/* #########################################################
   01. API
######################################################### */

const API_URL =
  'http://192.168.1.86:3000'

const app =
  document.querySelector('#app')

const notificationSound =
  new Audio(
    '/new-order.wav'
  )

/* #########################################################
   02. DRIVER LOCAL
######################################################### */

let lastOrderCount = 0

let driver =
  JSON.parse(

    localStorage.getItem(
      'driver'
    )
  )

/* #########################################################
   03. REGISTER DRIVER
######################################################### */

function registerDriver() {

  app.innerHTML = `

    <div class="container">

      <div class="card">

        <h1>
          🚚 Repartidor
        </h1>

        <div class="section">

          <strong>
            Nombre
          </strong>

          <input
            id="driverName"
            placeholder="Carlos"
          >

        </div>

        <div class="section">

          <strong>
            Vehículo
          </strong>

          <input
            id="driverVehicle"
            placeholder="Moto / Bici"
          >

        </div>

        <div class="buttons">

          <button id="saveDriverBtn">

            Entrar

          </button>

        </div>

      </div>

    </div>

  `

  document
    .querySelector(
      '#saveDriverBtn'
    )
    .addEventListener(

      'click',

      () => {

        const name =
          document
            .querySelector(
              '#driverName'
            )
            .value

        const vehicle =
          document
            .querySelector(
              '#driverVehicle'
            )
            .value

        if (
          !name
          || !vehicle
        ) {

          alert(
            'Completa datos'
          )

          return
        }

        driver = {

          id:
            Math.random()
              .toString(36)
              .substring(2, 12),

          name,

          vehicle,

          maxWeightKg:

            vehicle
              .toLowerCase()
              .includes('moto')

              ? 80

              : vehicle
                  .toLowerCase()
                  .includes('auto')

              ? 300

              : vehicle
                  .toLowerCase()
                  .includes('carga')

              ? 25

              : 8,
        }

        localStorage.setItem(

          'driver',

          JSON.stringify(
            driver
          )
        )

        loadOrders()
      }
    )
}

/* #########################################################
   04. LOAD ORDERS
######################################################### */

async function loadOrders() {

  let orders = []

  try {

    const response =
      await fetch(
        `${API_URL}/orders`
      )

    if (response.ok) {

      orders =
        await response.json()
    }
  }

  catch (err) {

    console.error(
      'Error loading orders:',
      err
    )
  }

  if (
    !Array.isArray(orders)
  ) {

    orders = []
  }

  const availableOrders =
    orders.filter(

      order => {

        const items =
          Array.isArray(
            order.items
          )
            ? order.items
            : []

        const totalWeight =
          items.reduce(

            (total, item) => {

              return (
                total
                +
                (
                  (item.product.weightKg || 0)
                  *
                  item.quantity
                )
              )
            },

            0
          )

        const validStatus =

          order.status ===
            'PENDING'

          ||

          order.status ===
            'PREPARING'

          ||

          (

            order.status ===
              'ON_THE_WAY'

            &&

            order.driverId ===
              driver.id
          )

        return (

          validStatus

          &&

          totalWeight <=
            driver.maxWeightKg
        )
      }
    )

  if (
    availableOrders.length === 0
  ) {

    app.innerHTML = `

      <div class="container">

        <div class="card">

          <h1>
            🚚 ${driver.name}
          </h1>

          <div class="section">

            Sin pedidos

          </div>

        </div>

      </div>

    `

    return
  }

  app.innerHTML = `

    <div class="container">

      ${availableOrders.map(order => {

        const interested =
          order.interests?.some(

            interest =>

              interest.driverId
              ===
              driver.id
          )

        return `

          <div class="
            card

            ${

              order.status ===
                'ON_THE_WAY'

              &&

              order.driverId ===
                driver.id

              ? 'active-order-card'

              : ''
            }
          ">

            <div class="section">

              <strong>
                👤 ${order.customer}
              </strong>

            </div>

            <div class="section">

              📍 ${order.address}

            </div>

            <div class="section">

              💲 $${order.total}

            </div>

            <div class="section">

              ⚖️ ${order.items.reduce(

                (total, item) => {

                  return (
                    total
                    +
                    (
                      (item.product.weightKg || 0)
                      *
                      item.quantity
                    )
                  )
                },

                0
              ).toFixed(1)} KG

            </div>

            ${

              order.status === 'ON_THE_WAY'

              &&

              order.driverId === driver.id

              ? `

                <div class="section">

                  <strong>
                    🚚 Pedido activo
                  </strong>

                </div>

                <div class="bottom-bar">

                  <button
                    class="navigate-btn"
                    data-address="${order.address}"
                  >
                    🧭 Navegar
                  </button>

                  <button
                    class="delivered-btn"
                    data-order="${order.id}"
                  >
                    ✅ Entregado
                  </button>

                </div>

              `

              : interested

              ? `

                <div class="section">

                  <strong>
                    Código pickup
                  </strong>

                  <input
                    class="pickup-input"
                    data-order="${order.id}"
                    placeholder="1234"
                  >

                  <button
                    class="pickup-btn"
                    data-order="${order.id}"
                    data-code="${order.pickupCode}"
                  >
                    📦 Recoger pedido
                  </button>

                </div>

              `

              : `

                <button
                  class="accept-btn"
                  data-order="${order.id}"
                >
                  🚚 Me interesa
                </button>

              `
            }

          </div>
        `
      }).join('')}

    </div>

  `

  document
    .querySelectorAll(
      '.accept-btn'
    )
    .forEach(

      button => {

        button.addEventListener(

          'click',

          async () => {

            const orderId =
              button.dataset.order

            await fetch(

              `${API_URL}/orders/${orderId}/interests`,

              {

                method: 'POST',

                headers: {

                  'Content-Type':
                    'application/json',
                },

                body:
                  JSON.stringify({

                    driverId:
                      driver.id,

                    driverName:
                      driver.name,

                    driverVehicle:
                      driver.vehicle,
                  }),
              }
            )

            alert(
              'Interés enviado'
            )

            loadOrders()
          }
        )
      }
    )

  document
    .querySelectorAll(
      '.pickup-btn'
    )
    .forEach(

      button => {

        button.addEventListener(

          'click',

          async () => {

            const orderId =
              button.dataset.order

            const correctCode =
              button.dataset.code

            const input =
              document.querySelector(

                `.pickup-input[data-order="${orderId}"]`
              )

            const code =
              input.value

            if (
              code !==
              correctCode
            ) {

              alert(
                'Código incorrecto'
              )

              return
            }

            try {

              const res =
                await fetch(

                  `${API_URL}/orders/${orderId}`,

                  {

                    method:
                      'PATCH',

                    headers: {

                      'Content-Type':
                        'application/json',
                    },

                    body:
                      JSON.stringify({

                        driverId:
                          driver.id,

                        driverName:
                          driver.name,

                        driverVehicle:
                          driver.vehicle,

                        status:
                          'ON_THE_WAY',
                      }),
                  }
                )

              if (res.ok) {

                alert(
                  'Pedido recogido'
                )
              }
            }

            catch (err) {

              console.error(err)
            }

            loadOrders()
          }
        )
      }
    )

  document
    .querySelectorAll(
      '.navigate-btn'
    )
    .forEach(

      button => {

        button.addEventListener(

          'click',

          () => {

            const address =
              button.dataset.address

            window.open(

              `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,

              '_blank'
            )
          }
        )
      }
    )

  document
    .querySelectorAll(
      '.delivered-btn'
    )
    .forEach(

      button => {

        button.addEventListener(

          'click',

          async () => {

            const orderId =
              button.dataset.order

            try {

              const res =
                await fetch(

                  `${API_URL}/orders/${orderId}`,

                  {

                    method:
                      'PATCH',

                    headers: {

                      'Content-Type':
                        'application/json',
                    },

                    body:
                      JSON.stringify({

                        status:
                          'DELIVERED',
                      }),
                  }
                )

              if (res.ok) {

                alert(
                  'Pedido entregado'
                )
              }
            }

            catch (err) {

              console.error(err)
            }

            loadOrders()
          }
        )
      }
    )
}

/* #########################################################
   05. START
######################################################### */

if (!driver) {

  registerDriver()

} else {

  loadOrders()
}

/* #########################################################
   06. AUTO REFRESH
######################################################### */

let isRefreshing = false

setInterval(

  async () => {

    if (
      !driver
      || isRefreshing
    ) {

      return
    }

    isRefreshing = true

    try {

      const activeElement =
        document.activeElement

      const typing =
        activeElement
        &&
        (
          activeElement.tagName === 'INPUT'
          ||
          activeElement.tagName === 'TEXTAREA'
        )

      if (!typing) {

        await loadOrders()
      }

    } catch (error) {

      console.error(error)

    } finally {

      isRefreshing = false
    }

  },

  5000
)
