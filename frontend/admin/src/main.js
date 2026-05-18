/* #########################################################
    01. IMPORTS CSS
######################################################### */

import './styles/main.css'
import './styles/orders.css'
import './styles/products.css'

import L from 'leaflet'
import 'leaflet/dist/leaflet.css'


/* #########################################################
    02. IMPORTS API PEDIDOS
######################################################### */

import {

  loadOrders,
  createOrder,
  updateOrderStatus,
  deleteOrder,

} from './orders/orders'


/* #########################################################
    03. IMPORTS API PRODUCTOS
######################################################### */

import {

  loadProducts,
  createProduct,
  updateProduct,
  deleteProduct,

} from './products/products'

/* #########################################################
    03b. IMPORTS AUTH
######################################################### */

import {
  getToken,
  setToken,
  getCurrentUser,
  setCurrentUser,
  authFetch,
} from './auth'


/* #########################################################
   04. ROOT APP
######################################################### */

const app =
  document.querySelector('#app')


/* #########################################################
   05. TAB ACTIVA
######################################################### */

let activeTab = 'orders'

/* #########################################################
   06. CONFIG STATUS PEDIDOS
######################################################### */

const STATUS_CONFIG = {

  pending_driver: {

    color: '#6B7280',

    background: '#1F2937',

    icon: '⏳',

    label: 'Esperando Repartidor',
  },

  driver_assigned: {

    color: '#A855F7',

    background: '#2E1065',

    icon: '🏍️',

    label: 'Repartidor Asignado',
  },

  picked_up: {

    color: '#3B82F6',

    background: '#0B1F3A',

    icon: '📦',

    label: 'Recogido',
  },

  cancelled_driver: {

    color: '#EF4444',

    background: '#3A0B0B',

    icon: '🚫',

    label: 'Cancelado por Repartidor',
  },

  PENDING: {

    color: '#6B7280',

    background: '#1F2937',

    icon: '⏳',

    label: 'Pendiente',
  },

  PREPARING: {

    color: '#F59E0B',

    background: '#3B2A05',

    icon: '🍳',

    label: 'Preparando',
  },

  DRIVER_COMING: {

    color: '#A855F7',

    background: '#2E1065',

    icon: '🏍️',

    label: 'Repartidor Viene',
  },

  ON_THE_WAY: {

    color: '#3B82F6',

    background: '#0B1F3A',

    icon: '🚚',

    label: 'En Camino',
  },

  DELIVERED: {

    color: '#10B981',

    background: '#052E24',

    icon: '✅',

    label: 'Entregado',
  },

  CANCELLED: {

    color: '#EF4444',

    background: '#3A0B0B',

    icon: '❌',

    label: 'Cancelado',
  },
}


/* #########################################################
   07. VARIABLES GLOBALES
######################################################### */

let isTyping = false

let lastOrderCount = 0

let currentUser = getCurrentUser()
let isLoggedIn = !!getToken()


/* #########################################################
   08. DETECTAR ESCRITURA
######################################################### */

document.addEventListener(

  'input',

  () => {

    isTyping = true

    clearTimeout(
      window.typingTimeout
    )

    window.typingTimeout =
      setTimeout(() => {

        isTyping = false

      }, 2500)
  }
)


/* #########################################################
   09. OBTENER CONFIG STATUS
######################################################### */

function getStatusConfig(status) {

  return (
    STATUS_CONFIG[status]
    || {
      color: '#999',
      background: '#222',
      icon: '❓',
      label: status,
    }
  )
}


/* #########################################################
   10. EDITAR PRODUCTO COMPLETO
######################################################### */

async function handleEditProduct(
  product
) {

  const newName = prompt(
    'Nombre',
    product.name
  )

  if (newName === null) {
    return
  }

  const newDescription = prompt(
    'Descripción',
    product.description || ''
  )

  if (newDescription === null) {
    return
  }

  const newCategory = prompt(
    'Categoría',
    product.category || ''
  )

  if (newCategory === null) {
    return
  }

  const newImage = prompt(
    'URL imagen',
    product.imageUrl || ''
  )

  if (newImage === null) {
    return
  }

  const newPrice = prompt(
    'Precio',
    product.price
  )

  if (newPrice === null) {
    return
  }

  const newStock = prompt(
    'Stock',
    product.stock
  )

  if (newStock === null) {
    return
  }

  const newWeight = prompt(
    'Peso KG',
    product.weightKg || 0
  )

  if (newWeight === null) {
    return
  }

  await updateProduct(

    product.id,

    {

      name:
        newName,

      description:
        newDescription,

      category:
        newCategory,

      imageUrl:
        newImage,

      price:
        Number(newPrice),

      stock:
        Number(newStock),

      weightKg:
        Number(newWeight),
    }
  )

  render()
}


/* #########################################################
   11. ACTIVAR / DESACTIVAR PRODUCTO
######################################################### */

async function handleToggleProduct(
  product
) {

  await updateProduct(

    product.id,

    {
      active:
        !product.active,
    }
  )

  render()
}


/* #########################################################
   12. ELIMINAR PRODUCTO
######################################################### */

async function handleDeleteProduct(
  productId
) {

  const confirmed = confirm(
    'Eliminar producto?'
  )

  if (!confirmed) {
    return
  }

  await deleteProduct(
    productId
  )

  render()
}


/* #########################################################
   13. CREAR PRODUCTO
######################################################### */

async function handleCreateProduct(
  event
) {

  event.preventDefault()

  const name =
    document.querySelector(
      '#newProductName'
    ).value

  const description =
    document.querySelector(
      '#newProductDescription'
    ).value

  const category =
    document.querySelector(
      '#newProductCategory'
    ).value

  const imageUrl =
    document.querySelector(
      '#newProductImage'
    ).value

  const price =
    Number(
      document.querySelector(
        '#newProductPrice'
      ).value
    )

  const stock =
    Number(
      document.querySelector(
        '#newProductStock'
      ).value
    )

  const weightKg =
    Number(
      document.querySelector(
        '#newProductWeight'
      ).value
    )
  if (!name.trim()) {

    alert(
      'Nombre requerido'
    )

    return
  }

  await createProduct({

    name,
    description,
    category,
    imageUrl,
    price,
    stock,
    weightKg,

    active: true,
  })

  render()
}


/* #########################################################
   14. CREAR PEDIDO
######################################################### */

async function handleCreateOrder(
  event
) {

  event.preventDefault()

  const customer =
    document.querySelector(
      '#customer'
    ).value

  const address =
    document.querySelector(
      '#address'
    ).value

  if (!customer.trim()) {

    alert(
      'Cliente requerido'
    )

    return
  }

  if (!address.trim()) {

    alert(
      'Dirección requerida'
    )

    return
  }

  const products =
    await loadProducts()

  const items = []

  for (const product of products) {

    const qtyInput =
      document.querySelector(
        `#qty-${product.id}`
      )

    const quantity =
      Number(
        qtyInput.value
      )

    if (quantity <= 0) {
      continue
    }

    if (quantity > product.stock) {

      alert(
        `Stock insuficiente para ${product.name}`
      )

      return
    }

    items.push({

      productId:
        product.id,

      quantity,
    })
  }

  if (items.length === 0) {

    alert(
      'Debes agregar productos'
    )

    return
  }

  const customerPhone =
    document.querySelector('#customerPhone')?.value.trim()

  const deliveryInstructions =
    document.querySelector('#deliveryInstructions')?.value.trim()

  const deliveryLatitude =
    document.querySelector('#deliveryLatitude')?.value

  const deliveryLongitude =
    document.querySelector('#deliveryLongitude')?.value

  await createOrder({

    customer,
    customerPhone: customerPhone || undefined,
    deliveryInstructions: deliveryInstructions || undefined,
    address,
    items,

    ...(deliveryLatitude && { deliveryLatitude: Number(deliveryLatitude) }),
    ...(deliveryLongitude && { deliveryLongitude: Number(deliveryLongitude) }),
  })

  render()
}


/* #########################################################
   15. ELIMINAR PEDIDO
######################################################### */

async function handleDeleteOrder(
  id
) {

  const confirmed =
    confirm(
      'Eliminar pedido permanentemente?'
    )

  if (!confirmed) {
    return
  }

  await deleteOrder(id)

  render()
}


/* #########################################################
   15b. RENDER LOGIN
######################################################### */

