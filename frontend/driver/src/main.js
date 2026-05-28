import './style.css'

import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

import {
  getToken,
  setToken,
  getCurrentUser,
  setCurrentUser,
  clearToken,
  authFetch,
  API_URL,
} from './auth'

/* #########################################################
   01. API
######################################################### */

const app = document.querySelector('#app')

const notificationSound = new Audio('/new-order.wav')

/* #########################################################
   02. STATE
######################################################### */

let lastOrderCount = 0
let viewTab = localStorage.getItem('tiendita_driver_tab') || 'orders'

let currentUser = getCurrentUser()
let isLoggedIn = !!getToken()

/* #########################################################
   03. RENDER LOGIN
######################################################### */

function renderLogin(registerMsg) {

  app.innerHTML = `

    <div class="container">

      <div class="card">

        <h1>
          🚚 Repartidor
        </h1>

        <div id="loginError" style="
          color:#EF4444;
          margin-bottom:12px;
          display:${registerMsg ? 'block' : 'none'};
        ">${registerMsg || ''}</div>

        <div class="section">

          <strong>
            Email
          </strong>

          <input
            id="loginEmail"
            type="email"
            placeholder="correo@ejemplo.com"
          >

        </div>

        <div class="section">

          <strong>
            Contraseña
          </strong>

          <input
            id="loginPassword"
            type="password"
            placeholder="••••••"
          >

        </div>

        <div class="buttons">

          <button id="loginBtn">
            Iniciar Sesión
          </button>

        </div>

        <div style="
          margin-top:16px;
          text-align:center;
          color:#9CA3AF;
          font-size:14px;
        ">
          ¿No tienes cuenta?
          <a
            href="#"
            id="showRegisterLink"
            style="color:#60A5FA;"
          >
            Regístrate
          </a>
        </div>

      </div>

    </div>

  `

  document.querySelector('#loginBtn').addEventListener('click', async () => {

    const email = document.querySelector('#loginEmail').value
    const password = document.querySelector('#loginPassword').value

    if (!email || !password) {
      alert('Completa todos los datos')
      return
    }

    try {

      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      if (!res.ok) {
        throw new Error('Credenciales inválidas')
      }

      const data = await res.json()

      setToken(data.token)
      setCurrentUser(data.user)
      currentUser = data.user
      isLoggedIn = true

      loadOrders()
    }

    catch (err) {
      const errEl = document.querySelector('#loginError')
      errEl.textContent = err.message
      errEl.style.display = 'block'
    }
  })

  document.querySelector('#showRegisterLink').addEventListener('click', (e) => {
    e.preventDefault()
    renderRegister()
  })
}

/* #########################################################
   04. RENDER REGISTER
######################################################### */

function renderRegister() {
  const urlParams = new URLSearchParams(window.location.search)
  const inviteToken = urlParams.get('invite') || ''
  app.innerHTML = `

    <div class="container">

      <div class="card">

        <h1>
          🚚 Registro Repartidor
        </h1>

        <div id="registerError" style="
          color:#EF4444;
          margin-bottom:12px;
          display:none;
        "></div>

        <div class="section">

          <strong>
            Email
          </strong>

          <input
            id="regEmail"
            type="email"
            placeholder="correo@ejemplo.com"
          >

        </div>

        <div class="section">

          <strong>
            Contraseña
          </strong>

          <input
            id="regPassword"
            type="password"
            placeholder="•••••• (mín. 6 caracteres)"
          >

        </div>

        <div class="section">

          <strong>
            Nombre
          </strong>

          <input
            id="regName"
            placeholder="Carlos"
          >

        </div>

        <div class="section">

          <strong>
            Vehículo
          </strong>

          <input
            id="regVehicle"
            placeholder="Moto / Bici / Auto"
          >

        </div>

        ${inviteToken ? `
        <div style="background:#F0FDF4;border:1.5px solid #22C55E;border-radius:10px;padding:10px 14px;margin-bottom:8px;font-size:13px;color:#16A34A;font-weight:600">
          ✅ Invitación válida — quedarás asignado a tu tienda automáticamente
        </div>` : ''}
        <div class="buttons">

          <button id="registerBtn">
            Crear Cuenta
          </button>

        </div>

        <div style="
          margin-top:16px;
          text-align:center;
          color:#9CA3AF;
          font-size:14px;
        ">
          ¿Ya tienes cuenta?
          <a
            href="#"
            id="showLoginLink"
            style="color:#60A5FA;"
          >
            Inicia Sesión
          </a>
        </div>

      </div>

    </div>

  `

  document.querySelector('#registerBtn').addEventListener('click', async () => {

    const email = document.querySelector('#regEmail').value
    const password = document.querySelector('#regPassword').value
    const name = document.querySelector('#regName').value
    const vehicle = document.querySelector('#regVehicle').value

    if (!email || !password || !name || !vehicle) {
      alert('Completa todos los datos')
      return
    }

    if (password.length < 6) {
      alert('La contraseña debe tener al menos 6 caracteres')
      return
    }

    try {

      const res = await fetch(`${API_URL}/auth/register-driver`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name, vehicle, ...(inviteToken ? { inviteToken } : {}) }),
      })

      if (!res.ok) {

        const errData = await res.json().catch(() => ({ message: 'Error al registrar' }))
        throw new Error(errData.message || 'Error al registrar')
      }

      const data = await res.json()

      setToken(data.token)
      setCurrentUser(data.user)
      currentUser = data.user
      isLoggedIn = true

      loadOrders()
    }

    catch (err) {
      const errEl = document.querySelector('#registerError')
      errEl.textContent = err.message
      errEl.style.display = 'block'
    }
  })

  document.querySelector('#showLoginLink').addEventListener('click', (e) => {
    e.preventDefault()
    renderLogin()
  })
}

