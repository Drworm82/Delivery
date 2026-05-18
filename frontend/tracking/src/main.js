const API_URL = 'http://192.168.1.86:3000'

const app = document.querySelector('#app')

function getTrackingToken() {

  const params =
    new URLSearchParams(window.location.search)

  return params.get('token')
}

async function loadTracking() {

  const token = getTrackingToken()

  if (!token) {

    app.innerHTML = `
      <div class="container">
        <div class="card">
          <h2>Tracking inválido</h2>
        </div>
      </div>
    `
    return
  }

  try {

    const response = await fetch(
      `http://192.168.1.86:3000/orders/tracking/${token}`
    )

    if (!response.ok) {
      throw new Error('Tracking no encontrado')
    }

    const order = await response.json()

    renderTracking(order)

  } catch (error) {

    console.error(error)

    app.innerHTML = `
      <div class="container">
        <div class="card">
          <h2>Pedido no encontrado</h2>
        </div>
      </div>
    `
  }
}

function renderTracking(order) {

  let statusLabel = '⏳ Procesando pedido'
  let statusColor = '#F59E0B'

  if (order.status === 'pending_driver') {
    statusLabel = '⏳ Buscando repartidor'
    statusColor = '#F59E0B'
  }

  if (order.status === 'driver_assigned') {
    statusLabel = '🛵 Repartidor asignado'
    statusColor = '#8B5CF6'
  }

  if (order.status === 'picked_up') {
    statusLabel = '📦 Pedido en camino'
    statusColor = '#3B82F6'
  }

  if (order.status === 'delivered') {
    statusLabel = '✅ Pedido entregado'
    statusColor = '#10B981'
  }

  const showDeliveryCode =
    order.status === 'picked_up'

  app.innerHTML = `

    <div style="
      min-height:100vh;
      background:#020817;
      color:white;
      display:flex;
      justify-content:center;
      align-items:center;
      padding:24px;
      font-family:Arial;
    ">

      <div style="
        width:100%;
        max-width:650px;
        background:#0F172A;
        border-radius:24px;
        padding:32px;
        box-shadow:0 0 40px rgba(0,0,0,0.4);
        border:1px solid #1E293B;
      ">

        <div style="
          font-size:34px;
          font-weight:bold;
          margin-bottom:24px;
          text-align:center;
        ">
          📦 Seguimiento Pedido
        </div>

        <div style="
          background:${statusColor};
          padding:18px;
          border-radius:16px;
          text-align:center;
          font-size:24px;
          font-weight:bold;
          margin-bottom:28px;
        ">
          ${statusLabel}
        </div>

        <div style="
          display:flex;
          flex-direction:column;
          gap:14px;
          font-size:18px;
          margin-bottom:28px;
        ">

          <div>
            👤 ${order.customer}
          </div>

          <div>
            📍 ${order.address}
          </div>

          ${order.driverName ? `
            <div>
              🛵 ${order.driverName}
            </div>
          ` : ''}

        </div>

        ${showDeliveryCode ? `

          <div style="
            background:#111827;
            border:3px solid #FBBF24;
            border-radius:20px;
            padding:24px;
            text-align:center;
          ">

            <div style="
              color:#9CA3AF;
              font-size:18px;
              margin-bottom:12px;
            ">
              Código de entrega
            </div>

            <div style="
              font-size:64px;
              font-weight:bold;
              letter-spacing:10px;
              color:#FBBF24;
            ">
              ${order.deliveryCode}
            </div>

            <div style="
              margin-top:16px;
              color:#CBD5E1;
              font-size:15px;
            ">
              Dicta este código al repartidor
            </div>

          </div>

        ` : ''}

      </div>

    </div>
  `
}

loadTracking()

setInterval(loadTracking, 15000)