function renderLoginView() {

  return `

    <div style="
      display:flex;
      justify-content:center;
      align-items:center;
      min-height:80vh;
    ">

      <div
        class="form-card"

        style="
          width:360px;
          background:#1F2937;
          text-align:center;
        "
      >

        <h2 style="
          color:white;
          margin-bottom:20px;
        ">
          🛒 Tiendita Admin
        </h2>

        <p style="
          color:#9CA3AF;
          margin-bottom:24px;
        ">
          Inicia sesión para administrar
        </p>

        <div
          id="loginError"

          style="
            color:#EF4444;
            margin-bottom:12px;
            display:none;
          "
        ></div>

        <form id="loginForm">

          <input
            class="input"
            type="email"
            id="loginEmail"
            placeholder="Email"
            required
          >

          <input
            class="input"
            type="password"
            id="loginPassword"
            placeholder="Contraseña"
            required
          >

          <button
            class="button"
            style="
              background:#2563EB;
              width:100%;
              padding:12px;
              border-radius:8px;
              margin-top:8px;
            "
          >
            Iniciar Sesión
          </button>

        </form>

      </div>

    </div>

  `
}


/* #########################################################
   16. RENDER TABS
######################################################### */

function renderTabs() {

  return `

    <div class="tabs">

      <button
        id="ordersTab"

        class="
          tab-button
          tab-orders
        "
      >
        🚚 Pedidos
      </button>

      <button
        id="productsTab"

        class="
          tab-button
          tab-products
        "
      >
        📦 Productos
      </button>

      <button
        id="deliveryTab"

        class="
          tab-button
        "

        style="
          background:#7C3AED
        "
      >
        🚚 Delivery
      </button>

      <button
        id="driversTab"

        class="
          tab-button
        "

        style="
          background:#0891B2
        "
      >
        🛵 Repartidores
      </button>

      <button
        id="metricsTab"

        class="
          tab-button
        "

        style="
          background:#D97706
        "
      >
        📊 Métricas
      </button>

      <button
        id="configTab"

        class="
          tab-button
        "

        style="
          background:#6B7280
        "
      >
        ⚙️ Tienda
      </button>

      ${isLoggedIn && currentUser
        ? `
          <span style="
            margin-left:auto;
            display:flex;
            align-items:center;
            gap:8px;
            color:#9CA3AF;
            font-size:14px;
          ">
            <span>
              👤 ${currentUser.name}
            </span>

            <span style="
              color:#6B7280;
              font-size:12px;
            ">
              (${currentUser.role})
            </span>

            <button
              onclick="
                window.handleLogout()
              "

              style="
                background:#374151;
                border:none;
                color:white;
                padding:6px 12px;
                border-radius:6px;
                cursor:pointer;
                font-size:13px;
              "
            >
              Salir
            </button>
          </span>
        `
        : ''
      }

    </div>

  `
}

/* #########################################################
   18b. VIEW DELIVERY
######################################################### */

async function renderDeliveryView() {

  let orders = []

  try {
    orders = await loadOrders() || []
  }

  catch (err) {
    console.error(err)
  }

  if (!Array.isArray(orders)) {
    orders = []
  }

  const activeDeliveries = orders.filter(o =>
    o.status === 'driver_assigned'
    || o.status === 'picked_up'
    || o.status === 'on_the_way'
    || o.status === 'ON_THE_WAY'
  )

  return `

    <div class="panel" style="padding:24px">

      <h2 style="color:#7C3AED">
        🚚 Delivery en curso
      </h2>

      ${activeDeliveries.length === 0 ? `

        <div class="card" style="background:#1F2937;text-align:center;padding:40px">
          <div style="font-size:48px;margin-bottom:12px">🚚</div>
          <div style="color:#9CA3AF">Sin entregas activas</div>
        </div>

      ` : activeDeliveries.map(order => `

        <div class="card" style="
          border-left:6px solid
          ${order.status === 'driver_assigned' ? '#A855F7' :
            order.status === 'picked_up' ? '#3B82F6' : '#F59E0B'};
        ">

          <div style="font-size:20px;font-weight:bold">
            👤 ${order.customer}
          </div>

          <div style="margin-top:8px;color:#9CA3AF">
            📍 ${order.address}
          </div>

          <div style="margin-top:8px;color:#9CA3AF">
            💰 $${order.total}
          </div>

          ${order.driverName ? `
            <div style="color:#C084FC;font-size:12px;margin-top:2px">
              🛵 ${order.driverName}
            </div>

            ${order.pickupCode ? `
              <div style="
                margin-top:8px;
                padding:10px;
                background:#111827;
                border:2px solid #FBBF24;
                border-radius:10px;
                text-align:center;
              ">
                <div style="
                  color:#9CA3AF;
                  font-size:11px;
                  margin-bottom:4px;
                ">
                  Código para repartidor
                </div>

                <div style="
                  color:#FBBF24;
                  font-size:28px;
                  font-weight:bold;
                  letter-spacing:4px;
                ">
                  ${order.pickupCode}
                </div>
              </div>
            ` : ''}
          ` : ''}

          <div style="margin-top:8px;font-weight:bold;color:
            ${order.status === 'driver_assigned' ? '#A855F7' :
              order.status === 'picked_up' ? '#3B82F6' : '#F59E0B'}
          ">
            ${order.status === 'driver_assigned' ? '🏍️ Repartidor Asignado' :
              order.status === 'picked_up' ? '📦 Recogido' : '🚚 En Camino'}
          </div>

        </div>

      `).join('')}

    </div>

  `
}

/* #########################################################
   18c. VIEW REPARTIDORES
######################################################### */

/* -------------------------------------------------------
    Drivers sub-tab state
------------------------------------------------------- */

let driverSubTab = 'access'

/* -------------------------------------------------------
    Drivers — Acceso (StoreDriverAccess)
------------------------------------------------------- */