/* #########################################################
   05. LOAD ORDERS
######################################################### */

async function loadOrders() {

  if (!currentUser) return

  let orders = []

  try {

    const response = await authFetch('/orders')

    orders = Array.isArray(response)
      ? response
      : (response.orders ?? [])

    localStorage.setItem('tiendita_driver_lastSync', Date.now().toString())
  }

  catch (err) {
    console.error('Error loading orders:', err)
  }

  if (!Array.isArray(orders)) {
    orders = []
  }

  /* -------------------------------------------------------
     Check for active boost
  ------------------------------------------------------- */

  let hasBoost = false

  for (const order of orders) {
    if (Array.isArray(order.interests)) {
      for (const interest of order.interests) {
        if (
          interest.driverId === currentUser.id
          && interest.priorityBoostUntil
          && new Date(interest.priorityBoostUntil) > new Date()
        ) {
          hasBoost = true
          break
        }
      }
    }
    if (hasBoost) break
  }

  function isOrderBoosted(order) {
    if (!Array.isArray(order.interests)) return false
    return order.interests.some(i =>
      i.driverId === currentUser.id
      && i.priorityBoostUntil
      && new Date(i.priorityBoostUntil) > new Date()
    )
  }

  window._orders = orders

  const availableOrders = orders.filter(order => {
  return (
    order.status === 'pending_driver'
    && !order.driverId
  )
})

const myActiveOrders = orders.filter(order => {
  return (
    order.driverId === currentUser.id
    && !['delivered', 'cancelled_driver', 'CANCELLED'].includes(order.status)
  )
})

  if (
    availableOrders.length === 0
    && myActiveOrders.length === 0
  ){

  app.innerHTML = `

    ${!navigator.onLine ? `
      <div class="offline-banner">
        📡 Sin conexión — los datos pueden estar desactualizados
      </div>
    ` : ''}

    <div class="container">

      <div class="tabs" style="
        display:flex;
        gap:10px;
        margin-bottom:20px;
        position:sticky;
        top:0;
        z-index:50;
      ">
          <button
            class="tab-btn"
            data-tab="orders"
            style="
              flex:1;
              padding:12px;
              border:none;
              border-radius:10px;
              cursor:pointer;
              font-weight:bold;
              font-size:15px;
              background:#2563EB;
              color:white;
            "
          >
            📋 Pedidos
          </button>
          <button
            class="tab-btn"
            data-tab="history"
            style="
              flex:1;
              padding:12px;
              border:none;
              border-radius:10px;
              cursor:pointer;
              font-weight:bold;
              font-size:15px;
              background:#374151;
              color:white;
            "
          >
            📜 Historial
          </button>
          <button
            id="availToggle"
            style="
              flex:0.6;
              padding:12px;
              border:none;
              border-radius:10px;
              cursor:pointer;
              font-weight:bold;
              font-size:13px;
              background:${currentUser.isAvailable ? '#065F46' : '#7F1D1D'};
              color:white;
            "
          >
            ${currentUser.isAvailable ? '🟢 Disponible' : '🔴 No disponible'}
          </button>
          <button
            id="logoutTabBtn"
            style="
              flex:0.5;
              padding:12px;
              border:none;
              border-radius:10px;
              cursor:pointer;
              font-weight:bold;
              font-size:15px;
              background:#374151;
              color:white;
            "
          >
          🚪
        </button>
      </div>

      ${hasBoost ? `
        <div style="
          background:#1E3A5F;
          color:#93C5FD;
          padding:10px 16px;
          border-radius:10px;
          margin-bottom:12px;
          text-align:center;
          font-weight:bold;
          font-size:14px;
        ">
          ⚡ Prioridad temporal activa
        </div>
      ` : ''}

      <div class="card">

          <h1>
            🚚 ${currentUser.name}
          </h1>

          <div class="section">
            Sin pedidos
          </div>

        </div>

      </div>

    `

    bindTabs()
  document.querySelectorAll('.cancel-incident-btn').forEach(button => {

    button.addEventListener('click', () => {

      const orderId = button.dataset.order
      const form = document.querySelector(`#incidentForm-${orderId}`)

      if (form) {
        form.style.display = form.style.display === 'none' ? 'block' : 'none'
      }
    })
  })

  document.querySelectorAll('.cancel-incident-submit').forEach(button => {

    button.addEventListener('click', async () => {

      const orderId = button.dataset.order
      if (window._cancelPending) return
      window._cancelPending = true
      button.disabled = true

      const reason = document.querySelector(`#incidentReason-${orderId}`)?.value
      const notes = document.querySelector(`#incidentNotes-${orderId}`)?.value

      if (!reason) {
        window._cancelPending = false
        button.disabled = false
        alert('Selecciona un motivo')
        return
      }

      try {

        await authFetch(`/orders/${orderId}/cancel-driver`, {
          method: 'POST',
          body: JSON.stringify({ reason, notes: notes || '' }),
        })

        window._cancelPending = false
        alert('✅ Incidencia reportada')
        loadOrders()
      }

      catch (err) {
        window._cancelPending = false
        button.disabled = false
        alert('Error: ' + err.message)
      }
    })
  })

  document.querySelectorAll('.cancel-incident-close').forEach(button => {

    button.addEventListener('click', () => {

      const orderId = button.dataset.order
      const form = document.querySelector(`#incidentForm-${orderId}`)

      if (form) {
        form.style.display = 'none'
      }
    })
  })

  /* -------------------------------------------------------
     Destroy previous delivery maps to prevent memory leaks
  ------------------------------------------------------- */

  if (window._deliveryMaps) {
    Object.values(window._deliveryMaps).forEach(m => m.remove())
  }
  window._deliveryMaps = {}

  /* -------------------------------------------------------
     Init delivery map for active orders with coordinates
  ------------------------------------------------------- */

  document.querySelectorAll('[id^="deliveryMap-"]').forEach(el => {

    const orderId = el.id.replace('deliveryMap-', '')
    const order = window._orders?.find(o => o.id === orderId)

    if (order && order.deliveryLatitude && order.deliveryLongitude && typeof L !== 'undefined') {

      el.style.display = 'block'

      const map = L.map(el, {
        zoomControl: false,
        attributionControl: false,
        dragging: false,
        scrollWheelZoom: false,
        touchZoom: false,
        doubleClickZoom: false,
        boxZoom: false,
        keyboard: false,
      }).setView([order.deliveryLatitude, order.deliveryLongitude], 15)

      L.tileLayer(
        'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        { maxZoom: 19 },
      ).addTo(map)

      L.marker([order.deliveryLatitude, order.deliveryLongitude]).addTo(map)

      window._deliveryMaps[orderId] = map
    }
  })

  document.querySelector('#availToggle')?.addEventListener('click', () => toggleAvailability())
  document.querySelector('#logoutTabBtn')?.addEventListener('click', handleLogout)
}

  const driverLastSync = localStorage.getItem('tiendita_driver_lastSync')
  const driverSyncText = driverLastSync ? (() => {
    const s = Math.floor((Date.now() - Number(driverLastSync)) / 1000)
    if (s < 60) return 'unos segundos'
    const m = Math.floor(s / 60)
    return m === 1 ? '1 min' : m + ' min'
  })() : null

  app.innerHTML = `

    ${!navigator.onLine ? `
      <div style="
        background:#7F1D1D;
        color:#FCA5A5;
        text-align:center;
        padding:10px;
        font-size:13px;
        font-weight:bold;
      ">
        📡 Sin conexión — los datos pueden estar desactualizados
      </div>
    ` : ''}

    ${driverSyncText ? `
      <div style="text-align:center;color:#6B7280;font-size:11px;padding:6px 0 0">
        Última sincronización: ${driverSyncText}
      </div>
    ` : ''}

    <div class="container">

      <div class="tabs" style="
        display:flex;
        gap:10px;
        margin-bottom:20px;
        position:sticky;
        top:0;
        z-index:50;
      ">
        <button
          class="tab-btn"
          data-tab="orders"
          style="
            flex:1;
            padding:12px;
            border:none;
            border-radius:10px;
            cursor:pointer;
            font-weight:bold;
            font-size:15px;
            background:#2563EB;
            color:white;
          "
        >
          📋 Pedidos
        </button>
        <button
          class="tab-btn"
          data-tab="history"
          style="
            flex:1;
            padding:12px;
            border:none;
            border-radius:10px;
            cursor:pointer;
            font-weight:bold;
            font-size:15px;
            background:#374151;
            color:white;
          "
        >
          📜 Historial
        </button>
        <button
          id="availToggle"
          style="
            flex:0.6;
            padding:12px;
            border:none;
            border-radius:10px;
            cursor:pointer;
            font-weight:bold;
            font-size:13px;
            background:${currentUser.isAvailable ? '#065F46' : '#7F1D1D'};
            color:white;
          "
        >
          ${currentUser.isAvailable ? '🟢 Disponible' : '🔴 No disponible'}
        </button>
        <button
          id="logoutTabBtn"
          style="
            flex:0.5;
            padding:12px;
            border:none;
            border-radius:10px;
            cursor:pointer;
            font-weight:bold;
            font-size:15px;
            background:#374151;
            color:white;
          "
        >
          🚪
        </button>
      </div>

      ${hasBoost ? `
        <div style="
          background:#1E3A5F;
          color:#93C5FD;
          padding:10px 16px;
          border-radius:10px;
          margin-bottom:12px;
          text-align:center;
          font-weight:bold;
          font-size:14px;
        ">
          ⚡ Prioridad temporal activa
        </div>
      ` : ''}

      <div
        id="storeAccessInfo"
        style="
          color:#6B7280;
          font-size:13px;
          text-align:center;
          margin-bottom:8px;
        "
      ></div>

      ${[...myActiveOrders, ...availableOrders].map(order => {

        return `

          <div class="
            card

            ${
              (
                order.status === 'picked_up'
                || order.status === 'ON_THE_WAY'
              )
              &&
              order.driverId === currentUser.id
                ? 'active-order-card'
                : ''
            }
          ">

            ${isOrderBoosted(order) ? `
              <div style="
                color:#FBBF24;
                font-size:12px;
                font-weight:bold;
                margin-bottom:6px;
              ">
                ⚡ Prioridad compensatoria
              </div>
            ` : ''}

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
              ⚖️ ${order.items.reduce((total, item) => {
                return total + ((item.product.weightKg || 0) * item.quantity)
              }, 0).toFixed(1)} KG
            </div>

            ${
              (
                order.status === 'picked_up'
                || order.status === 'ON_THE_WAY'
                || order.status === 'delivery_attempted'
                || order.status === 'customer_unreachable'
              )
              &&
              order.driverId === currentUser.id

              ? `

                <div class="section">
                  <strong>
                    🚚 Pedido activo
                  </strong>
                </div>

                <span
                  id="timerBadge-${order.id}"
                  class="timer-badge warning"
                  data-updatedat="${new Date(order.updatedAt).getTime()}"
                >
                  ⏱ Calculando...
                </span>

                ${order.customerPhone ? `
                  <div class="contact-strip">
                    <a class="call-btn" href="tel:${order.customerPhone}">
                      📞 Llamar
                    </a>
                    <button
                      class="copy-phone-btn"
                      data-phone="${order.customerPhone}"
                    >
                      📋 Copiar Tel.
                    </button>
                    ${order.deliveryInstructions ? `
                      <div class="instructions-text">
                        📝 ${order.deliveryInstructions}
                      </div>
                    ` : ''}
                  </div>
                ` : ''}

                <div id="deliveryMap-${order.id}" style="
                  height:220px;
                  border-radius:14px;
                  margin-bottom:12px;
                  border:2px solid #374151;
                  display:none;
                "></div>

                <div class="section">

                  <strong>
                    Código de entrega
                  </strong>

                  <input

                    class="delivery-code-input"
                    data-order="${order.id}"
                    placeholder="4821"
                  >

                  <button
                    class="confirm-delivery-btn"
                    data-order="${order.id}"
                  >
                    ✅ Confirmar entrega
                  </button>

                </div>

                <div
                  id="deliveryError-${order.id}"
                  style="
                    color:#EF4444;
                    display:none;
                    margin-top:8px;
                    font-size:14px;
                    text-align:center;
                  "
                ></div>

                <div style="display:flex;gap:8px;margin-bottom:8px">
                  <button
                    class="attempt-btn"
                    data-order="${order.id}"
                    style="
                      flex:1;
                      background:rgba(245,158,11,0.18);
                      color:#FBBF24;
                      border:1px solid rgba(245,158,11,0.35);
                      min-height:44px;
                      font-size:13px;
                      padding:10px;
                      border-radius:10px;
                    "
                  >
                    🚪 Intento entrega
                  </button>
                  <button
                    class="unreachable-btn"
                    data-order="${order.id}"
                    style="
                      flex:1;
                      background:rgba(239,68,68,0.16);
                      color:#F87171;
                      border:1px solid rgba(239,68,68,0.30);
                      min-height:44px;
                      font-size:13px;
                      padding:10px;
                      border-radius:10px;
                    "
                  >
                    👤 Cliente no responde
                  </button>
                </div>

                <div style="text-align:center;margin-bottom:6px">
                  <button
                    class="cancel-incident-btn"
                    data-order="${order.id}"
                    style="
                      background:transparent;
                      color:#EF4444;
                      font-size:12px;
                      padding:6px;
                      border:none;
                      width:auto;
                      display:inline-block;
                      opacity:0.7;
                      cursor:pointer;
                    "
                  >
                    🚫 Reportar incidencia
                  </button>
                </div>

                <div
                  id="incidentForm-${order.id}"
                  style="display:none;margin-top:8px;background:#1F2937;border-radius:12px;padding:14px"
                >
                  <select
                    id="incidentReason-${order.id}"
                    style="
                      width:100%;
                      padding:12px;
                      border-radius:10px;
                      border:none;
                      background:#374151;
                      color:white;
                      font-size:16px;
                      margin-bottom:8px;
                    "
                  >
                    <option value="">Selecciona motivo...</option>
                    <option value="customer_unreachable">Cliente no responde</option>
                    <option value="wrong_address">Dirección incorrecta</option>
                    <option value="store_closed">Tienda cerrada</option>
                    <option value="unsafe_area">Zona insegura</option>
                    <option value="cannot_find_location">No encuentro ubicación</option>
                  </select>
                  <input
                    id="incidentNotes-${order.id}"
                    placeholder="Notas adicionales (opcional)"
                    style="
                      width:100%;
                      padding:12px;
                      border-radius:10px;
                      border:none;
                      background:#374151;
                      color:white;
                      font-size:14px;
                      margin-bottom:8px;
                    "
                  >
                  <div style="display:flex;gap:8px">
                    <button
                      class="cancel-incident-submit"
                      data-order="${order.id}"
                      style="
                        flex:1;
                        background:#EF4444;
                        color:white;
                        border:none;
                        border-radius:10px;
                        padding:12px;
                        font-size:15px;
                        font-weight:bold;
                        cursor:pointer;
                      "
                    >
                      ✅ Reportar
                    </button>
                    <button
                      class="cancel-incident-close"
                      data-order="${order.id}"
                      style="
                        flex:1;
                        background:#374151;
                        color:white;
                        border:none;
                        border-radius:10px;
                        padding:12px;
                        font-size:15px;
                        cursor:pointer;
                      "
                    >
                      ✖️ Cerrar
                    </button>
                  </div>
                </div>

                <div class="bottom-bar">
                  <button
                    class="navigate-btn"
                    data-lat="${order.deliveryLatitude ?? ''}"
                    data-lng="${order.deliveryLongitude ?? ''}"
                    data-address="${order.address}"
                  >
                    🧭 Navegar
                  </button>
                </div>

              `

              : order.status === 'driver_assigned'
                &&
                order.driverId === currentUser.id

              ? `

                <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:8px">
                  <strong style="font-size:14px">
                    Código pickup
                  </strong>
                  <div style="display:flex;gap:8px;align-items:center">
                    <input
                      class="pickup-input"
                      data-order="${order.id}"
                      placeholder="1234"
                      style="flex:1;min-height:44px;margin-top:0"
                    >
                    <button
                      class="pickup-btn"
                      data-order="${order.id}"
                      data-code="${order.pickupCode}"
                      style="min-height:44px;font-size:15px;padding:12px 18px;width:auto;flex-shrink:0"
                    >
                      📦 Recoger
                    </button>
                  </div>
                </div>

                <div style="margin-top:8px;text-align:center">
                  <button
                    class="cancel-incident-btn"
                    data-order="${order.id}"
                    style="
                      background:transparent;
                      color:#EF4444;
                      font-size:14px;
                      padding:8px;
                      border:1px solid #EF4444;
                      border-radius:10px;
                      width:auto;
                      display:inline-block;
                    "
                  >
                    🚫 Reportar incidencia
                  </button>
                </div>

                <div
                  id="incidentForm-${order.id}"
                  style="display:none;margin-top:8px;background:#1F2937;border-radius:12px;padding:14px"
                >
                  <select
                    id="incidentReason-${order.id}"
                    style="
                      width:100%;
                      padding:12px;
                      border-radius:10px;
                      border:none;
                      background:#374151;
                      color:white;
                      font-size:16px;
                      margin-bottom:8px;
                    "
                  >
                    <option value="">Selecciona motivo...</option>
                    <option value="customer_unreachable">Cliente no responde</option>
                    <option value="wrong_address">Dirección incorrecta</option>
                    <option value="store_closed">Tienda cerrada</option>
                    <option value="unsafe_area">Zona insegura</option>
                    <option value="cannot_find_location">No encuentro ubicación</option>
                  </select>
                  <input
                    id="incidentNotes-${order.id}"
                    placeholder="Notas adicionales (opcional)"
                    style="
                      width:100%;
                      padding:12px;
                      border-radius:10px;
                      border:none;
                      background:#374151;
                      color:white;
                      font-size:14px;
                      margin-bottom:8px;
                    "
                  >
                  <div style="display:flex;gap:8px">
                    <button
                      class="cancel-incident-submit"
                      data-order="${order.id}"
                      style="
                        flex:1;
                        background:#EF4444;
                        color:white;
                        border:none;
                        border-radius:10px;
                        padding:12px;
                        font-size:15px;
                        font-weight:bold;
                        cursor:pointer;
                      "
                    >
                      ✅ Reportar
                    </button>
                    <button
                      class="cancel-incident-close"
                      data-order="${order.id}"
                      style="
                        flex:1;
                        background:#374151;
                        color:white;
                        border:none;
                        border-radius:10px;
                        padding:12px;
                        font-size:15px;
                        cursor:pointer;
                      "
                    >
                      ✖️ Cerrar
                    </button>
                  </div>
                </div>

              `

              : `

                <button
                  class="claim-btn"
                  data-order="${order.id}"
                >
                  🚚 Tomar pedido
                </button>

              `
            }

          </div>
        `
      }).join('')}

    </div>

  `

  document.querySelectorAll('.claim-btn').forEach(button => {

    button.addEventListener('click', async () => {

      const orderId = button.dataset.order
      if (window._claimPending) return
      window._claimPending = true
      button.disabled = true

      try {

        await authFetch(`/orders/${orderId}/claim`, {
          method: 'POST',
        })

        alert('Pedido asignado')
      }

      catch (err) {

        const msg = err.message

        if (msg.includes('Otro repartidor')) {

          alert('Otro repartidor tomó este pedido')

        } else if (msg.includes('excede capacidad')) {

          alert('Pedido excede capacidad del vehículo')

        } else if (msg.includes('disponibilidad')) {

          alert('Activa disponibilidad para tomar pedidos')

        } else {

          alert('Error: ' + msg)
        }
      }

      window._claimPending = false
      loadOrders()
    })
  })

  document.querySelectorAll('.pickup-btn').forEach(button => {

    button.addEventListener('click', async () => {

      const orderId = button.dataset.order
      if (window._pickupPending) return
      window._pickupPending = true
      button.disabled = true

      const correctCode = button.dataset.code

      const input = document.querySelector(`.pickup-input[data-order="${orderId}"]`)
      const code = input.value

      if (code !== correctCode) {
        window._pickupPending = false
        button.disabled = false
        alert('Código incorrecto')
        return
      }

      try {

        const data = await authFetch(`/orders/${orderId}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: 'picked_up' }),
        })

        if (data) {
          alert('Pedido recogido')
        }
      }

      catch (err) {
        console.error(err)
      }

      window._pickupPending = false
      loadOrders()
    })
  })

  document.querySelectorAll('.navigate-btn').forEach(button => {

    button.addEventListener('click', () => {

      const lat = button.dataset.lat
      const lng = button.dataset.lng
      const address = button.dataset.address

      let url
      if (lat && lng && lat !== 'null' && lng !== 'null') {
        url = `https://www.google.com/maps?q=${lat},${lng}`
      } else if (address) {
        url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
      } else {
        return
      }

      window.open(url, '_blank')
    })
  })

  document.querySelectorAll('.confirm-delivery-btn').forEach(button => {

    button.addEventListener('click', async () => {

      const orderId = button.dataset.order
      if (window._confirmPending) return
      window._confirmPending = true
      button.disabled = true

      const input = document.querySelector(`.delivery-code-input[data-order="${orderId}"]`)
      const code = input.value.trim()

      if (!code) {
        window._confirmPending = false
        button.disabled = false
        alert('Ingresa el código de entrega')
        return
      }

      showConfirmModal(
        '¿Confirmar entrega?',
        'Asegúrate de haber entregado el pedido al cliente.',
        async () => {
          window._confirmPending = false

          try {

            await authFetch(`/orders/${orderId}/confirm-delivery`, {
              method: 'POST',
              body: JSON.stringify({ code }),
            })

            alert('✅ Pedido entregado exitosamente')
            loadOrders()
          }

          catch (err) {

            const errEl = document.querySelector(`#deliveryError-${orderId}`)

            if (errEl) {
              errEl.textContent = '❌ ' + (err.message || 'Código incorrecto')
              errEl.style.display = 'block'
              setTimeout(() => {
                errEl.style.display = 'none'
              }, 4000)
            } else {
              alert('Error: ' + err.message)
            }
          }
        }
      )
    })
  })

  document.querySelectorAll('.copy-phone-btn').forEach(button => {
    button.addEventListener('click', () => {
      const phone = button.dataset.phone
      if (phone) {
        navigator.clipboard.writeText(phone).catch(() => {
          fallbackCopy(phone)
        })
        alert('📋 Teléfono copiado')
      }
    })
  })

  document.querySelectorAll('.attempt-btn').forEach(button => {
    button.addEventListener('click', () => {
      const orderId = button.dataset.order
      showConfirmModal(
        '¿Registrar intento de entrega?',
        'Confirma que intentaste entregar el pedido pero no pudiste completarlo.',
        async () => {
          button.classList.add('btn-pending')
          try {
            await authFetch(`/orders/${orderId}/status`, {
              method: 'PATCH',
              body: JSON.stringify({ status: 'delivery_attempted' }),
            })
            alert('🚪 Intento registrado')
            loadOrders()
          } catch (err) {
            alert('Error: ' + (err.message || 'No se pudo registrar'))
          } finally {
            button.classList.remove('btn-pending')
          }
        }
      )
    })
  })

  document.querySelectorAll('.unreachable-btn').forEach(button => {
    button.addEventListener('click', () => {
      const orderId = button.dataset.order
      showConfirmModal(
        '¿Cliente no responde?',
        'Notificarás que el cliente no está disponible. El pedido se mantendrá en tu lista.',
        async () => {
          button.classList.add('btn-pending')
          try {
            await authFetch(`/orders/${orderId}/status`, {
              method: 'PATCH',
              body: JSON.stringify({ status: 'customer_unreachable' }),
            })
            alert('👤 Cliente marcado como no responde')
            loadOrders()
          } catch (err) {
            alert('Error: ' + (err.message || 'No se pudo notificar'))
          } finally {
            button.classList.remove('btn-pending')
          }
        }
      )
    })
  })

  bindTabs()

  document.querySelector('#availToggle')?.addEventListener('click', () => toggleAvailability())
  document.querySelector('#logoutTabBtn')?.addEventListener('click', handleLogout)

  

  /* -------------------------------------------------------
     Show approved store count
  ------------------------------------------------------- */

  const accessInfo = document.querySelector('#storeAccessInfo')
  if (accessInfo) {
    authFetch('/store-driver-access/my')
      .then(access => {
        const approved = Array.isArray(access) ? access.filter(a => a.status === 'approved') : []
        const approvedCount = approved.length
        if (approvedCount > 0) {
          accessInfo.textContent = `🏪 Tiendas autorizadas: ${approvedCount}`
          accessInfo.style.color = '#6B7280'
        } else {
          accessInfo.textContent = '⏳ Sin tiendas autorizadas — contacta a una tienda para operar'
          accessInfo.style.color = '#F59E0B'
        }
      })
      .catch(() => {
        // best-effort
      })
  }

}

/* #########################################################
    06. BIND TAB BUTTONS
######################################################### */

function bindTabs() {

  document.querySelectorAll('.tab-btn').forEach(btn => {

    btn.addEventListener('click', () => {

      viewTab = btn.dataset.tab
      localStorage.setItem('tiendita_driver_tab', viewTab)

      if (viewTab === 'history') {
        renderHistory()
      } else {
        loadOrders()
      }
    })
  })
}

/* #########################################################
   07. RENDER HISTORY
######################################################### */

async function renderHistory() {

  if (!currentUser) return

  let data

  try {

    data = await authFetch(`/orders/driver/${currentUser.id}/history`)
  }

  catch (err) {
    console.error('Error loading history:', err)
  }

  if (!data) {
    data = { orders: [], delivered: 0, cancelled: 0, feeTotal: 0 }
  }

  const historyOrders = Array.isArray(data.orders) ? data.orders : []

  app.innerHTML = `

    <div class="container">

      <div class="tabs" style="
        display:flex;
        gap:10px;
        margin-bottom:20px;
        position:sticky;
        top:0;
        z-index:50;
      ">
        <button
          class="tab-btn"
          data-tab="orders"
          style="
            flex:1;
            padding:12px;
            border:none;
            border-radius:10px;
            cursor:pointer;
            font-weight:bold;
            font-size:15px;
            background:#374151;
            color:white;
          "
        >
          📋 Pedidos
        </button>
        <button
          class="tab-btn"
          data-tab="history"
          style="
            flex:1;
            padding:12px;
            border:none;
            border-radius:10px;
            cursor:pointer;
            font-weight:bold;
            font-size:15px;
            background:#2563EB;
            color:white;
          "
        >
          📜 Historial
        </button>
        <button
          id="availToggle"
          style="
            flex:0.6;
            padding:12px;
            border:none;
            border-radius:10px;
            cursor:pointer;
            font-weight:bold;
            font-size:13px;
            background:${currentUser.isAvailable ? '#065F46' : '#7F1D1D'};
            color:white;
          "
        >
          ${currentUser.isAvailable ? '🟢 Disponible' : '🔴 No disponible'}
        </button>
        <button
          id="logoutTabBtn"
          style="
            flex:0.5;
            padding:12px;
            border:none;
            border-radius:10px;
            cursor:pointer;
            font-weight:bold;
            font-size:15px;
            background:#374151;
            color:white;
          "
        >
          🚪
        </button>
      </div>

      <div class="card">

        <h1>
          🚚 Historial de ${currentUser.name}
        </h1>

        <div style="
          margin-top:8px;
          display:flex;
          gap:16px;
          justify-content:center;
          color:#9CA3AF;
          font-size:14px;
        ">
          <span>🛵 ${currentUser.vehicle || 'N/A'}</span>
          <span>⚖️ ${currentUser.maxWeightKg ?? '?'} KG máx</span>
        </div>

        <div class="section" style="
          display:flex;
          gap:20px;
          flex-wrap:wrap;
          margin-bottom:20px;
        ">
          <div style="
            flex:1;
            padding:16px;
            border-radius:12px;
            background:#065F46;
            text-align:center;
          ">
            <div style="
              font-size:28px;
              font-weight:bold;
            ">
              ✅ ${data.delivered}
            </div>
            <div style="
              color:#9CA3AF;
              font-size:13px;
            ">
              Entregados
            </div>
          </div>
          <div style="
            flex:1;
            padding:16px;
            border-radius:12px;
            background:#3A0B0B;
            text-align:center;
          ">
            <div style="
              font-size:28px;
              font-weight:bold;
            ">
              🚫 ${data.cancelled}
            </div>
            <div style="
              color:#9CA3AF;
              font-size:13px;
            ">
              Cancelados
            </div>
          </div>
          <div style="
            flex:1;
            padding:16px;
            border-radius:12px;
            background:#1F2937;
            text-align:center;
          ">
            <div style="
              font-size:28px;
              font-weight:bold;
              color:#10B981;
            ">
              💰 $${data.feeTotal}
            </div>
            <div style="
              color:#9CA3AF;
              font-size:13px;
            ">
              Estimado ganado
            </div>
          </div>
        </div>

      </div>

      ${
        historyOrders.length === 0
        ? `

          <div class="card">
            <div class="section">
              Sin historial
            </div>
          </div>

        `
        : historyOrders.map(order => `

          <div class="card" style="
            border-left:6px solid
            ${
              order.status === 'delivered'
              ? '#10B981'
              : '#EF4444'
            };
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
              💰 $${order.total}
              ${
                order.deliveryFeeTotal
                ? `
                  <span style="color:#10B981">
                    (+$${order.deliveryFeeTotal} envío)
                  </span>
                `
                : ''
              }
              ${
                order.paymentMethod
                ? `
                  <span style="
                    color:${order.paymentMethod === 'cash' ? '#F59E0B' : '#3B82F6'};
                    font-size:12px;
                    margin-left:6px;
                  ">
                    ${order.paymentMethod === 'cash' ? '💵 Efectivo' : '💳 Tarjeta'}
                  </span>
                `
                : ''
              }
            </div>

            <div class="section">
              📅
              ${new Date(order.createdAt).toLocaleDateString()}
            </div>

            <div class="section" style="
              color:${order.status === 'delivered' ? '#10B981' : '#EF4444'};
              font-weight:bold;
            ">
              ${
                order.status === 'delivered'
                ? '✅ Entregado'
                : '🚫 Cancelado'
              }
            </div>

          </div>

        `).join('')
      }

    </div>

  `

  bindTabs()
  document.querySelector('#availToggle')?.addEventListener('click', () => toggleAvailability())
  document.querySelector('#logoutTabBtn')?.addEventListener('click', handleLogout)
}

/* #########################################################
    08. HELPERS
######################################################### */

function showConfirmModal(title, message, onConfirm) {
  const overlay = document.createElement('div')
  overlay.className = 'confirm-overlay'
  overlay.innerHTML = `
    <div class="confirm-box">
      <strong>${title}</strong>
      <p style="color:#D1D5DB;font-size:15px;margin-bottom:18px">${message}</p>
      <div class="confirm-actions">
        <button class="confirm-yes" style="border:none;border-radius:12px;color:white;font-weight:bold;cursor:pointer">✅ Sí</button>
        <button class="confirm-no" style="border:none;border-radius:12px;color:white;cursor:pointer">✖️ No</button>
      </div>
    </div>
  `

  overlay.querySelector('.confirm-yes').addEventListener('click', () => {
    document.body.removeChild(overlay)
    onConfirm()
  })

  overlay.querySelector('.confirm-no').addEventListener('click', () => {
    document.body.removeChild(overlay)
  })

  document.body.appendChild(overlay)
}

function fallbackCopy(text) {
function startDriverLocationTracking(
  orderId
) {

  if (!navigator.geolocation) {
    return
  }

  if (window._driverGpsWatchId) {
    return
  }

  window._driverGpsWatchId =
    navigator.geolocation.watchPosition(

      async position => {

        try {

          await authFetch(

            `/orders/${orderId}/driver-location`,

            {
              method: 'POST',

              body: JSON.stringify({

                latitude:
                  position.coords.latitude,

                longitude:
                  position.coords.longitude,
              }),
            }
          )

        } catch (err) {

          console.error(
            'GPS update error:',
            err
          )
        }
      },

      err => {

        console.error(
          'GPS error:',
          err
        )
      },

      {

        enableHighAccuracy: true,

        maximumAge: 10000,

        timeout: 15000,
      }
    )
}

  const ta = document.createElement('textarea')
  ta.value = text
  ta.style.position = 'fixed'
  ta.style.left = '-9999px'
  document.body.appendChild(ta)
  ta.select()
  try {
    document.execCommand('copy')
  } catch (e) { /* ignore */ }
  document.body.removeChild(ta)
}

function startTimers() {
  const update = () => {
    document.querySelectorAll('[id^="timerBadge-"]').forEach(el => {
      const ts = parseInt(el.dataset.updatedat)
      if (isNaN(ts)) return
      const elapsed = Date.now() - ts
      const mins = Math.floor(elapsed / 60000)
      if (mins >= 30) {
        el.className = 'timer-badge severe'
      } else if (mins >= 15) {
        el.className = 'timer-badge warning'
      }
      if (mins < 60) {
        el.textContent = `⏱ ${mins} min`
      } else {
        const hrs = Math.floor(mins / 60)
        const rem = mins % 60
        el.textContent = `⏱ ${hrs}h ${rem}min`
      }
    })
  }
  update()
  setInterval(update, 60000)
}

/* #########################################################
    09. TOGGLE AVAILABILITY
######################################################### */

let _availabilityPending = false

async function toggleAvailability(reason) {

  if (!currentUser || _availabilityPending) return
  _availabilityPending = true

  const goingUnavailable = currentUser.isAvailable

  if (goingUnavailable && !reason) {
    _availabilityPending = false
    showPauseModal()
    return
  }

  const newStatus = goingUnavailable ? false : true

  try {

    const result = await authFetch('/auth/availability', {
      method: 'PATCH',
      body: JSON.stringify({
        isAvailable: newStatus,
        pauseReason: reason || null,
      }),
    })

    currentUser.isAvailable = result.isAvailable
    currentUser.pauseReason = result.pauseReason || null
    setCurrentUser(currentUser)

    if (viewTab === 'orders') {
      loadOrders()
    }
  }

  catch (err) {
    console.error('Error toggling availability:', err)
  }

  _availabilityPending = false
}

function showPauseModal() {
  const overlay = document.createElement('div')
  overlay.className = 'confirm-overlay'
  overlay.innerHTML = `
    <div class="confirm-box">
      <strong>⏸ ¿Por qué te desconectas?</strong>
      <div class="pause-picker">
        <button class="pause-option" data-reason="break">☕ Descanso</button>
        <button class="pause-option" data-reason="lunch">🍴 Comida</button>
        <button class="pause-option" data-reason="fuel">⛽ Gasolina</button>
        <button class="pause-option" data-reason="end_shift">🔚 Fin turno</button>
        <button class="pause-option" data-reason="vehicle_issue">🔧 Avería</button>
        <button class="pause-option" data-reason="personal">🙋 Personal</button>
      </div>
      <div style="margin-top:14px">
        <button
          class="confirm-no"
          style="
            width:100%;
            min-height:48px;
            border:none;
            border-radius:12px;
            color:white;
            font-size:16px;
            cursor:pointer;
          "
        >
          ✖️ Cancelar
        </button>
      </div>
    </div>
  `

  overlay.querySelectorAll('.pause-option').forEach(btn => {
    btn.addEventListener('click', () => {
      document.body.removeChild(overlay)
      toggleAvailability(btn.dataset.reason)
    })
  })

  overlay.querySelector('.confirm-no').addEventListener('click', () => {
    document.body.removeChild(overlay)
  })

  document.body.appendChild(overlay)
}

/* #########################################################
   09. HANDLE LOGOUT
######################################################### */

function handleLogout() {
  clearToken()
  currentUser = null
  isLoggedIn = false
  renderLogin()
}

/* #########################################################
   10. AUTO REFRESH
######################################################### */

let isRefreshing = false

setInterval(async () => {

  if (!isLoggedIn || !currentUser || isRefreshing) {
    return
  }

  isRefreshing = true

  try {

    const activeElement = document.activeElement
    const typing = activeElement && (activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA')

    if (!typing && viewTab === 'orders') {
      await loadOrders()
    }
  }

  catch (error) {
    console.error(error)
  }

  finally {
    isRefreshing = false
  }

}, 15000)

/* #########################################################
   11. START
######################################################### */

if (isLoggedIn && currentUser) {

  try {
    const user = await authFetch('/auth/profile')
    currentUser = user
    setCurrentUser(user)
    loadOrders()
  }

  catch {
    clearToken()
    currentUser = null
    isLoggedIn = false
    renderLogin()
  }
} else {

  renderLogin()
}

startTimers()

window.addEventListener('online', () => {
  if (isLoggedIn && currentUser && viewTab === 'orders') {
    loadOrders()
  }
})

window.addEventListener('offline', () => {
  if (viewTab === 'orders') {
    loadOrders()
  }
})