async function renderDriversAccessView() {

  let access = []

  try {
    access = await authFetch('/store-driver-access/store') || []
  }

  catch (err) {
    console.error(err)
  }

  if (!Array.isArray(access)) access = []

  const approved = access.filter(a => a.status === 'approved')
  const blocked = access.filter(a => a.status === 'blocked')
  const revoked = access.filter(a => a.status === 'revoked')

  return `

    <div class="panel" style="padding:24px">

      <h2 style="color:#0891B2">
        🔐 Acceso Repartidores
      </h2>

      <div class="card" style="
        background:#111827;
        border-radius:16px;
        padding:20px;
        margin-bottom:24px;
      ">

        <h3 style="color:white;margin-bottom:12px">
          🔍 Aprobar repartidor
        </h3>

        <div id="lookupResult" style="display:none;margin-bottom:12px"></div>

        <div style="display:flex;gap:10px">
          <input
            id="lookupEmail"
            class="input"
            type="email"
            placeholder="Email del repartidor"
            required
            style="flex:1"
          >
          <button
            id="lookupDriverBtn"
            style="
              padding:12px 24px;
              background:#0891B2;
              color:white;
              border:none;
              border-radius:10px;
              font-size:15px;
              font-weight:bold;
              cursor:pointer;
            "
          >
            🔍 Buscar
          </button>
        </div>

      </div>

      ${approved.length > 0 ? `
        <h4 style="color:#10B981;margin:16px 0 8px 0">
          ✅ Aprobados (${approved.length})
        </h4>
        ${approved.map(a => `
          <div class="card" style="
            display:flex;
            justify-content:space-between;
            align-items:center;
            flex-wrap:wrap;
            gap:12px;
            border-left:6px solid #10B981;
          ">
            <div>
              <div style="font-size:18px;font-weight:bold">
                🛵 ${a.driverId.substring(0, 8)}…
              </div>
              <div style="margin-top:4px;color:#9CA3AF;font-size:13px">
                📦 ${a.completedOrders} entregas · ❌ ${a.cancelledOrders} cancelaciones
                ${a.incidentCount > 0 ? `· ⚠️ ${a.incidentCount} incidencias` : ''}
              </div>
              <div style="margin-top:2px;color:#6B7280;font-size:12px">
                🕐 ${a.approvedAt ? new Date(a.approvedAt).toLocaleDateString() : '—'}
              </div>
            </div>
            <div style="display:flex;gap:8px">
              <button
                class="link-revoke"
                data-driver="${a.driverId}"
                style="
                  padding:8px 16px;
                  background:#D97706;
                  color:white;
                  border:none;
                  border-radius:8px;
                  cursor:pointer;
                  font-size:13px;
                "
              >
                Revocar
              </button>
              <button
                class="link-block"
                data-driver="${a.driverId}"
                style="
                  padding:8px 16px;
                  background:#DC2626;
                  color:white;
                  border:none;
                  border-radius:8px;
                  cursor:pointer;
                  font-size:13px;
                "
              >
                Bloquear
              </button>
            </div>
          </div>
        `).join('')}
      ` : ''}

      ${blocked.length > 0 ? `
        <h4 style="color:#EF4444;margin:16px 0 8px 0">
          🔴 Bloqueados (${blocked.length})
        </h4>
        ${blocked.map(a => `
          <div class="card" style="
            display:flex;
            justify-content:space-between;
            align-items:center;
            flex-wrap:wrap;
            gap:12px;
            border-left:6px solid #EF4444;
          ">
            <div>
              <div style="font-size:18px;font-weight:bold;color:#EF4444">
                🛵 ${a.driverId.substring(0, 8)}…
              </div>
              <div style="margin-top:2px;color:#6B7280;font-size:12px">
                🕐 ${a.blockedAt ? new Date(a.blockedAt).toLocaleDateString() : '—'}
              </div>
            </div>
          </div>
        `).join('')}
      ` : ''}

      ${revoked.length > 0 ? `
        <h4 style="color:#F59E0B;margin:16px 0 8px 0">
          ⏸️ Revocados (${revoked.length})
        </h4>
        ${revoked.map(a => `
          <div class="card" style="
            display:flex;
            justify-content:space-between;
            align-items:center;
            flex-wrap:wrap;
            gap:12px;
            border-left:6px solid #F59E0B;
          ">
            <div>
              <div style="font-size:18px;font-weight:bold">
                🛵 ${a.driverId.substring(0, 8)}…
              </div>
              <div style="margin-top:2px;color:#6B7280;font-size:12px">
                🕐 ${a.revokedAt ? new Date(a.revokedAt).toLocaleDateString() : '—'}
              </div>
            </div>
            <button
              class="link-reapprove"
              data-driver="${a.driverId}"
              style="
                padding:8px 16px;
                background:#10B981;
                color:white;
                border:none;
                border-radius:8px;
                cursor:pointer;
                font-size:13px;
              "
            >
              Aprobar de nuevo
            </button>
          </div>
        `).join('')}
      ` : ''}

      ${access.length === 0 ? `
        <div class="card" style="background:#1F2937;text-align:center;padding:40px">
          <div style="font-size:48px;margin-bottom:12px">🔐</div>
          <div style="color:#9CA3AF">Sin relaciones con repartidores</div>
        </div>
      ` : ''}

    </div>

  `
}

/* -------------------------------------------------------
    Drivers — Historial (existing /orders/store-drivers)
------------------------------------------------------- */

async function renderDriversHistoryView() {

  let drivers = []

  try {
    drivers = await authFetch('/orders/store-drivers') || []
  }

  catch (err) {
    console.error(err)
  }

  if (!Array.isArray(drivers)) {
    drivers = []
  }

  return `

    <div class="panel" style="padding:24px">

      <h2 style="color:#6B7280">
        📜 Historial Repartidores
      </h2>

      ${drivers.length === 0 ? `

        <div class="card" style="background:#1F2937;text-align:center;padding:40px">
          <div style="font-size:48px;margin-bottom:12px">🛵</div>
          <div style="color:#9CA3AF">Sin repartidores activos</div>
        </div>

      ` : drivers.map(d => `

        <div class="card" style="
          display:flex;
          justify-content:space-between;
          align-items:center;
          flex-wrap:wrap;
          gap:12px;
        ">

          <div>
            <div style="font-size:18px;font-weight:bold">
              🛵 ${d.name}
            </div>
            <div style="margin-top:6px;color:#9CA3AF;font-size:13px">
              🚗 ${d.vehicle || 'N/A'} · ⚖️ ${d.maxWeightKg ?? '?'} KG
            </div>
          </div>

          <div style="text-align:right">
            <div style="font-weight:bold;color:${d.isAvailable ? '#10B981' : '#EF4444'}">
              ${d.isAvailable ? '🟢 Disponible' : '🔴 Ocupado'}
            </div>
            <div style="margin-top:4px;color:#9CA3AF;font-size:13px">
              📦 ${d.totalOrders} pedidos
            </div>
          </div>

        </div>

      `).join('')}

    </div>

  `
}

/* -------------------------------------------------------
    Drivers — Main view (sub-tab router)
------------------------------------------------------- */

async function renderDriversView() {

  const subTabs = `
    <div style="display:flex;gap:10px;margin-bottom:16px">
      <button
        id="driverSubAccess"
        style="
          flex:1;
          padding:12px;
          border:none;
          border-radius:10px;
          cursor:pointer;
          font-weight:bold;
          font-size:15px;
          background:${driverSubTab === 'access' ? '#0891B2' : '#374151'};
          color:white;
        "
      >
        🔐 Acceso
      </button>
      <button
        id="driverSubHistory"
        style="
          flex:1;
          padding:12px;
          border:none;
          border-radius:10px;
          cursor:pointer;
          font-weight:bold;
          font-size:15px;
          background:${driverSubTab === 'history' ? '#6B7280' : '#374151'};
          color:white;
        "
      >
        📜 Historial
      </button>
    </div>
  `

  const content = driverSubTab === 'access'
    ? await renderDriversAccessView()
    : await renderDriversHistoryView()

  return subTabs + content
}

/* #########################################################
   18d. VIEW MÉTRICAS
######################################################### */

async function renderMetricsView() {

  let metrics = {
    today: { total: 0, delivered: 0, cancelled: 0, pending: 0 },
    deliveryFeesTotal: 0,
    revenueTotal: 0,
    ordersCount: 0,
    avgDeliveryMinutes: null,
    avgClaimMinutes: null,
    cancellationRate: null,
    activeDrivers: null,
    activeOrders: null,
  }

  try {
    metrics = await authFetch('/orders/store-metrics') || metrics
  }

  catch (err) {
    console.error(err)
  }

  const isOverloaded = metrics.maxActiveDeliveries != null && metrics.activeOrders >= metrics.maxActiveDeliveries

  return `

    <div class="panel" style="padding:24px">

      ${isOverloaded ? `
        <div style="
          background:#7F1D1D;
          border:2px solid #EF4444;
          border-radius:12px;
          padding:16px;
          margin-bottom:16px;
          color:#FCA5A5;
          font-weight:bold;
          text-align:center;
          font-size:15px;
        ">
          ⚠️ Capacidad excedida: ${metrics.activeOrders} pedidos activos (máx. ${metrics.maxActiveDeliveries})
        </div>
      ` : ''}

      <h2 style="color:#D97706">
        📊 Métricas
      </h2>

      <div style="
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(200px,1fr));
        gap:16px;
        margin-bottom:24px;
      ">

        <div style="
          background:#1F2937;
          border-radius:16px;
          padding:24px;
          text-align:center;
        ">
          <div style="font-size:36px;font-weight:bold;color:#60A5FA">
            ${metrics.today.total}
          </div>
          <div style="margin-top:8px;color:#9CA3AF;font-size:14px">
            📋 Pedidos hoy
          </div>
        </div>

        <div style="
          background:#1F2937;
          border-radius:16px;
          padding:24px;
          text-align:center;
        ">
          <div style="font-size:36px;font-weight:bold;color:#10B981">
            ${metrics.today.delivered}
          </div>
          <div style="margin-top:8px;color:#9CA3AF;font-size:14px">
            ✅ Entregados hoy
          </div>
        </div>

        <div style="
          background:#1F2937;
          border-radius:16px;
          padding:24px;
          text-align:center;
        ">
          <div style="font-size:36px;font-weight:bold;color:#EF4444">
            ${metrics.today.cancelled}
          </div>
          <div style="margin-top:8px;color:#9CA3AF;font-size:14px">
            ❌ Cancelados hoy
          </div>
        </div>

        <div style="
          background:#1F2937;
          border-radius:16px;
          padding:24px;
          text-align:center;
        ">
          <div style="font-size:36px;font-weight:bold;color:#F59E0B">
            ${metrics.today.pending}
          </div>
          <div style="margin-top:8px;color:#9CA3AF;font-size:14px">
            ⏳ Pendientes hoy
          </div>
        </div>

      </div>

      <div style="
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(200px,1fr));
        gap:16px;
      ">

        <div style="
          background:#065F46;
          border-radius:16px;
          padding:24px;
          text-align:center;
        ">
          <div style="font-size:36px;font-weight:bold">
            💰 $${metrics.deliveryFeesTotal}
          </div>
          <div style="margin-top:8px;color:#9CA3AF;font-size:14px">
            🚚 Delivery fees totales
          </div>
        </div>

        <div style="
          background:#1E3A5F;
          border-radius:16px;
          padding:24px;
          text-align:center;
        ">
          <div style="font-size:36px;font-weight:bold">
            💲 $${metrics.revenueTotal}
          </div>
          <div style="margin-top:8px;color:#9CA3AF;font-size:14px">
            📈 Ingresos totales
          </div>
        </div>

        <div style="
          background:#1F2937;
          border-radius:16px;
          padding:24px;
          text-align:center;
        ">
          <div style="font-size:36px;font-weight:bold;color:#9CA3AF">
            ${metrics.ordersCount}
          </div>
          <div style="margin-top:8px;color:#9CA3AF;font-size:14px">
            📦 Pedidos totales
          </div>
        </div>

      </div>

      <div style="
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(200px,1fr));
        gap:16px;
        margin-top:16px;
      ">

        <div style="
          background:#1F2937;
          border-radius:16px;
          padding:24px;
          text-align:center;
        ">
          <div style="font-size:36px;font-weight:bold;color:#22D3EE">
            ${metrics.avgDeliveryMinutes != null ? metrics.avgDeliveryMinutes + 'm' : '—'}
          </div>
          <div style="margin-top:8px;color:#9CA3AF;font-size:14px">
            🚚 Promedio entrega
          </div>
        </div>

        <div style="
          background:#1F2937;
          border-radius:16px;
          padding:24px;
          text-align:center;
        ">
          <div style="font-size:36px;font-weight:bold;color:#A78BFA">
            ${metrics.avgClaimMinutes != null ? metrics.avgClaimMinutes + 'm' : '—'}
          </div>
          <div style="margin-top:8px;color:#9CA3AF;font-size:14px">
            🛵 Tiempo en asignar
          </div>
        </div>

        <div style="
          background:#1F2937;
          border-radius:16px;
          padding:24px;
          text-align:center;
        ">
          <div style="font-size:36px;font-weight:bold;color:#F472B6">
            ${metrics.cancellationRate != null ? metrics.cancellationRate + '%' : '—'}
          </div>
          <div style="margin-top:8px;color:#9CA3AF;font-size:14px">
            ❌ Tasa de cancelación
          </div>
        </div>

        <div style="
          background:#1F2937;
          border-radius:16px;
          padding:24px;
          text-align:center;
        ">
          <div style="font-size:36px;font-weight:bold;color:#34D399">
            ${metrics.activeDrivers ?? '—'}
          </div>
          <div style="margin-top:8px;color:#9CA3AF;font-size:14px">
            🛵 Repartidores activos
          </div>
        </div>

        <div style="
          background:#1F2937;
          border-radius:16px;
          padding:24px;
          text-align:center;
        ">
          <div style="font-size:36px;font-weight:bold;color:#FBBF24">
            ${metrics.activeOrders ?? '—'}
          </div>
          <div style="margin-top:8px;color:#9CA3AF;font-size:14px">
            📋 Pedidos activos
          </div>
        </div>

      </div>

    </div>

  `
}

/* #########################################################
    16b. RENDER CONFIG VIEW (⚙️ Tienda)
######################################################### */

async function renderConfigView() {

  let config = null

  try {
    config = await authFetch('/store-config/my')
  }

  catch (err) {
    console.error(err)
  }

  return `

    <div class="panel" style="padding:24px">

      <h2 style="color:#9CA3AF">
        ⚙️ Configuración de Tienda
      </h2>

      <div class="card" style="
        background:#111827;
        border-radius:16px;
        padding:20px;
        margin-bottom:24px;
      ">

        <h3 style="color:white;margin-bottom:16px">
          🗺️ Ubicación
        </h3>

        <p style="color:#9CA3AF;font-size:13px;margin-bottom:8px">
          Selecciona la ubicación de tu tienda en el mapa
        </p>

        <div
          id="storeMapPicker"
          style="
            height:250px;
            border-radius:12px;
            border:2px solid #374151;
            margin-bottom:8px;
          "
        ></div>

        <div
          id="storeLocationInfo"
          style="color:#9CA3AF;font-size:12px;display:${config?.latitude ? 'block' : 'none'}"
        >
          📍 ${config?.latitude != null ? `${config.latitude.toFixed(4)}, ${config.longitude?.toFixed(4)}` : ''}
        </div>

        <input type="hidden" id="storeLatitude" value="${config?.latitude ?? ''}">
        <input type="hidden" id="storeLongitude" value="${config?.longitude ?? ''}">

      </div>

      <div class="card" style="
        background:#111827;
        border-radius:16px;
        padding:20px;
        margin-bottom:24px;
      ">

        <h3 style="color:white;margin-bottom:16px">
          💰 Tarifas de delivery
        </h3>

        <form id="configForm">

          <div style="background:#1F2937;border:1px solid #374151;border-radius:12px;padding:16px;margin-bottom:16px">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
              <span style="font-size:16px">💰</span>
              <span style="color:white;font-weight:bold;font-size:14px">Tarifa base</span>
            </div>
            <input
              class="input"
              type="number"
              id="configBaseFee"
              placeholder="0"
              step="0.01"
              value="${config?.baseDeliveryFee ?? 20}"
              style="width:100%;font-size:16px;padding:12px"
            >
            <div style="color:#6B7280;font-size:12px;margin-top:6px">
              Pago mínimo estimado al repartidor
            </div>
          </div>

          <div style="background:#1F2937;border:1px solid #374151;border-radius:12px;padding:16px;margin-bottom:16px">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
              <span style="font-size:16px">📍</span>
              <span style="color:white;font-weight:bold;font-size:14px">Extra por distancia</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              <input
                class="input"
                type="number"
                id="configFeePerKm"
                placeholder="0"
                step="0.01"
                value="${config?.feePerKm ?? 5}"
                style="flex:1;font-size:16px;padding:12px"
              >
              <span style="color:#9CA3AF;font-size:14px;white-space:nowrap">por km</span>
            </div>
            <div style="color:#6B7280;font-size:12px;margin-top:6px">
              Se suma por cada kilómetro aproximado
            </div>
          </div>

          <div style="background:#1F2937;border:1px solid #374151;border-radius:12px;padding:16px;margin-bottom:16px">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
              <span style="font-size:16px">📦</span>
              <span style="color:white;font-weight:bold;font-size:14px">Extra por peso</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              <input
                class="input"
                type="number"
                id="configFeePerKg"
                placeholder="0"
                step="0.01"
                value="${config?.feePerKg ?? 3}"
                style="flex:1;font-size:16px;padding:12px"
              >
              <span style="color:#9CA3AF;font-size:14px;white-space:nowrap">por kg</span>
            </div>
            <div style="color:#6B7280;font-size:12px;margin-top:6px">
              Se suma según el peso del pedido
            </div>
          </div>

          <div
            id="feePreview"

            style="
              background:#0F172A;
              border:1px solid #1E293B;
              border-radius:12px;
              padding:14px 16px;
              margin-bottom:18px;
              color:#94A3B8;
              font-size:13px;
              line-height:1.6;
            "
          >
   Ejemplo real:<br>
  Pedido de 2 km y 1 kg<br>
  → repartidor recibiría aprox:
  <strong style="color:white">
    $${(config?.baseDeliveryFee ?? 20)
      + (config?.feePerKm ?? 5) * 2
      + (config?.feePerKg ?? 3)}
  </strong>
</div>

<div style="
  color:#6B7280;
  font-size:11px;
  line-height:1.5;
  margin-bottom:18px;
  opacity:0.8;
">
  Estos valores ayudan a estimar el pago sugerido para el repartidor.
  La tienda decide la compensación real.
</div>

          <div style="display:flex;gap:12px;margin-bottom:12px">
            <input
              class="input"
              type="number"
              id="configMaxDistance"
              placeholder="Distancia máxima (km)"
              step="0.1"
              value="${config?.maxDeliveryDistanceKm ?? ''}"
              style="flex:1"
            >
            <input
              class="input"
              type="number"
              id="configMaxDeliveries"
              placeholder="Capacidad máxima"
              step="1"
              value="${config?.maxActiveDeliveries ?? ''}"
              style="flex:1"
            >
          </div>

          <h4 style="color:white;margin:16px 0 8px 0">
            💳 Métodos de pago
          </h4>

          <div style="display:flex;gap:16px;margin-bottom:12px">
            <label style="color:white;display:flex;align-items:center;gap:6px">
              <input
                type="checkbox"
                id="configAcceptsCash"
                ${config?.acceptsCash !== false ? 'checked' : ''}
              >
              💵 Efectivo
            </label>
            <label style="color:white;display:flex;align-items:center;gap:6px">
              <input
                type="checkbox"
                id="configAcceptsCard"
                ${config?.acceptsCard ? 'checked' : ''}
              >
              💳 Tarjeta
            </label>
          </div>

          <h4 style="color:white;margin:16px 0 8px 0">
            🕐 Horario operativo
          </h4>

          <div style="display:flex;gap:12px;margin-bottom:12px">
            <input
              class="input"
              type="time"
              id="configOpensAt"
              value="${config?.opensAt ?? '09:00'}"
              style="flex:1"
            >
            <input
              class="input"
              type="time"
              id="configClosesAt"
              value="${config?.closesAt ?? '18:00'}"
              style="flex:1"
            >
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">
            ${['mon','tue','wed','thu','fri','sat','sun'].map(d => {
              const labels = {mon:'Lun',tue:'Mar',wed:'Mié',thu:'Jue',fri:'Vie',sat:'Sáb',sun:'Dom'}
              const activeDays = config?.activeDays ? JSON.parse(config.activeDays) : ['mon','tue','wed','thu','fri']
              return `
                <label style="color:white;display:flex;align-items:center;gap:4px;font-size:13px">
                  <input
                    type="checkbox"
                    class="config-day"
                    value="${d}"
                    ${activeDays.includes(d) ? 'checked' : ''}
                  >
                  ${labels[d]}
                </label>
              `
            }).join('')}
          </div>

          <button
            type="submit"
            style="
              width:100%;
              padding:14px;
              background:#6B7280;
              color:white;
              border:none;
              border-radius:12px;
              font-size:16px;
              font-weight:bold;
              cursor:pointer;
            "
          >
            💾 Guardar configuración
          </button>

        </form>

      </div>

    </div>

  `
}

/* #########################################################
    17. RENDER ORDERS VIEW
######################################################### */

async function renderOrdersView() {

  let orders = []

  try {
    orders = await loadOrders() || []
  }

  catch (err) {
    console.error(err)
  }

  if (!Array.isArray(orders)) {
    orders = []
  }

  let products = []

  try {
    products = await loadProducts() || []
  }

  catch (err) {
    console.error(err)
  }

  if (!Array.isArray(products)) {
    products = []
  }

  return `

    <div class="panel" style="padding:24px">

      <h2 style="color:#60A5FA">
        🚚 Pedidos
      </h2>

      <div class="card" style="
        background:#111827;
        border-radius:16px;
        padding:20px;
        margin-bottom:24px;
      ">

        <h3 style="color:white;margin-bottom:16px">
          ✍️ Nuevo Pedido
        </h3>

        <form id="orderForm">

          <input
            class="input"
            type="text"
            id="customer"
            placeholder="Nombre del cliente"
            required
            style="margin-bottom:12px"
          >

          <input
            class="input"
            type="tel"
            id="customerPhone"
            placeholder="📞 Teléfono del cliente"
            style="margin-bottom:12px"
          >

          <textarea
            id="deliveryInstructions"
            placeholder="📝 Instrucciones de entrega"
            style="
              width:100%;
              padding:12px;
              border-radius:8px;
              border:none;
              background:#1F2937;
              color:white;
              font-size:14px;
              resize:vertical;
              min-height:60px;
              margin-bottom:12px;
            "
          ></textarea>

          <input
            class="input"
            type="text"
            id="address"
            placeholder="Dirección"
            required
            style="margin-bottom:12px"
          >

          <div style="margin-bottom:12px">
            <label style="color:#9CA3AF;font-size:13px;display:block;margin-bottom:6px">
              🗺️ Selecciona ubicación en el mapa
            </label>
            <div
              id="mapPicker"
              style="
                height:250px;
                border-radius:12px;
                border:2px solid #374151;
                margin-bottom:8px;
              "
            ></div>
            <div
              id="locationInfo"
              style="color:#9CA3AF;font-size:12px;display:none"
            ></div>
            <input
              type="hidden"
              id="deliveryLatitude"
            >
            <input
              type="hidden"
              id="deliveryLongitude"
            >
          </div>

          <div style="margin-bottom:12px">
            <label style="color:#9CA3AF;font-size:13px;display:block;margin-bottom:8px">
              📦 Productos
            </label>
            ${products.map(p => `
              <div style="
                display:flex;
                justify-content:space-between;
                align-items:center;
                padding:8px 0;
                border-bottom:1px solid #1F2937;
              ">
                <span style="color:white;font-size:14px">
                  ${p.name} — <strong>$${p.price}</strong>
                  ${p.weightKg ? `<span style="color:#9CA3AF;font-size:12px"> (${p.weightKg} KG)</span>` : ''}
                </span>
                <input
                  type="number"
                  id="qty-${p.id}"
                  min="0"
                  max="${p.stock}"
                  value="0"
                  style="
                    width:70px;
                    padding:8px;
                    border-radius:8px;
                    border:none;
                    background:#1F2937;
                    color:white;
                    text-align:center;
                    font-size:14px;
                  "
                >
              </div>
            `).join('')}
          </div>

          <button
            type="submit"
            style="
              width:100%;
              padding:14px;
              background:#2563EB;
              color:white;
              border:none;
              border-radius:12px;
              font-size:16px;
              font-weight:bold;
              cursor:pointer;
            "
          >
            ➕ Crear Pedido
          </button>

        </form>

      </div>

      <h3 style="color:white;margin-bottom:12px">
        📋 Todos los Pedidos
      </h3>

      ${orders.length === 0 ? `
        <div style="color:#9CA3AF;text-align:center;padding:24px">
          Sin pedidos aún
        </div>
      ` : (() => {

        const ageMinutes = (o) =>
          Math.round((Date.now() - new Date(o.createdAt).getTime()) / 60000)

        const groups = {
          pending_driver: { label: '⏳ Pendientes', orders: [], color: '#6B7280' },
          preparing: { label: '👨‍🍳 Preparando', orders: [], color: '#FBBF24' },
          ready_for_pickup: { label: '📦 Listo para recoger', orders: [], color: '#34D399' },
          driver_assigned: { label: '🏍️ Asignados', orders: [], color: '#A855F7' },
          delivery_attempted: { label: '📍 Intento', orders: [], color: '#F59E0B' },
          customer_unreachable: { label: '🙅 No responde', orders: [], color: '#EF4444' },
          picked_up: { label: '📦 Recogidos', orders: [], color: '#3B82F6' },
          delivered: { label: '✅ Entregados', orders: [], color: '#10B981' },
          cancelled_driver: { label: '🚫 Cancelados', orders: [], color: '#EF4444' },
          CANCELLED: { label: '❌ Cancelados', orders: [], color: '#EF4444' },
        }

        orders.forEach(o => {
          const g = groups[o.status] || { label: o.status, orders: [], color: '#6B7280' }
          if (!g.orders) g.orders = []
          g.orders.push(o)
        })

        const statusOrder = ['pending_driver', 'preparing', 'ready_for_pickup', 'driver_assigned', 'delivery_attempted', 'customer_unreachable', 'picked_up', 'delivered', 'cancelled_driver', 'CANCELLED']

        return statusOrder.map(key => {
          const group = groups[key]
          if (!group || !group.orders?.length) return ''

          const delayed =
            key === 'pending_driver' ? { threshold: 15, color: '#F59E0B' }
            : key === 'preparing' ? { threshold: 30, color: '#F59E0B' }
            : key === 'ready_for_pickup' ? { threshold: 15, color: '#F59E0B' }
            : key === 'driver_assigned' ? { threshold: 20, color: '#EF4444' }
            : key === 'delivery_attempted' ? { threshold: 20, color: '#DC2626' }
            : key === 'picked_up' ? { threshold: 45, color: '#DC2626' }
            : null

          return `
            <h4 style="color:${group.color};margin:16px 0 8px 0;font-size:15px">
              ${group.label} (${group.orders.length})
            </h4>
            ${group.orders.slice(0, 20).map(order => {
              const mins = ageMinutes(order)
              const isDelayed = delayed && mins > delayed.threshold

              return `
                <div style="
                  background:#1F2937;
                  border-radius:12px;
                  padding:16px;
                  margin-bottom:8px;
                  border-left:6px solid ${isDelayed ? delayed.color : group.color};
                  ${isDelayed ? `border:2px solid ${delayed.color};` : ''}
                ">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start">
                    <div style="flex:1">
                      <div style="font-weight:bold;color:white">
                        👤 ${order.customer}
                      </div>
                      ${order.customerPhone ? `
                        <div style="color:#93C5FD;font-size:13px;margin-top:2px">
                          📞 ${order.customerPhone}
                        </div>
                      ` : ''}
                      ${order.deliveryInstructions ? `
                        <div style="color:#FDE68A;font-size:12px;margin-top:2px;font-style:italic">
                          📝 ${order.deliveryInstructions}
                        </div>
                      ` : ''}
                      <div style="color:#9CA3AF;font-size:13px;margin-top:2px">
                        📍 ${order.address}
                      </div>
                      ${order.hasCoordinates ? `
                        <div style="color:#6B7280;font-size:11px;margin-top:2px">
                          🗺️ ${order.deliveryLatitude?.toFixed(4)}, ${order.deliveryLongitude?.toFixed(4)}
                        </div>
                      ` : ''}
                      ${order.driverName ? `
                        <div style="color:#C084FC;font-size:12px;margin-top:2px">
                          🛵 ${order.driverName}
                        </div>
                      ` : ''}

                      ${order.pickupCode ? `
                        <div style="
                          margin-top:8px;
                          padding:10px;
                          background:#111827;
                          border:2px solid #FBBF24;
                          border-radius:10px;
                          text-align:center;
                        ">
                          <div style="
                            color:#9CA3AF;
                            font-size:11px;
                            margin-bottom:4px;
                          ">
                            Código para repartidor
                          </div>

                          <div style="
                            color:#FBBF24;
                            font-size:28px;
                            font-weight:bold;
                            letter-spacing:4px;
                          ">
                            ${order.pickupCode}
                          </div>
                        </div>
                      ` : ''}

                      
                      ${isDelayed ? `
                        <div style="color:${delayed.color};font-size:12px;font-weight:bold;margin-top:4px">
                          ⚠️ ${mins} min — retrasado
                        </div>
                      ` : ''}
                      ${order.status === 'preparing' ? `
                        <button
                          class="order-action-btn"
                          data-order-id="${order.id}"
                          data-action="ready_for_pickup"
                          style="
                            margin-top:8px;
                            padding:8px 16px;
                            background:#34D399;
                            color:black;
                            border:none;
                            border-radius:8px;
                            font-size:13px;
                            font-weight:bold;
                            cursor:pointer;
                          "
                        >
                          ✅ Marcar listo para recoger
                        </button>
                      ` : ''}
                      ${order.status === 'ready_for_pickup' ? `
                        <button
                          class="order-action-btn"
                          data-order-id="${order.id}"
                          data-action="driver_assigned"
                          style="
                            margin-top:8px;
                            padding:8px 16px;
                            background:#A855F7;
                            color:white;
                            border:none;
                            border-radius:8px;
                            font-size:13px;
                            font-weight:bold;
                            cursor:pointer;
                          "
                        >
                          🛵 Asignar repartidor manualmente
                        </button>
                      ` : ''}
                    </div>
                    <div style="text-align:right;flex-shrink:0">
                      <div style="font-weight:bold;color:white">
                        💰 $${order.total}
                      </div>
                      ${order.paymentMethod ? `
                        <div style="font-size:11px;margin-top:4px;color:${order.paymentMethod === 'cash' ? '#F59E0B' : '#3B82F6'}">
                          ${order.paymentMethod === 'cash' ? '💵 Efectivo' : '💳 Tarjeta'}
                        </div>
                      ` : ''}
                      <div style="font-size:11px;color:#6B7280;margin-top:4px">
                        🕐 ${new Date(order.createdAt).toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                </div>
              `
            }).join('')}
          `
        }).join('')
      })()}

    </div>

  `
}

/* #########################################################
    18. RENDER PRODUCTS VIEW
######################################################### */

async function renderProductsView() {

  let products = []

  try {
    products = await loadProducts() || []
  }

  catch (err) {
    console.error(err)
  }

  if (!Array.isArray(products)) {
    products = []
  }

  return `

    <div class="panel" style="padding:24px">

      <h2 style="color:#F59E0B">
        📦 Productos
      </h2>

      <div class="card" style="
        background:#111827;
        border-radius:16px;
        padding:20px;
        margin-bottom:24px;
      ">

        <h3 style="color:white;margin-bottom:16px">
          ✍️ Nuevo Producto
        </h3>

        <form id="productForm">

          <input
            class="input"
            type="text"
            id="newProductName"
            placeholder="Nombre"
            required
            style="margin-bottom:12px"
          >

          <input
            class="input"
            type="text"
            id="newProductDescription"
            placeholder="Descripción"
            style="margin-bottom:12px"
          >

          <input
            class="input"
            type="text"
            id="newProductCategory"
            placeholder="Categoría"
            style="margin-bottom:12px"
          >

          <input
            class="input"
            type="url"
            id="newProductImage"
            placeholder="URL imagen"
            style="margin-bottom:12px"
          >

          <div style="display:flex;gap:12px;margin-bottom:12px">
            <input
              class="input"
              type="number"
              id="newProductPrice"
              placeholder="Precio"
              step="0.01"
              required
              style="flex:1"
            >
            <input
              class="input"
              type="number"
              id="newProductStock"
              placeholder="Stock"
              required
              style="flex:1"
            >
            <input
              class="input"
              type="number"
              id="newProductWeight"
              placeholder="Peso KG"
              step="0.1"
              style="flex:1"
            >
          </div>

          <button
            type="submit"
            style="
              width:100%;
              padding:14px;
              background:#F59E0B;
              color:white;
              border:none;
              border-radius:12px;
              font-size:16px;
              font-weight:bold;
              cursor:pointer;
            "
          >
            ➕ Crear Producto
          </button>

        </form>

      </div>

      <h3 style="color:white;margin-bottom:12px">
        📦 Todos los Productos
      </h3>

      ${products.length === 0 ? `
        <div style="color:#9CA3AF;text-align:center;padding:24px">
          Sin productos aún
        </div>
      ` : products.map(p => `
        <div style="
          background:#1F2937;
          border-radius:12px;
          padding:16px;
          margin-bottom:10px;
          display:flex;
          justify-content:space-between;
          align-items:center;
        ">
          <div>
            <div style="font-weight:bold;color:white">
              ${p.active ? '✅' : '⏸️'} ${p.name}
            </div>
            <div style="color:#9CA3AF;font-size:13px;margin-top:4px">
              💰 $${p.price} · 📦 ${p.stock} en stock
              ${p.weightKg ? `· ⚖️ ${p.weightKg} KG` : ''}
            </div>
          </div>
          <div style="display:flex;gap:8px">
            <button
              onclick="window.toggleProduct('${p.id}')"
              style="
                padding:8px 14px;
                border:none;
                border-radius:8px;
                background:#374151;
                color:white;
                cursor:pointer;
                font-size:13px;
              "
            >
              ${p.active ? '⏸️' : '▶️'}
            </button>
            <button
              onclick="window.editProduct('${p.id}')"
              style="
                padding:8px 14px;
                border:none;
                border-radius:8px;
                background:#2563EB;
                color:white;
                cursor:pointer;
                font-size:13px;
              "
            >
              ✏️
            </button>
            <button
              onclick="window.removeProduct('${p.id}')"
              style="
                padding:8px 14px;
                border:none;
                border-radius:8px;
                background:#EF4444;
                color:white;
                cursor:pointer;
                font-size:13px;
              "
            >
              🗑️
            </button>
          </div>
        </div>
      `).join('')}

    </div>

  `
}

/* #########################################################
    19. RENDER PRINCIPAL
######################################################### */

async function render() {

  if (!isLoggedIn) {

    document.title =
      'Tiendita Admin - Login'

    app.innerHTML =
      renderLoginView()

    const loginForm =
      document.querySelector(
        '#loginForm'
      )

    if (loginForm) {

      loginForm.onsubmit =
        async (e) => {

          e.preventDefault()

          const email =
            document
              .querySelector(
                '#loginEmail'
              ).value

          const password =
            document
              .querySelector(
                '#loginPassword'
              ).value

          try {

            const res =
              await fetch(
                'http://192.168.1.86:3000/auth/login',
                {
                  method: 'POST',
                  headers: {
                    'Content-Type':
                      'application/json',
                  },
                  body:
                    JSON.stringify({
                      email,
                      password,
                    }),
                }
              )

            if (!res.ok) {

              throw new Error(
                'Credenciales inválidas'
              )
            }

            const data =
              await res.json()

            setToken(data.token)

            setCurrentUser(
              data.user
            )

            currentUser =
              data.user

            isLoggedIn = true

            render()
          }

          catch (err) {

            const errEl =
              document
                .getElementById(
                  'loginError'
                )

            errEl.textContent =
              err.message

            errEl.style.display =
              'block'
          }
        }
    }

    return
  }

  let content = ''

  try {

    if (activeTab === 'orders') {

      content =
        await renderOrdersView()
    }

    else if (
      activeTab === 'products'
    ) {

      content =
        await renderProductsView()
    }

    else if (
      activeTab === 'delivery'
    ) {

      content =
        await renderDeliveryView()
    }

    else if (
      activeTab === 'drivers'
    ) {

      content =
        await renderDriversView()
    }

    else if (
      activeTab === 'metrics'
    ) {

      content =
        await renderMetricsView()
    }

    else if (
      activeTab === 'config'
    ) {

      content =
        await renderConfigView()
    }
  }

  catch (err) {

    console.error(
      'Render error:',
      err
    )

    content = `

      <div style="
        padding:40px;
        text-align:center;
        color:#EF4444;
      ">
        Error al cargar vista.
        Recargando...
      </div>
    `

    setTimeout(
      () => window.location.reload(),
      2000
    )

    isLoggedIn = false
  }

  const lastSync = localStorage.getItem('tiendita_admin_lastSync')
  const lastSyncText = lastSync ? timeAgo(Number(lastSync)) : null

  app.innerHTML = `

    <div class="app">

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

      <h1 class="title">
        🛒 Tiendita Admin
      </h1>

      ${lastSyncText ? `
        <div style="text-align:center;color:#6B7280;font-size:11px;margin-top:-8px;margin-bottom:8px">
          Última actualización: ${lastSyncText}
        </div>
      ` : ''}

      ${renderTabs()}

      ${content}

    </div>

  `

  if (navigator.onLine) {
    localStorage.setItem('tiendita_admin_lastSync', Date.now().toString())
  }

  document
    .querySelector('#ordersTab')
    .addEventListener('click', () => {

      activeTab = 'orders'
      localStorage.setItem('tiendita_admin_activeTab', 'orders')

      render()
    })

  document
    .querySelector('#productsTab')
    .addEventListener('click', () => {

      activeTab = 'products'
      localStorage.setItem('tiendita_admin_activeTab', 'products')

      render()
    })

document
  .querySelector('#deliveryTab')
  ?.addEventListener('click', () => {

    activeTab = 'delivery'
    localStorage.setItem('tiendita_admin_activeTab', 'delivery')

    render()
  })

  document
    .querySelector('#driversTab')
    ?.addEventListener('click', () => {

      activeTab = 'drivers'
      localStorage.setItem('tiendita_admin_activeTab', 'drivers')

      render()
    })

  document
    .querySelector('#metricsTab')
    ?.addEventListener('click', () => {

      activeTab = 'metrics'
      localStorage.setItem('tiendita_admin_activeTab', 'metrics')

      render()
    })

  document
    .querySelector('#configTab')
    ?.addEventListener('click', () => {

      activeTab = 'config'
      localStorage.setItem('tiendita_admin_activeTab', 'config')

      render()
    })

  /* -------------------------------------------------------
      Driver sub-tab handlers
  ------------------------------------------------------- */

  document
    .querySelector('#driverSubAccess')
    ?.addEventListener('click', () => {
      driverSubTab = 'access'
      render()
    })

  document
    .querySelector('#driverSubHistory')
    ?.addEventListener('click', () => {
      driverSubTab = 'history'
      render()
    })

  document
    .querySelector('#lookupDriverBtn')
    ?.addEventListener('click', async () => {
      const email = document.querySelector('#lookupEmail')?.value.trim()
      if (!email) { alert('Ingresa un email'); return }
      const resultEl = document.querySelector('#lookupResult')
      try {
        const driver = await authFetch('/store-driver-access/lookup', {
          method: 'POST',
          body: JSON.stringify({ email }),
        })
        resultEl.style.display = 'block'
        resultEl.innerHTML = `
          <div style="
            background:#065F46;
            border-radius:10px;
            padding:14px;
            display:flex;
            justify-content:space-between;
            align-items:center;
            flex-wrap:wrap;
            gap:10px;
          ">
            <div>
              <strong style="color:white">🛵 ${driver.name}</strong>
              <div style="color:#9CA3AF;font-size:13px;margin-top:2px">
                📧 ${driver.email} · 🚗 ${driver.vehicle || 'N/A'}
              </div>
            </div>
            <button
              id="approveLookupBtn"
              data-driver="${driver.id}"
              style="
                padding:10px 20px;
                background:#10B981;
                color:white;
                border:none;
                border-radius:8px;
                font-size:14px;
                font-weight:bold;
                cursor:pointer;
              "
            >
              ✅ Aprobar
            </button>
          </div>
        `
        document.querySelector('#approveLookupBtn')
          ?.addEventListener('click', async (e) => {
            const driverId = e.target.dataset.driver
            try {
              await authFetch(`/store-driver-access/${driverId}/approve`, { method: 'POST' })
              alert('✅ Repartidor aprobado')
              render()
            } catch (err) {
              alert('Error: ' + err.message)
            }
          })
      } catch (err) {
        resultEl.style.display = 'block'
        resultEl.innerHTML = `
          <div style="background:#7F1D1D;border-radius:10px;padding:14px;color:#FCA5A5">
            ❌ ${err.message}
          </div>
        `
      }
    })

  document.querySelectorAll('.link-revoke').forEach(btn => {
    btn.addEventListener('click', async () => {
      const driverId = btn.dataset.driver
      if (!confirm('¿Revocar acceso de este repartidor?')) return
      try {
        await authFetch(`/store-driver-access/${driverId}/revoke`, { method: 'POST' })
        render()
      } catch (err) { alert('Error: ' + err.message) }
    })
  })

  document.querySelectorAll('.link-block').forEach(btn => {
    btn.addEventListener('click', async () => {
      const driverId = btn.dataset.driver
      if (!confirm('¿Bloquear repartidor para esta tienda?')) return
      try {
        await authFetch(`/store-driver-access/${driverId}/block`, { method: 'POST' })
        render()
      } catch (err) { alert('Error: ' + err.message) }
    })
  })

  document.querySelectorAll('.link-reapprove').forEach(btn => {
    btn.addEventListener('click', async () => {
      const driverId = btn.dataset.driver
      try {
        await authFetch(`/store-driver-access/${driverId}/approve`, { method: 'POST' })
        alert('✅ Repartidor aprobado de nuevo')
        render()
      } catch (err) { alert('Error: ' + err.message) }
    })
  })

  const orderForm =
    document.querySelector('#orderForm')

  if (orderForm) {

    orderForm.addEventListener(

      'submit',

      handleCreateOrder,
    )
  }

  const productForm =
    document.querySelector('#productForm')

  if (productForm) {

    productForm.addEventListener(

      'submit',

      handleCreateProduct,
    )
  }

  /* -------------------------------------------------------
      Init store map picker when config tab is active
  ------------------------------------------------------- */

  const storeMapEl =
    document.querySelector('#storeMapPicker')

  if (
    storeMapEl
    && activeTab === 'config'
    && typeof L !== 'undefined'
  ) {

    if (window._storeMap) {
      window._storeMap.remove()
      window._storeMap = null
    }

    const lat = Number(document.querySelector('#storeLatitude')?.value) || 19.4326
    const lng = Number(document.querySelector('#storeLongitude')?.value) || -99.1332

    const map =
      L.map(storeMapEl, {
        zoomControl: true,
        attributionControl: false,
      }).setView(
        [lat, lng],
        lat !== 19.4326 || lng !== -99.1332 ? 15 : 12,
      )

    L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      { maxZoom: 19 },
    ).addTo(map)

    let marker = null

    if (lat !== 19.4326 || lng !== -99.1332) {
      marker = L.marker([lat, lng], { draggable: true }).addTo(map)
      marker.on('dragend', () => {
        const pos = marker.getLatLng()
        updateStoreLocationFields(pos.lat, pos.lng)
      })
    }

    map.on('click', (e) => {
      const { lat, lng } = e.latlng
      if (marker) {
        marker.setLatLng(e.latlng)
      } else {
        marker = L.marker(e.latlng, { draggable: true }).addTo(map)
        marker.on('dragend', () => {
          const pos = marker.getLatLng()
          updateStoreLocationFields(pos.lat, pos.lng)
        })
      }
      updateStoreLocationFields(lat, lng)
    })

    function updateStoreLocationFields(lat, lng) {
      document.querySelector('#storeLatitude').value = lat.toFixed(6)
      document.querySelector('#storeLongitude').value = lng.toFixed(6)
      const info = document.querySelector('#storeLocationInfo')
      info.style.display = 'block'
      info.innerHTML = `📍 <strong>${lat.toFixed(4)}, ${lng.toFixed(4)}</strong>`
    }

    window._storeMap = map
  }

  /* -------------------------------------------------------
      Config form handler
  ------------------------------------------------------- */

  const configForm =
    document.querySelector('#configForm')

  if (configForm) {

    configForm.addEventListener(
      'submit',
      async (e) => {
        e.preventDefault()
        const activeDays = [...document.querySelectorAll('.config-day:checked')].map(cb => cb.value)
        try {
          await authFetch('/store-config', {
            method: 'PUT',
            body: JSON.stringify({
              baseDeliveryFee: Number(document.querySelector('#configBaseFee').value) || undefined,
              feePerKm: Number(document.querySelector('#configFeePerKm').value) || undefined,
              feePerKg: Number(document.querySelector('#configFeePerKg').value) || undefined,
              maxDeliveryDistanceKm: Number(document.querySelector('#configMaxDistance').value) || undefined,
              maxActiveDeliveries: Number(document.querySelector('#configMaxDeliveries').value) || undefined,
              acceptsCash: document.querySelector('#configAcceptsCash').checked,
              acceptsCard: document.querySelector('#configAcceptsCard').checked,
              latitude: Number(document.querySelector('#storeLatitude').value) || undefined,
              longitude: Number(document.querySelector('#storeLongitude').value) || undefined,
              opensAt: document.querySelector('#configOpensAt').value || undefined,
              closesAt: document.querySelector('#configClosesAt').value || undefined,
              activeDays: JSON.stringify(activeDays),
            }),
          })
          alert('✅ Configuración guardada')
          render()
        } catch (err) {
          alert('Error: ' + err.message)
        }
      },
    )
  }

  /* -------------------------------------------------------
      Order action buttons (preparing → ready_for_pickup, etc.)
  ------------------------------------------------------- */

  document.querySelectorAll('.order-action-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const orderId = btn.dataset.orderId
      const action = btn.dataset.action
      try {
        await authFetch(`/orders/${orderId}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status: action }),
        })
        render()
      } catch (err) {
        alert('Error: ' + err.message)
      }
    })
  })



  /* -------------------------------------------------------
      Init map picker when orders tab is active
  ------------------------------------------------------- */

  const mapEl =
    document.querySelector('#mapPicker')

  if (
    mapEl
    && activeTab === 'orders'
    && typeof L !== 'undefined'
  ) {

    if (window._orderMap) {
      window._orderMap.remove()
      window._orderMap = null
    }

    const map =
      L.map(mapEl, {
        zoomControl: true,
        attributionControl: false,
      }).setView(
        [19.4326, -99.1332],
        12,
      )

    L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      { maxZoom: 19 },
    ).addTo(map)

    let marker = null

    map.on('click', (e) => {

      const { lat, lng } = e.latlng

      if (marker) {
        marker.setLatLng(e.latlng)
      } else {
        marker = L.marker(e.latlng, {
          draggable: true,
        }).addTo(map)

        marker.on('dragend', () => {
          const pos = marker.getLatLng()
          updateLocationFields(pos.lat, pos.lng)
        })
      }

      updateLocationFields(lat, lng)
    })

    function updateLocationFields(lat, lng) {
      document.querySelector('#deliveryLatitude').value = lat.toFixed(6)
      document.querySelector('#deliveryLongitude').value = lng.toFixed(6)

      const info = document.querySelector('#locationInfo')
      info.style.display = 'block'
      info.innerHTML = `📍 <strong>${lat.toFixed(4)}, ${lng.toFixed(4)}</strong>`
    }

    window._orderMap = map
  }
}

/* #########################################################
    20. WINDOW HANDLERS
######################################################### */

window.updateOrder =

  async (id, status) => {

    await updateOrderStatus(
      id,
      status,
    )

    render()
  }

window.removeOrder =
  handleDeleteOrder

window.removeProduct =
  handleDeleteProduct

window.editProduct =

  async (productId) => {

    let products

    try {

      products =
        await loadProducts()
    }

    catch (err) {

      console.error(err)

      return
    }

    if (
      !Array.isArray(products)
    ) {

      return
    }

    const product =
      products.find(
        p => p.id === productId
      )

    if (!product) {
      return
    }

    await handleEditProduct(
      product
    )
  }

window.toggleProduct =

  async (productId) => {

    let products

    try {

      products =
        await loadProducts()
    }

    catch (err) {

      console.error(err)

      return
    }

    if (
      !Array.isArray(products)
    ) {

      return
    }

    const product =
      products.find(
        p => p.id === productId
      )

    if (!product) {
      return
    }

    await handleToggleProduct(
      product
    )
  }


/* #########################################################
   21. SONIDO NUEVO PEDIDO
######################################################### */

function playNotificationSound() {

  const audio =
    new Audio(
      '/notification.mp3'
    )

  audio.volume = 0.7

  audio.play()
}


/* #########################################################
   22. DETECTAR NUEVOS PEDIDOS
######################################################### */

async function checkNewOrders() {

  let orders

  try {

    orders =
      await loadOrders()
  }

  catch (err) {

    console.error(
      'Error checking new orders:',
      err
    )

    return
  }

  if (
    !Array.isArray(orders)
  ) {

    return
  }

  if (lastOrderCount === 0) {

    lastOrderCount =
      orders.length

    return
  }

  if (orders.length > lastOrderCount) {

    console.log(
      '🔔 Nuevo pedido'
    )

    playNotificationSound()
  }

  lastOrderCount =
    orders.length
}


/* #########################################################
   24. HANDLE LOGOUT
######################################################### */

window.handleLogout = () => {
  localStorage.removeItem(
    'tiendita_admin_token'
  )
  localStorage.removeItem(
    'tiendita_admin_user'
  )
  window.location.reload()
}


/* #########################################################
   25. START APP
######################################################### */

function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000)
  if (s < 60) return 'unos segundos'
  const m = Math.floor(s / 60)
  if (m === 1) return '1 min'
  if (m < 60) return m + ' min'
  return 'más de 1 hora'
}

async function init() {

  const savedTab = localStorage.getItem('tiendita_admin_activeTab')
  if (savedTab) activeTab = savedTab

  const token = getToken()

  if (token) {

    try {

      const user =
        await authFetch(
          '/auth/profile'
        )

      const stored =
        getCurrentUser()

      if (stored) {

        currentUser =
          stored

        isLoggedIn = true
      }

      else {

        currentUser =
          user

        setCurrentUser(
          user
        )

        isLoggedIn = true
      }
    }

    catch {

      localStorage.removeItem(
        'tiendita_admin_token'
      )

      localStorage.removeItem(
        'tiendita_admin_user'
      )

      currentUser =
        null

      isLoggedIn = false
    }
  }

  window.addEventListener('online', () => { render() })
  window.addEventListener('offline', () => { render() })

  render()

  setInterval(async () => {

    if (isTyping) {

      console.log(
        '⌨️ Usuario escribiendo'
      )

      return
    }

    if (!isLoggedIn) {

      return
    }

    console.log(
      '🔄 Auto refresh'
    )

    await render()

    await checkNewOrders()

  }, 30000)
}

init()
