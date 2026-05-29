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
  cancelOrder,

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
let driverSubTab = 'access'
let ordersSubTab = 'nuevos'
let orderFormOpen = false
let productFormOpen = false
let cancelModalOrderId = null
let revealedDeliveryCodes = {}
let confirmCodeReveal = null
let lastScrollY = 0

/* #########################################################
   06. CONFIG STATUS PEDIDOS
######################################################### */

const STATUS_CONFIG = {

  pending_driver: {

    color: '#6B7280',

    background: '#1F2937',

    icon: '⏳',

    label: 'Buscando driver',
  },

  preparing: {

    color: '#F59E0B',

    background: '#3B2A05',

    icon: '👨‍🍳',

    label: 'Preparando',
  },

  ready_for_pickup: {

    color: '#8B5CF6',

    background: '#2E1065',

    icon: '📦',

    label: 'Listo para recoger',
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

    label: 'En camino',
  },

  delivery_attempted: {

    color: '#F59E0B',

    background: '#3B2A05',

    icon: '🔔',

    label: 'Intento de entrega',
  },

  customer_unreachable: {

    color: '#EF4444',

    background: '#3A0B0B',

    icon: '📵',

    label: 'Cliente ilocalizable',
  },

  delivered: {

    color: '#10B981',

    background: '#052E24',

    icon: '✅',

    label: 'Entregado',
  },

  cancelled_driver: {

    color: '#EF4444',

    background: '#3A0B0B',

    icon: '🚫',

    label: 'Cancelado',
  },

  on_the_way: {

    color: '#3B82F6',

    background: '#0B1F3A',

    icon: '🚚',

    label: 'En camino',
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
  const tabs = [
    { id: 'ordersTab',   tab: 'orders',   icon: '🚚', label: 'Pedidos'      },
    { id: 'productsTab', tab: 'products', icon: '📦', label: 'Productos'    },
    { id: 'deliveryTab', tab: 'delivery', icon: '📍', label: 'Delivery'     },
    { id: 'driversTab',  tab: 'drivers',  icon: '🛵', label: 'Repartidores' },
    { id: 'metricsTab',  tab: 'metrics',  icon: '📊', label: 'Métricas'     },
    { id: 'configTab',   tab: 'config',   icon: '⚙️', label: 'Tienda'       },
  ]

  const header = isLoggedIn && currentUser ? `
    <div style="
      background:#fff;
      padding:10px 16px;
      display:flex;
      align-items:center;
      justify-content:space-between;
      border-bottom:1px solid #EFEFEF;
      position:sticky;
      top:0;
      z-index:100;
    ">
      <div style="display:flex;align-items:center;gap:8px">
        <span style="font-size:18px">🛒</span>
        <span style="font-size:15px;font-weight:800;color:#1A1A1A;letter-spacing:-0.3px">Tiendita</span>
      </div>
      <div style="display:flex;align-items:center;gap:10px">
        <span style="font-size:13px;font-weight:600;color:#444">${currentUser.name}</span>
        <button
          onclick="window.handleLogout()"
          style="
            background:#FF3008;
            border:none;
            color:white;
            padding:6px 14px;
            border-radius:20px;
            cursor:pointer;
            font-size:12px;
            font-weight:700;
            font-family:DM Sans,sans-serif;
          "
        >Salir</button>
      </div>
    </div>
  ` : ''

  const nav = `
    <div class="tabs">
      ${tabs.map(t => `
        <button
          id="${t.id}"
          class="tab-button${activeTab === t.tab ? ' active' : ''}"
        >
          <span class="tab-icon">${t.icon}</span>
          ${t.label}
        </button>
      `).join('')}
    </div>
  `

  return header + nav
}

/* #########################################################
   18b. VIEW DELIVERY — Centro de operaciones en tránsito
######################################################### */

async function renderDeliveryView() {
  let orders = []
  try {
    orders = await loadOrders() || []
  } catch (err) { console.error(err) }
  if (!Array.isArray(orders)) orders = []

  const activeDeliveries = orders.filter(o =>
    o.status === 'driver_assigned'
    || o.status === 'picked_up'
    || o.status === 'on_the_way'
  )
  window._deliveryOrders = activeDeliveries

  const now = Date.now()

  // Tiempo transcurrido desde pickedUpAt → updatedAt → createdAt
  function elapsedMin(order) {
    const ref = order.pickedUpAt || order.updatedAt || order.createdAt
    if (!ref) return 0
    return Math.floor((now - new Date(ref).getTime()) / 60000)
  }

  function isDelayed(order) {
    return elapsedMin(order) > 30
  }

  function fmtElapsed(min) {
    if (min < 60) return `${min} min`
    const h = Math.floor(min / 60)
    const m = min % 60
    return m > 0 ? `${h}h ${m}min` : `${h}h`
  }

  const STATUS_DELIVERY = {
    driver_assigned: { label: 'Asignado',  color: '#7C3AED', bg: '#EDE9FE' },
    picked_up:       { label: 'En camino', color: '#2563EB', bg: '#DBEAFE' },
    on_the_way:      { label: 'En camino', color: '#2563EB', bg: '#DBEAFE' },
  }

  const delayed = activeDeliveries.filter(isDelayed)
  const syncTime = new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })

  // Ordenar: retrasados primero
  const sorted = [...activeDeliveries].sort((a, b) => {
    const aD = isDelayed(a) ? 0 : 1
    const bD = isDelayed(b) ? 0 : 1
    if (aD !== bD) return aD - bD
    return elapsedMin(b) - elapsedMin(a)
  })

  return `
    <div class="panel">

      <!-- Header -->
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:14px">
        <div style="font-size:22px;font-weight:800;color:#1A1A1A;letter-spacing:-0.5px">
          🛵 En tránsito
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;flex-wrap:wrap">
          <span style="background:#DBEAFE;color:#1D4ED8;font-size:12px;font-weight:700;padding:4px 10px;border-radius:20px">
            ${activeDeliveries.length} activos
          </span>
          ${delayed.length > 0 ? `
            <span style="background:#FEE2E2;color:#DC2626;font-size:12px;font-weight:700;padding:4px 10px;border-radius:20px;animation:deliveryPulse 2s infinite">
              ⚠ ${delayed.length} retrasado${delayed.length > 1 ? 's' : ''}
            </span>
          ` : `
            <span style="background:#DCFCE7;color:#16A34A;font-size:12px;font-weight:700;padding:4px 10px;border-radius:20px">
              ✓ Sin retrasos
            </span>
          `}
          <span style="background:#F3F4F6;color:#6B7280;font-size:11px;font-weight:600;padding:4px 10px;border-radius:20px">
            ${syncTime}
          </span>
        </div>
      </div>

      <!-- Mapa -->
      <div style="
        position:relative;
        border-radius:14px;
        overflow:hidden;
        border:1.5px solid #E8E8E8;
        margin-bottom:16px;
        box-shadow:0 2px 8px rgba(0,0,0,0.07);
      ">
        <div id="deliveryMap" style="width:100%;height:220px;background:#E8EDF2"></div>
        ${activeDeliveries.filter(o => o.deliveryLatitude && o.deliveryLongitude).length === 0 ? `
          <div style="
            position:absolute;inset:0;
            display:flex;flex-direction:column;align-items:center;justify-content:center;
            background:rgba(248,250,252,0.92);
            font-size:13px;color:#6B7280;font-weight:500;gap:6px;
          ">
            <span style="font-size:28px">🗺️</span>
            Sin coordenadas en pedidos activos
          </div>
        ` : ''}
      </div>

      <!-- Lista compacta -->
      <div style="font-size:14px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px">
        Entregas activas
      </div>

      ${activeDeliveries.length === 0 ? `
        <div class="empty-state">
          <div class="empty-icon">📭</div>
          <p>Sin entregas en tránsito</p>
        </div>
      ` : sorted.map(order => {
        const s = STATUS_DELIVERY[order.status] || { label: order.status, color: '#6B7280', bg: '#F3F4F6' }
        const elapsed = elapsedMin(order)
        const delayed = isDelayed(order)

        return `
          <div style="
            display:flex;gap:10px;align-items:stretch;
            background:#fff;
            border-radius:12px;
            padding:8px 10px;
            margin-bottom:6px;
            border:1.5px solid ${delayed ? '#FCA5A5' : '#E8E8E8'};
            background:${delayed ? '#FFF7F7' : '#fff'};
            box-shadow:0 1px 3px rgba(0,0,0,0.06);
          ">
            <!-- Dot indicador -->
            <div style="padding-top:3px;flex-shrink:0">
              <div style="
                width:8px;height:8px;border-radius:50%;
                background:${delayed ? '#EF4444' : s.color};
                box-shadow:0 0 0 2px ${delayed ? 'rgba(239,68,68,0.2)' : 'rgba(37,99,235,0.15)'};
                ${delayed ? 'animation:deliveryDotPulse 1.5s infinite' : ''}
              "></div>
            </div>

            <!-- Contenido -->
            <div style="flex:1;min-width:0">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:3px">
                <span style="font-size:15px;font-weight:800;color:#1A1A1A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:65%">${order.customer}</span>
                <span style="
                  font-size:12px;font-weight:700;flex-shrink:0;margin-left:8px;
                  color:${delayed ? '#DC2626' : '#6B7280'};
                  ${delayed ? 'animation:deliveryPulse 2s infinite' : ''}
                ">${delayed ? '⚠ ' : ''}${fmtElapsed(elapsed)}</span>
              </div>

              <div style="font-size:12px;color:#6B7280;margin-bottom:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                📍 ${order.address || '—'}
              </div>

              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px">
                <span style="font-size:12px;color:#7C3AED;font-weight:600">
                  🛵 ${order.driverName || 'Sin repartidor'}${order.driverVehicle ? ' · ' + order.driverVehicle : ''}
                </span>
                <span style="
                  background:${s.bg};color:${s.color};
                  font-size:10px;font-weight:700;
                  padding:2px 8px;border-radius:20px;
                  text-transform:uppercase;letter-spacing:0.3px;
                  flex-shrink:0;
                ">${s.label}</span>
              </div>

              ${delayed ? `
                <div style="
                  margin-top:6px;padding:5px 8px;
                  background:#FEE2E2;border-radius:8px;
                  font-size:11px;font-weight:700;color:#B91C1C;
                ">⏰ Retrasado ${fmtElapsed(elapsed - 30)} sobre el límite</div>
              ` : ''}
            </div>
          </div>
        `
      }).join('')}

    </div>

    <style>
      @keyframes deliveryPulse {
        0%,100% { opacity:1 }
        50%      { opacity:0.6 }
      }
      @keyframes deliveryDotPulse {
        0%,100% { box-shadow:0 0 0 3px rgba(239,68,68,0.2) }
        50%      { box-shadow:0 0 0 6px rgba(239,68,68,0.08) }
      }
    </style>
  `
}
async function renderDriversAccessView() {

  let access = []
  try {
    access = await authFetch('/store-driver-access/store') || []
  } catch (err) { console.error(err) }
  if (!Array.isArray(access)) access = []

  const approved = access.filter(a => a.status === 'approved')
  const blocked  = access.filter(a => a.status === 'blocked')
  const revoked  = access.filter(a => a.status === 'revoked')

  return `
    <div class="panel">

      <div class="form-card" style="margin-bottom:16px">
        <div style="font-size:14px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px">Invitar repartidor</div>
        <div id="inviteResult" style="display:none;margin-bottom:10px"></div>
        <button id="generateInviteBtn" class="button" style="width:100%;background:#FF3008;color:#fff;font-weight:700">🔗 Generar link de invitación</button>
      </div>

      <div class="form-card" style="margin-bottom:16px">
        <div style="font-size:14px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px">Buscar repartidor</div>
        <div id="lookupResult" style="display:none;margin-bottom:10px"></div>
        <div style="display:flex;gap:8px">
          <input id="lookupEmail" class="input" type="email" placeholder="Email del repartidor" style="flex:1;margin:0">
          <button id="lookupDriverBtn" class="button" style="flex-shrink:0;padding:13px 18px">🔍</button>
        </div>
      </div>

      ${approved.length > 0 ? `
        <div style="display:flex;align-items:center;gap:8px;margin:12px 0 8px">
          <span style="background:#DCFCE7;color:#16A34A;font-size:12px;font-weight:700;padding:4px 10px;border-radius:20px">Aprobados</span>
          <span style="font-size:13px;color:#888;font-weight:600">${approved.length}</span>
        </div>
        ${approved.map(a => `
          <div class="card" style="border-left:4px solid #22C55E">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
              <div>
                <div style="font-size:15px;font-weight:800;color:#1A1A1A">🛵 ${a.driver?.name || a.driverId.substring(0,8)+'…'}</div>
                <div style="font-size:13px;color:#888;margin-top:2px">${a.driver?.email || ''} ${a.driver?.vehicle ? '· '+a.driver.vehicle : ''}</div>
                <div style="font-size:13px;color:#888;margin-top:3px">📦 ${a.completedOrders} entregas · ❌ ${a.cancelledOrders} cancelaciones${a.incidentCount > 0 ? ` · ⚠️ ${a.incidentCount} incidencias` : ''}</div>
                <div style="font-size:12px;color:#AAA;margin-top:2px">${a.approvedAt ? new Date(a.approvedAt).toLocaleDateString() : '—'}</div>
              </div>
              <div style="display:flex;gap:8px">
                <button class="link-revoke button button-sm button-warning" data-driver="${a.driverId}">Revocar</button>
                <button class="link-block button button-sm button-danger" data-driver="${a.driverId}">Bloquear</button>
              </div>
            </div>
          </div>
        `).join('')}
      ` : ''}

      ${blocked.length > 0 ? `
        <div style="display:flex;align-items:center;gap:8px;margin:12px 0 8px">
          <span style="background:#FEE2E2;color:#DC2626;font-size:12px;font-weight:700;padding:4px 10px;border-radius:20px">Bloqueados</span>
          <span style="font-size:13px;color:#888;font-weight:600">${blocked.length}</span>
        </div>
        ${blocked.map(a => `
          <div class="card" style="border-left:4px solid #EF4444">
            <div style="font-size:15px;font-weight:800;color:#EF4444">🛵 ${a.driver?.name || a.driverId.substring(0,8)+'…'}</div>
            <div style="font-size:13px;color:#AAA;margin-top:2px">${a.driver?.email || ''}</div>
            <div style="font-size:12px;color:#AAA;margin-top:2px">${a.blockedAt ? new Date(a.blockedAt).toLocaleDateString() : '—'}</div>
          </div>
        `).join('')}
      ` : ''}

      ${revoked.length > 0 ? `
        <div style="display:flex;align-items:center;gap:8px;margin:12px 0 8px">
          <span style="background:#FEF9C3;color:#CA8A04;font-size:12px;font-weight:700;padding:4px 10px;border-radius:20px">Revocados</span>
          <span style="font-size:13px;color:#888;font-weight:600">${revoked.length}</span>
        </div>
        ${revoked.map(a => `
          <div class="card" style="border-left:4px solid #F59E0B;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
            <div>
              <div style="font-size:15px;font-weight:800;color:#1A1A1A">🛵 ${a.driver?.name || a.driverId.substring(0,8)+'…'}</div>
              <div style="font-size:13px;color:#AAA;margin-top:2px">${a.driver?.email || ''}</div>
              <div style="font-size:12px;color:#AAA;margin-top:2px">${a.revokedAt ? new Date(a.revokedAt).toLocaleDateString() : '—'}</div>
            </div>
            <button class="link-reapprove button button-sm button-success" data-driver="${a.driverId}">Aprobar de nuevo</button>
          </div>
        `).join('')}
      ` : ''}

      ${access.length === 0 ? `
        <div class="empty-state">
          <div class="empty-icon">🔐</div>
          <p>Sin relaciones con repartidores</p>
        </div>
      ` : ''}

    </div>
  `
}

async function renderDriversHistoryView() {
  let drivers = []
  try {
    drivers = await authFetch('/orders/store-drivers') || []
  } catch (err) { console.error(err) }
  if (!Array.isArray(drivers)) drivers = []

  return `
    <div class="panel">
      ${drivers.length === 0 ? `
        <div class="empty-state">
          <div class="empty-icon">🛵</div>
          <p>Sin repartidores activos</p>
        </div>
      ` : drivers.map(d => `
        <div class="card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
          <div>
            <div style="font-size:16px;font-weight:800;color:#1A1A1A">🛵 ${d.name}</div>
            <div style="font-size:13px;color:#888;margin-top:3px">🚗 ${d.vehicle || 'N/A'} · ⚖️ ${d.maxWeightKg ?? '?'} kg</div>
          </div>
          <div style="text-align:right">
            <span style="
              display:inline-block;
              background:${d.isAvailable ? '#DCFCE7' : '#FEE2E2'};
              color:${d.isAvailable ? '#16A34A' : '#DC2626'};
              font-size:12px;font-weight:700;
              padding:4px 10px;border-radius:20px;
            ">${d.isAvailable ? '🟢 Disponible' : '🔴 Ocupado'}</span>
            <div style="font-size:13px;color:#888;margin-top:4px">📦 ${d.totalOrders} pedidos</div>
          </div>
        </div>
      `).join('')}
    </div>
  `
}

async function renderDriversView() {
  const subTabs = `
    <div style="display:flex;gap:8px;padding:12px 16px 0;background:#F8F8F8">
      <button id="driverSubAccess" style="
        flex:1;padding:10px;border:none;border-radius:10px;cursor:pointer;
        font-family:DM Sans,sans-serif;font-weight:700;font-size:14px;
        background:${driverSubTab === 'access' ? '#FF3008' : '#fff'};
        color:${driverSubTab === 'access' ? '#fff' : '#888'};
        box-shadow:0 1px 4px rgba(0,0,0,0.07);
      ">🔐 Acceso</button>
      <button id="driverSubHistory" style="
        flex:1;padding:10px;border:none;border-radius:10px;cursor:pointer;
        font-family:DM Sans,sans-serif;font-weight:700;font-size:14px;
        background:${driverSubTab === 'history' ? '#FF3008' : '#fff'};
        color:${driverSubTab === 'history' ? '#fff' : '#888'};
        box-shadow:0 1px 4px rgba(0,0,0,0.07);
      ">📜 Historial</button>
    </div>
  `
  const content = driverSubTab === 'access'
    ? await renderDriversAccessView()
    : await renderDriversHistoryView()
  return subTabs + content
}

/* #########################################################
    16b. RENDER CONFIG VIEW (⚙️ Tienda)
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
  } catch (err) { console.error(err) }

  const isOverloaded = metrics.maxActiveDeliveries != null && metrics.activeOrders >= metrics.maxActiveDeliveries

  return `
    <div class="panel">

      ${isOverloaded ? `
        <div style="background:#FEE2E2;border:2px solid #EF4444;border-radius:12px;padding:14px 16px;margin-bottom:16px;color:#DC2626;font-weight:700;font-size:14px;">
          ⚠️ Capacidad excedida: ${metrics.activeOrders} activos (máx. ${metrics.maxActiveDeliveries})
        </div>
      ` : ''}

      <div style="margin-bottom:16px">
        <div style="font-size:12px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px">Hoy</div>
        <div style="font-size:22px;font-weight:800;color:#1A1A1A">Resumen del día</div>
      </div>

      <div class="stats-grid">
        <div class="stat-card"><div class="stat-value" style="color:#1A1A1A">${metrics.today.total}</div><div class="stat-label">Pedidos hoy</div></div>
        <div class="stat-card"><div class="stat-value" style="color:#22C55E">${metrics.today.delivered}</div><div class="stat-label">Entregados</div></div>
        <div class="stat-card"><div class="stat-value" style="color:#EF4444">${metrics.today.cancelled}</div><div class="stat-label">Cancelados</div></div>
        <div class="stat-card"><div class="stat-value" style="color:#F59E0B">${metrics.today.pending}</div><div class="stat-label">Pendientes</div></div>
      </div>

      <div style="height:1px;background:#F0F0F0;margin:16px 0"></div>
      <div style="font-size:14px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px">Acumulado</div>

      <div class="stats-grid">
        <div class="stat-card" style="background:#FFF7ED;border:1.5px solid #FED7AA"><div class="stat-value" style="color:#EA580C">$${metrics.deliveryFeesTotal}</div><div class="stat-label" style="color:#EA580C">Delivery fees</div></div>
        <div class="stat-card" style="background:#F0FDF4;border:1.5px solid #BBF7D0"><div class="stat-value" style="color:#16A34A">$${metrics.revenueTotal}</div><div class="stat-label" style="color:#16A34A">Ingresos totales</div></div>
        <div class="stat-card"><div class="stat-value">${metrics.ordersCount}</div><div class="stat-label">Pedidos totales</div></div>
        <div class="stat-card"><div class="stat-value" style="color:#EF4444">${metrics.cancellationRate != null ? metrics.cancellationRate + "%" : "—"}</div><div class="stat-label">Cancelación</div></div>
      </div>

      <div style="height:1px;background:#F0F0F0;margin:16px 0"></div>
      <div style="font-size:14px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px">Tiempos y actividad</div>

      <div class="stats-grid">
        <div class="stat-card"><div class="stat-value" style="color:#0EA5E9">${metrics.avgDeliveryMinutes != null ? metrics.avgDeliveryMinutes + "m" : "—"}</div><div class="stat-label">Entrega prom.</div></div>
        <div class="stat-card"><div class="stat-value" style="color:#8B5CF6">${metrics.avgClaimMinutes != null ? metrics.avgClaimMinutes + "m" : "—"}</div><div class="stat-label">Asignación prom.</div></div>
        <div class="stat-card"><div class="stat-value" style="color:#22C55E">${metrics.activeDrivers ?? "—"}</div><div class="stat-label">Repartidores</div></div>
        <div class="stat-card"><div class="stat-value" style="color:#FF3008">${metrics.activeOrders ?? "—"}</div><div class="stat-label">Pedidos activos</div></div>
      </div>

    </div>
  `
}

async function renderConfigView() {

  let config = null
  try {
    config = await authFetch('/store-config/my')
  } catch (err) { console.error(err) }

  return `
    <div class="panel">

      <div style="font-size:22px;font-weight:800;color:#1A1A1A;margin-bottom:16px;letter-spacing:-0.5px">
        Configuración de tienda
      </div>

      <div class="form-card" style="margin-bottom:16px">
        <div style="font-size:14px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px">📍 Ubicación</div>
        <p style="font-size:13px;color:#888;margin:0 0 10px">Selecciona la ubicación de tu tienda en el mapa</p>
        <div id="storeMapPicker" style="height:220px;border-radius:12px;border:1.5px solid #E8E8E8;margin-bottom:8px"></div>
        <div id="storeLocationInfo" style="color:#888;font-size:12px;display:${config?.latitude ? 'block' : 'none'}">
          📍 ${config?.latitude != null ? `${config.latitude.toFixed(4)}, ${config.longitude?.toFixed(4)}` : ''}
        </div>
        <input type="hidden" id="storeLatitude" value="${config?.latitude ?? ''}">
        <input type="hidden" id="storeLongitude" value="${config?.longitude ?? ''}">
      </div>

      <div class="form-card">
        <div style="font-size:14px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:16px">💰 Tarifas de delivery</div>

        <form id="configForm">

          <div style="margin-bottom:14px">
            <label style="font-size:13px;font-weight:700;color:#444;display:block;margin-bottom:6px">Tarifa base</label>
            <input class="input" type="number" id="configBaseFee" placeholder="0" step="0.01" value="${config?.baseDeliveryFee ?? 20}" style="margin:0">
            <div style="font-size:12px;color:#AAA;margin-top:4px">Pago mínimo estimado al repartidor</div>
          </div>

          <div style="margin-bottom:14px">
            <label style="font-size:13px;font-weight:700;color:#444;display:block;margin-bottom:6px">Extra por distancia</label>
            <div style="display:flex;align-items:center;gap:8px">
              <input class="input" type="number" id="configFeePerKm" placeholder="0" step="0.01" value="${config?.feePerKm ?? 5}" style="flex:1;margin:0">
              <span style="font-size:13px;color:#888;white-space:nowrap;font-weight:600">por km</span>
            </div>
            <div style="font-size:12px;color:#AAA;margin-top:4px">Se suma por cada kilómetro aproximado</div>
          </div>

          <div style="margin-bottom:14px">
            <label style="font-size:13px;font-weight:700;color:#444;display:block;margin-bottom:6px">Extra por peso</label>
            <div style="display:flex;align-items:center;gap:8px">
              <input class="input" type="number" id="configFeePerKg" placeholder="0" step="0.01" value="${config?.feePerKg ?? 3}" style="flex:1;margin:0">
              <span style="font-size:13px;color:#888;white-space:nowrap;font-weight:600">por kg</span>
            </div>
            <div style="font-size:12px;color:#AAA;margin-top:4px">Se suma según el peso del pedido</div>
          </div>

          <div style="background:#FFF7ED;border:1.5px solid #FED7AA;border-radius:12px;padding:14px;margin-bottom:16px;font-size:13px;color:#92400E;line-height:1.6">
            Ejemplo: pedido de 2 km y 1 kg<br>
            → repartidor recibiría aprox. <strong>$${(config?.baseDeliveryFee ?? 20) + (config?.feePerKm ?? 5) * 2 + (config?.feePerKg ?? 3)}</strong>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px">
            <div>
              <label style="font-size:13px;font-weight:700;color:#444;display:block;margin-bottom:6px">Distancia máx. (km)</label>
              <input class="input" type="number" id="configMaxDistance" placeholder="—" step="0.1" value="${config?.maxDeliveryDistanceKm ?? ''}" style="margin:0">
            </div>
            <div>
              <label style="font-size:13px;font-weight:700;color:#444;display:block;margin-bottom:6px">Capacidad máx.</label>
              <input class="input" type="number" id="configMaxDeliveries" placeholder="—" step="1" value="${config?.maxActiveDeliveries ?? ''}" style="margin:0">
            </div>
          </div>

          <div style="height:1px;background:#F0F0F0;margin:16px 0"></div>

          <div style="font-size:13px;font-weight:700;color:#444;margin-bottom:10px">💳 Métodos de pago</div>
          <div style="display:flex;gap:16px;margin-bottom:16px">
            <label style="display:flex;align-items:center;gap:6px;font-size:14px;font-weight:600;color:#1A1A1A;cursor:pointer">
              <input type="checkbox" id="configAcceptsCash" ${config?.acceptsCash !== false ? 'checked' : ''}> 💵 Efectivo
            </label>
            <label style="display:flex;align-items:center;gap:6px;font-size:14px;font-weight:600;color:#1A1A1A;cursor:pointer">
              <input type="checkbox" id="configAcceptsCard" ${config?.acceptsCard ? 'checked' : ''}> 💳 Tarjeta
            </label>
          </div>

          <div style="height:1px;background:#F0F0F0;margin:16px 0"></div>

          <div style="font-size:13px;font-weight:700;color:#444;margin-bottom:10px">🕐 Horario operativo</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px">
            <input class="input" type="time" id="configOpensAt" value="${config?.opensAt ?? '09:00'}" style="margin:0">
            <input class="input" type="time" id="configClosesAt" value="${config?.closesAt ?? '18:00'}" style="margin:0">
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:20px">
            ${['mon','tue','wed','thu','fri','sat','sun'].map(d => {
              const labels = {mon:'Lun',tue:'Mar',wed:'Mié',thu:'Jue',fri:'Vie',sat:'Sáb',sun:'Dom'}
              const activeDays = config?.activeDays ? JSON.parse(config.activeDays) : ['mon','tue','wed','thu','fri']
              return `
                <label style="display:flex;align-items:center;gap:4px;font-size:13px;font-weight:600;color:#444;cursor:pointer">
                  <input type="checkbox" class="config-day" value="${d}" ${activeDays.includes(d) ? 'checked' : ''}>
                  ${labels[d]}
                </label>
              `
            }).join('')}
          </div>

          <button type="submit" class="button" style="width:100%;padding:15px;font-size:16px;border-radius:14px;background:#1A1A1A">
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

function formatOrderAge(mins) {
  if (mins < 60) return mins + 'm'
  const h = Math.floor(mins / 60)
  return h + 'h ' + (mins % 60) + 'm'
}

function getSlaClass(mins) {
  if (mins >= 45) return 'sla-crit'
  if (mins >= 30) return 'sla-err'
  if (mins >= 15) return 'sla-warn'
  return 'sla-ok'
}

function getSlaLabel(mins, status) {
  const activeStatuses = ['pending_driver', 'preparing', 'ready_for_pickup', 'picked_up', 'on_the_way', 'driver_assigned', 'delivery_attempted', 'customer_unreachable']
  const label = formatOrderAge(mins)
  if (mins > 30 && activeStatuses.includes(status)) return label + ' — retrasado'
  return label
}

function updateTimers() {
  document.querySelectorAll('.order-timer[data-ts]').forEach(el => {
    const ts = new Date(el.dataset.ts).getTime()
    const mins = Math.round((Date.now() - ts) / 60000)
    el.textContent = getSlaLabel(mins, el.dataset.status || '')
    el.className = 'order-timer ' + getSlaClass(mins)
  })
}

function scrollActiveTabIntoView() {
  const activeBtn = document.querySelector(`.orders-subtab[data-subtab="${ordersSubTab}"]`)
  if (!activeBtn) return
  const parent = activeBtn.closest('[style*="overflow-x:auto"]')
  if (!parent) return
  const pr = parent.getBoundingClientRect()
  const br = activeBtn.getBoundingClientRect()
  if (br.left >= pr.left && br.right <= pr.right) return
  requestAnimationFrame(() => {
    activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  })
}

function getOrdersTabStatuses(tab) {
  const map = {
    nuevos:     ['pending_driver', 'driver_assigned'],
    preparando: ['preparing'],
    listos:     ['ready_for_pickup'],
    enruta:     ['picked_up', 'on_the_way'],
    historial:  ['delivered', 'cancelled_driver', 'CANCELLED'],
    retrasados: ['pending_driver', 'preparing', 'ready_for_pickup', 'picked_up', 'on_the_way', 'driver_assigned', 'delivery_attempted', 'customer_unreachable'],
  }
  return (map[tab] || []).map(s => s.toLowerCase())
}

function getTabLabel(tab) {
  const labels = {
    nuevos:     'Nuevos',
    preparando: 'Preparando',
    listos:     'Listos',
    enruta:     'En ruta',
    historial:  'Historial',
  }
  return labels[tab] || tab
}

function getTabIcon(tab) {
  const icons = {
    nuevos:     '🆕',
    preparando: '👨‍🍳',
    listos:     '📦',
    enruta:     '🚚',
    historial:  '📋',
  }
  return icons[tab] || '📋'
}

async function renderOrdersView() {

  let orders = []
  try {
    orders = await loadOrders() || []
  } catch (err) { console.error(err) }
  if (!Array.isArray(orders)) orders = []

  let products = []
  try {
    products = await loadProducts() || []
  } catch (err) { console.error(err) }
  if (!Array.isArray(products)) products = []

  const ageMinutes = (o) =>
    Math.round((Date.now() - new Date(o.createdAt).getTime()) / 60000)

  /* ── KPIs ── */
  const activeStatuses = ['pending_driver', 'preparing', 'ready_for_pickup', 'picked_up', 'on_the_way', 'driver_assigned', 'delivery_attempted', 'customer_unreachable']
  const activeOrders = orders.filter(o => activeStatuses.includes(o.status))
  const todayOrders = orders.filter(o => {
    const d = new Date(o.createdAt)
    const now = new Date()
    return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  })
  const todayTotal = todayOrders.reduce((sum, o) => sum + (o.total || 0), 0)
  const enRutaOrders = orders.filter(o => o.status === 'picked_up' || o.status === 'on_the_way')
  const delayedOrders = orders.filter(o => {
    if (['delivered', 'cancelled_driver', 'CANCELLED'].includes(o.status)) return false
    const mins = ageMinutes(o)
    return mins > 30
  })

  const kpis = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
      <div class="stat-card stat-card-clickable${ordersSubTab === 'nuevos' ? ' stat-card-active' : ''}" data-kpi="nuevos" style="padding:10px">
        <div class="stat-value" style="font-size:20px">${activeOrders.length}</div>
        <div class="stat-label">Activos</div>
      </div>
      <div class="stat-card stat-card-clickable${ordersSubTab === 'historial' ? ' stat-card-active' : ''}" data-kpi="historial" style="padding:10px">
        <div class="stat-value" style="font-size:20px">$${todayTotal}</div>
        <div class="stat-label">Hoy</div>
      </div>
      <div class="stat-card stat-card-clickable${ordersSubTab === 'enruta' ? ' stat-card-active' : ''}" data-kpi="enruta" style="padding:10px">
        <div class="stat-value" style="font-size:20px;color:#2563EB">${enRutaOrders.length}</div>
        <div class="stat-label">En ruta</div>
      </div>
      <div class="stat-card stat-card-clickable${ordersSubTab === 'retrasados' ? ' stat-card-active' : ''}${delayedOrders.length > 0 ? ' stat-card-severity' : ''}" data-kpi="retrasados" style="padding:10px">
        <div class="stat-value" style="font-size:20px;${delayedOrders.length > 0 ? 'color:#EF4444' : ''}">${delayedOrders.length}</div>
        <div class="stat-label">Retrasados</div>
      </div>
    </div>
  `

  /* ── Alert strip ── */
  const alertItems = []
  if (delayedOrders.length > 0) {
    alertItems.push({ type: 'danger', text: `⚠️ ${delayedOrders.length} pedido${delayedOrders.length > 1 ? 's' : ''} retrasado${delayedOrders.length > 1 ? 's' : ''}` })
  }
  const unassignedActive = orders.filter(o => activeStatuses.includes(o.status) && !o.driverId).length
  if (unassignedActive > 0) {
    alertItems.push({ type: 'warning', text: `🛵 ${unassignedActive} repartidor${unassignedActive > 1 ? 'es' : ''} esperando asignación` })
  }
  const alertStripHtml = alertItems.length > 0 ? `
    ${alertItems.map(item => `
      <div class="alert-strip alert-strip-${item.type}">${item.text}</div>
    `).join('')}
  ` : ''

  /* ── Horizontal tabs ── */
  const tabKeys = ['nuevos', 'preparando', 'listos', 'enruta', 'historial']
  const tabCounts = {}
  tabKeys.forEach(key => {
    const statuses = getOrdersTabStatuses(key)
    tabCounts[key] = orders.filter(o => statuses.includes(o.status)).length
  })

  const ordersTabsHtml = `
    <div class="orders-tabs-wrapper">
      <div style="display:flex;gap:6px;flex-wrap:wrap;overflow-x:auto;padding-bottom:8px;padding-right:16px;-webkit-overflow-scrolling:touch">
        ${tabKeys.map(key => {
          const count = tabCounts[key]
          const isActive = ordersSubTab === key
          return `
            <button
              class="orders-subtab"
              data-subtab="${key}"
              style="
                flex-shrink:0;
                display:flex;
                align-items:center;
                gap:3px;
                padding:5px 10px;
                border:none;
                border-radius:14px;
                cursor:pointer;
                font-family:DM Sans,sans-serif;
                font-size:11px;
                font-weight:700;
                background:${isActive ? '#FF3008' : '#fff'};
                color:${isActive ? '#fff' : '#888'};
                box-shadow:0 1px 3px rgba(0,0,0,0.07);
                transition:all 0.15s;
              "
            >
              <span style="font-size:12px;line-height:1">${getTabIcon(key)}</span>
              <span>${getTabLabel(key)}</span>
              ${count > 0 ? `
                <span style="
                  display:inline-flex;
                  align-items:center;
                  justify-content:center;
                  min-width:16px;
                  height:16px;
                  padding:0 4px;
                  border-radius:8px;
                  background:${isActive ? 'rgba(255,255,255,0.25)' : '#F0F0F0'};
                  color:${isActive ? '#fff' : '#888'};
                  font-size:9px;
                  font-weight:800;
                  font-variant-numeric:tabular-nums;
                  line-height:1;
                ">${count}</span>
              ` : ''}
            </button>
          `
        }).join('')}
      </div>
    </div>
  `

  /* ── Form (hidden by default, shown via FAB) ── */
  const formHtml = orderFormOpen ? `
    <div class="form-card" style="margin-bottom:16px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <div style="font-size:16px;font-weight:800;color:#1A1A1A">Nuevo pedido</div>
        <button id="closeFormBtn" style="background:none;border:none;font-size:20px;cursor:pointer;color:#888;padding:4px">✕</button>
      </div>
      <form id="orderForm">
        <input class="input" type="text" id="customer" placeholder="Nombre del cliente" required>
        <input class="input" type="tel" id="customerPhone" placeholder="📞 Teléfono del cliente">
        <textarea
          id="deliveryInstructions"
          placeholder="📝 Instrucciones de entrega"
          style="width:100%;padding:13px 16px;border:1.5px solid #E8E8E8;border-radius:12px;margin-bottom:10px;font-size:15px;font-family:DM Sans,sans-serif;color:#1A1A1A;background:#FAFAFA;outline:none;resize:vertical;min-height:70px;box-sizing:border-box"
        ></textarea>
        <input class="input" type="text" id="address" placeholder="Dirección" required>
        <div style="margin-bottom:12px">
          <div style="font-size:12px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px">Ubicación en mapa</div>
          <div id="mapPicker" style="height:220px;border-radius:12px;border:1.5px solid #E8E8E8;margin-bottom:6px"></div>
          <div id="locationInfo" style="color:#888;font-size:12px;display:none"></div>
          <input type="hidden" id="deliveryLatitude">
          <input type="hidden" id="deliveryLongitude">
        </div>
        <div style="margin-bottom:14px">
          <div style="font-size:12px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px">Productos</div>
          ${products.map(p => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid #F0F0F0">
              <div>
                <div style="font-size:14px;font-weight:600;color:#1A1A1A">${p.name}</div>
                <div style="font-size:13px;color:#888">$${p.price}${p.weightKg ? ` · ${p.weightKg}kg` : ""}</div>
              </div>
              <input type="number" id="qty-${p.id}" min="0" max="${p.stock}" value="0" style="width:64px;padding:8px;border-radius:10px;border:1.5px solid #E8E8E8;background:#FAFAFA;color:#1A1A1A;text-align:center;font-size:15px;font-weight:700;outline:none">
            </div>
          `).join("")}
        </div>
        <button type="submit" class="button" style="width:100%;padding:15px;font-size:16px;border-radius:14px">+ Crear Pedido</button>
      </form>
    </div>
  ` : ''

  /* ── Filter orders by active tab ── */
  const normalizeStatus = (s) => (s || "").toLowerCase()

  const activeStatusesList = getOrdersTabStatuses(ordersSubTab)
  let filteredOrders = orders.filter(o => activeStatusesList.includes(normalizeStatus(o.status)))

  if (ordersSubTab === 'retrasados') {
    filteredOrders = filteredOrders.filter(o => {
      if (['delivered', 'cancelled_driver', 'CANCELLED'].includes(o.status)) return false
      return ageMinutes(o) > 30
    })
  }

  /* ── Card title for history tab ── */
  const listTitle = ordersSubTab === 'historial' ? 'Historial de pedidos' : `${getTabLabel(ordersSubTab)} (${filteredOrders.length})`

  /* ── Order cards ── */

  const STATUS = {
    pending_driver:      { label: "Esperando repartidor", color: "#6B7280",  bg: "#F3F4F6" },
    preparing:           { label: "Preparando",           color: "#D97706",  bg: "#FEF9C3" },
    ready_for_pickup:    { label: "Listo para recoger",   color: "#059669",  bg: "#D1FAE5" },
    driver_assigned:     { label: "Asignado",             color: "#7C3AED",  bg: "#EDE9FE" },
    delivery_attempted:  { label: "Intento entrega",      color: "#EA580C",  bg: "#FFEDD5" },
    customer_unreachable:{ label: "No contesta",          color: "#DC2626",  bg: "#FEE2E2" },
    picked_up:           { label: "Recogido",             color: "#2563EB",  bg: "#DBEAFE" },
    on_the_way:          { label: "En camino",            color: "#2563EB",  bg: "#DBEAFE" },
    delivered:           { label: "Entregado",            color: "#16A34A",  bg: "#DCFCE7" },
    cancelled_driver:    { label: "Cancelado",            color: "#DC2626",  bg: "#FEE2E2" },
    CANCELLED:           { label: "Cancelado",            color: "#DC2626",  bg: "#FEE2E2" },
  }

  const delayedThreshold = {
    pending_driver:      15,
    preparing:           30,
    ready_for_pickup:    15,
    driver_assigned:     20,
    picked_up:           45,
    on_the_way:          45,
  }

  const cardsHtml = filteredOrders.length === 0 ? `
    <div class="empty-state">
      <div class="empty-icon">📋</div>
      <p>Sin pedidos en esta categoría</p>
    </div>
  ` : filteredOrders.map(order => {
    const status = normalizeStatus(order.status)
    const s = STATUS[status] || { label: order.status, color: "#6B7280", bg: "#F3F4F6" }
    const mins = ageMinutes(order)
    const threshold = delayedThreshold[order.status]
    const isDelayed = threshold && mins > threshold

    const isHistory = ordersSubTab === 'historial'

    return `
      <div class="order-card-item" style="background:#fff;border-radius:14px;padding:8px;margin-bottom:4px;box-shadow:0 1px 4px rgba(0,0,0,0.07);border-left:3px solid ${isDelayed ? "#EF4444" : s.color}">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:3px">
          <div style="font-size:15px;font-weight:800;color:#1A1A1A;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
            ${order.customer}${order.customerPhone ? ` <span style="font-size:12px;font-weight:400;color:#0EA5E9">📞${order.customerPhone}</span>` : ""}
          </div>
          <div style="font-size:16px;font-weight:800;color:#1A1A1A;flex-shrink:0;margin-left:8px">$${order.total}</div>
        </div>

        ${order.deliveryInstructions ? `<div style="font-size:11px;color:#D97706;margin-bottom:2px;font-style:italic;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">📝 ${order.deliveryInstructions}</div>` : ""}

        <div style="font-size:12px;color:#888;margin-bottom:3px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.3">
          📍 ${order.address}
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px">
          <span style="font-size:11px;color:#7C3AED;font-weight:600">${order.driverName ? `🛵 ${order.driverName}` : '—'}</span>
          <span class="order-timer ${getSlaClass(mins)}" data-ts="${order.createdAt}" data-status="${order.status}" style="font-size:11px">${getSlaLabel(mins, order.status)}</span>
        </div>

        <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin-bottom:4px">
          <span style="display:inline-block;background:${s.bg};color:${s.color};font-size:10px;font-weight:700;padding:2px 7px;border-radius:20px">${s.label}</span>
          ${order.paymentMethod ? `<span style="font-size:10px;font-weight:600;color:${order.paymentMethod === "cash" ? "#D97706" : "#2563EB"}">${order.paymentMethod === "cash" ? "💵 Efectivo" : "💳 Tarjeta"}</span>` : ""}
        </div>

        ${isHistory ? `
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="order-action-btn button button-sm button-secondary" data-order-id="${order.id}" data-action="view_detail" style="flex:1">Ver detalle</button>
            <button class="order-delete-btn button button-sm button-danger" data-order-id="${order.id}" style="flex:1">🗑️ Borrar</button>
          </div>
        ` : `
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${status === "preparing" ? `
              <button class="order-action-btn button button-success button-sm" data-order-id="${order.id}" data-action="ready_for_pickup" style="flex:1">✅ Listo para recoger</button>
            ` : ""}
            ${status === "ready_for_pickup" ? `
              <button class="order-action-btn button button-sm" style="background:#7C3AED;flex:1" data-order-id="${order.id}" data-action="driver_assigned">🛵 Asignar repartidor</button>
            ` : ""}
            ${["pending_driver","preparing","ready_for_pickup","driver_assigned"].includes(status) ? `
              <button class="order-cancel-btn button button-sm button-danger" data-order-id="${order.id}" style="flex:1">🚫 Cancelar</button>
            ` : ""}
          </div>
        `}
      </div>

      ${order.pickupCode || order.deliveryCode ? `
        <div style="margin-top:6px;padding-top:6px;border-top:1px solid #F0F0F0;font-size:12px">
          ${order.pickupCode ? `
            <div style="margin-bottom:4px">
              <span>📦 Código repartidor: <strong style="font-family:monospace;font-size:14px;color:#1A1A1A;letter-spacing:2px">${order.pickupCode}</strong></span>
            </div>
          ` : ''}
          ${order.deliveryCode ? `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
              ${revealedDeliveryCodes[order.id]
                ? `<span>Código de entrega: <strong style="font-family:monospace;font-size:14px;color:#1A1A1A;letter-spacing:2px">${order.deliveryCode}</strong></span>
                   <button class="code-toggle-btn" data-order-id="${order.id}" data-type="delivery" data-action="hide" style="background:none;border:none;color:#FF3008;font-weight:700;cursor:pointer;font-size:12px;padding:2px 6px">Ocultar</button>`
                : `<span>🔐 Código de entrega oculto</span>
                   <button class="code-toggle-btn" data-order-id="${order.id}" data-type="delivery" data-action="show" style="background:#FF3008;color:#fff;border:none;padding:3px 12px;border-radius:8px;font-weight:700;cursor:pointer;font-size:12px">Mostrar</button>`
              }
            </div>
          ` : ''}
          <div style="font-size:10px;color:#AAA;margin-top:2px">⚠️ Solo para soporte al cliente.</div>
        </div>
      ` : ''}
    </div>
    `
  }).join('')

  const cancelModalHtml = cancelModalOrderId ? `
    <div class="cancel-modal-overlay" style="position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:1000;display:flex;align-items:center;justify-content:center;padding:20px">
      <div class="cancel-modal" style="background:#fff;border-radius:16px;padding:24px;width:100%;max-width:400px;box-shadow:0 20px 40px rgba(0,0,0,0.3)">
        <div style="font-size:18px;font-weight:800;color:#1A1A1A;margin-bottom:16px">🚫 Cancelar pedido</div>
        <select id="cancelReason" style="width:100%;padding:12px 16px;border:1.5px solid #E8E8E8;border-radius:12px;font-size:15px;font-weight:600;color:#1A1A1A;background:#FAFAFA;margin-bottom:12px;outline:none">
          <option value="">Selecciona una razón</option>
          <option value="out_of_stock">Sin stock</option>
          <option value="duplicate_order">Pedido duplicado</option>
          <option value="customer_cancelled">Cliente canceló</option>
          <option value="store_closed">Tienda cerrada</option>
          <option value="payment_issue">Problema de pago</option>
          <option value="other">Otro</option>
        </select>
        <textarea id="cancelNotes" placeholder="Notas opcionales" style="width:100%;padding:12px 16px;border:1.5px solid #E8E8E8;border-radius:12px;font-size:15px;font-family:DM Sans,sans-serif;color:#1A1A1A;background:#FAFAFA;outline:none;resize:vertical;min-height:80px;box-sizing:border-box;margin-bottom:16px"></textarea>
        <div style="display:flex;gap:8px">
          <button id="cancelModalClose" class="button button-sm button-secondary" style="flex:1">Cerrar</button>
          <button id="cancelModalConfirm" class="button button-sm button-danger" data-order-id="${cancelModalOrderId}" style="flex:1;background:#DC2626">🚫 Confirmar cancelación</button>
        </div>
      </div>
    </div>
  ` : ''

  const confirmCodeHtml = confirmCodeReveal ? `
    <div class="confirm-code-overlay" style="position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:1000;display:flex;align-items:center;justify-content:center;padding:20px">
      <div style="background:#fff;border-radius:16px;padding:24px;width:100%;max-width:380px;box-shadow:0 20px 40px rgba(0,0,0,0.3)">
        <div style="font-size:18px;font-weight:800;color:#1A1A1A;margin-bottom:12px">⚠️ Mostrar código</div>
        <p style="font-size:13px;color:#6B7280;line-height:1.6;margin-bottom:20px">
          ⚠️ Este código es únicamente para soporte operativo.<br><br>
          Código de recogida:<br>
          Puede compartirse con el repartidor únicamente durante la recogida del pedido.<br><br>
          Código de entrega:<br>
          Debe compartirse únicamente con el cliente final.
        </p>
        <div style="display:flex;gap:8px">
          <button id="confirmCodeCancel" class="button button-sm button-secondary" style="flex:1">Cancelar</button>
          <button id="confirmCodeAccept" class="button button-sm" style="flex:1;background:#FF3008;color:#fff;font-weight:700" data-order-id="${confirmCodeReveal.orderId}" data-type="${confirmCodeReveal.type}">Mostrar código</button>
        </div>
      </div>
    </div>
  ` : ''

  return `
    <div class="panel">
      ${kpis}
      ${alertStripHtml}
      ${ordersTabsHtml}
      ${formHtml}
      ${cardsHtml}
      ${cancelModalHtml}
      ${confirmCodeHtml}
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
  } catch (err) { console.error(err) }
  if (!Array.isArray(products)) products = []

  const productFormHtml = productFormOpen ? `
    <div class="form-card" style="margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <div style="font-size:16px;font-weight:800;color:#1A1A1A">Nuevo producto</div>
        <button id="closeProductFormBtn" style="background:none;border:none;font-size:20px;cursor:pointer;color:#888;padding:4px">✕</button>
      </div>
      <form id="productForm">
        <input class="input" type="text" id="prodName" placeholder="Nombre" required>
        <input class="input" type="text" id="prodDesc" placeholder="Descripción">
        <input class="input" type="text" id="prodCategory" placeholder="Categoría">
        <input class="input" type="url" id="prodImage" placeholder="URL imagen">
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:10px">
          <input class="input" type="number" id="prodPrice" placeholder="Precio" required style="margin:0">
          <input class="input" type="number" id="prodStock" placeholder="Stock" style="margin:0">
          <input class="input" type="number" id="prodWeight" placeholder="Peso KG" step="0.1" style="margin:0">
        </div>
        <button type="submit" class="button" style="width:100%;padding:13px;font-size:15px;border-radius:14px;background:#F59E0B">
          + Crear Producto
        </button>
      </form>
    </div>
  ` : ''

  return `
    <div class="panel">

      ${productFormHtml}

      <div style="font-size:18px;font-weight:800;color:#1A1A1A;margin:0 0 10px;letter-spacing:-0.3px">
        Productos
      </div>

      ${products.length === 0 ? `
        <div class="empty-state">
          <div class="empty-icon">📦</div>
          <p>Sin productos aún</p>
        </div>
      ` : products.map(p => `
        <div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:12px">
          <div style="flex:1">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
              <span style="font-size:16px;font-weight:800;color:#1A1A1A">${p.name}</span>
              <span style="
                background:${p.isActive !== false ? '#DCFCE7' : '#FEE2E2'};
                color:${p.isActive !== false ? '#16A34A' : '#DC2626'};
                font-size:11px;font-weight:700;
                padding:2px 8px;border-radius:20px;
              ">${p.isActive !== false ? 'Activo' : 'Inactivo'}</span>
            </div>
            <div style="font-size:14px;font-weight:700;color:#FF3008">$${p.price}</div>
            <div style="font-size:12px;color:#888;margin-top:2px">
              ${p.stock != null ? `📦 ${p.stock} en stock` : ''}
              ${p.weightKg ? ` · ⚖️ ${p.weightKg}kg` : ''}
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-shrink:0">
            <button
              onclick="window.toggleProduct('${p.id}')"
              class="button button-sm button-secondary"
            >${p.isActive !== false ? '⏸' : '▶️'}</button>
            <button
              onclick="window.editProduct('${p.id}')"
              class="button button-sm"
              style="background:#3B82F6"
            >✏️</button>
            <button
              onclick="window.deleteProduct('${p.id}')"
              class="button button-sm button-danger"
            >🗑️</button>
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

            const data =
              await authFetch(
                '/auth/login',
                {
                  method: 'POST',
                  body: JSON.stringify({
                    email,
                    password,
                  }),
                }
              )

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
      10000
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
        <div style="text-align:right;color:#22C55E;font-size:9px;font-weight:600;letter-spacing:0.3px;margin-top:-3px;margin-bottom:2px;line-height:1">
          ● ${lastSyncText}
        </div>
      ` : ''}

      ${renderTabs()}

      ${content}

      ${activeTab === 'orders' ? `
        <button id="fabNewOrder" style="
          position:fixed;
          bottom:72px;
          right:calc(50% - 240px + 16px);
          width:48px;
          height:48px;
          border-radius:50%;
          background:#FF3008;
          color:#fff;
          border:none;
          font-size:22px;
          font-weight:600;
          cursor:pointer;
          z-index:300;
          display:flex;
          align-items:center;
          justify-content:center;
          transition:transform 0.15s;
          line-height:1;
        ">+</button>
      ` : ''}
      ${activeTab === 'products' ? `
        <button id="fabNewProduct" style="
          position:fixed;
          bottom:72px;
          right:calc(50% - 240px + 16px);
          width:48px;
          height:48px;
          border-radius:50%;
          background:#FF3008;
          color:#fff;
          border:none;
          font-size:22px;
          font-weight:600;
          cursor:pointer;
          z-index:300;
          display:flex;
          align-items:center;
          justify-content:center;
          transition:transform 0.15s;
          line-height:1;
        ">+</button>
      ` : ''}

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

  document.querySelectorAll('.orders-subtab').forEach(btn => {
    btn.addEventListener('click', () => {
      ordersSubTab = btn.dataset.subtab
      orderFormOpen = false
      render()
    })
  })

  document.querySelectorAll('.stat-card-clickable').forEach(card => {
    card.addEventListener('click', () => {
      const kpi = card.dataset.kpi
      ordersSubTab = kpi
      orderFormOpen = false
      render()
    })
  })

  document
    .querySelector('#generateInviteBtn')
    ?.addEventListener('click', async () => {
      const btn = document.querySelector('#generateInviteBtn')
      const result = document.querySelector('#inviteResult')
      if (!btn || !result) return

      btn.disabled = true
      btn.textContent = 'Generando…'

      try {
        const data = await authFetch('/store-invites', { method: 'POST' })
        if (!data?.token) throw new Error('Sin token')

        const link = `${import.meta.env.VITE_DRIVER_URL}/register?invite=${data.token}`
        const expira = new Date(data.expiresAt).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })

        result.style.display = 'block'
        result.innerHTML = `
      <div style="background:#F0FDF4;border:1.5px solid #22C55E;border-radius:12px;padding:14px">
        <div style="font-size:12px;font-weight:700;color:#16A34A;margin-bottom:6px">✅ Link generado — expira ${expira}</div>
        <div style="display:flex;gap:8px;align-items:center">
          <input readonly value="${link}" style="flex:1;font-size:12px;padding:8px 10px;border:1px solid #D1FAE5;border-radius:8px;background:#fff;color:#1A1A1A;font-family:monospace">
          <button onclick="navigator.clipboard.writeText('${link}').then(()=>{ this.textContent='✅'; setTimeout(()=>this.textContent='Copiar',1500) })" style="background:#16A34A;color:#fff;border:none;border-radius:8px;padding:8px 12px;font-weight:700;cursor:pointer;font-size:13px">Copiar</button>
        </div>
      </div>
    `
      } catch (err) {
        result.style.display = 'block'
        result.innerHTML = `<div style="background:#FEF2F2;border:1.5px solid #EF4444;border-radius:12px;padding:12px;color:#DC2626;font-size:13px;font-weight:600">❌ Error generando invite: ${err.message}</div>`
      } finally {
        btn.disabled = false
        btn.textContent = '🔗 Generar link de invitación'
      }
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

  const fabBtn = document.querySelector('#fabNewOrder')
  if (fabBtn) {
    fabBtn.addEventListener('click', () => {
      orderFormOpen = !orderFormOpen
      render()
    })
  }

  const closeFormBtn = document.querySelector('#closeFormBtn')
  if (closeFormBtn) {
    closeFormBtn.addEventListener('click', () => {
      orderFormOpen = false
      render()
    })
  }

  const fabProductBtn = document.querySelector('#fabNewProduct')
  if (fabProductBtn) {
    fabProductBtn.addEventListener('click', () => {
      productFormOpen = !productFormOpen
      render()
    })
  }

  const closeProductFormBtn = document.querySelector('#closeProductFormBtn')
  if (closeProductFormBtn) {
    closeProductFormBtn.addEventListener('click', () => {
      productFormOpen = false
      render()
    })
  }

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
      Init delivery map when delivery tab is active
      Patrón idéntico al de #storeMapPicker y #mapPicker
  ------------------------------------------------------- */

  const deliveryMapEl = document.querySelector('#deliveryMap')

  if (deliveryMapEl && activeTab === 'delivery') {

    // Destruir instancia anterior
    if (window._deliveryMap) {
      window._deliveryMap.remove()
      window._deliveryMap = null
    }

    // Usar órdenes activas que ya cargó renderDeliveryView
    ;(() => {
      const active = window._deliveryOrders || []

      const withCoords = active.filter(o =>
        o.deliveryLatitude != null
        && o.deliveryLongitude != null
        && !isNaN(o.deliveryLatitude)
        && !isNaN(o.deliveryLongitude)
      )

      const map = L.map(deliveryMapEl, {
        zoomControl: true,
        attributionControl: true,
      }).setView([19.4326, -99.1332], 12)

      L.tileLayer(
        'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }
      ).addTo(map)

      window._deliveryMap = map

      if (withCoords.length === 0) return

      const bounds = []
      const now = Date.now()

      withCoords.forEach(order => {
        const lat = order.deliveryLatitude
        const lng = order.deliveryLongitude
        const ref = order.pickedUpAt || order.updatedAt || order.createdAt
        const elapsed = ref ? Math.floor((now - new Date(ref).getTime()) / 60000) : 0
        const delayed = elapsed > 30
        const color = delayed ? '#EF4444' : '#2563EB'
        const shadow = delayed ? '#7F1D1D' : '#1E3A5F'

        const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="40" viewBox="0 0 30 40">
          <ellipse cx="15" cy="37" rx="5" ry="2.5" fill="${shadow}" opacity="0.25"/>
          <path d="M15 2C8.4 2 3 7.4 3 14c0 9 12 24 12 24s12-15 12-24C27 7.4 21.6 2 15 2z"
                fill="${color}" stroke="rgba(0,0,0,0.15)" stroke-width="0.5"/>
          <circle cx="15" cy="14" r="6.5" fill="white" opacity="0.9"/>
          <text x="15" y="18" text-anchor="middle" font-size="9">🛵</text>
        </svg>`

        const icon = L.divIcon({
          className: '',
          html: svgIcon,
          iconSize: [30, 40],
          iconAnchor: [15, 40],
          popupAnchor: [0, -42],
        })

        const fmtElapsed = elapsed < 60
          ? `${elapsed} min`
          : `${Math.floor(elapsed/60)}h ${elapsed%60}min`

        const popupHtml = `
          <div style="font-family:'DM Sans',sans-serif;min-width:160px;${delayed ? 'border-left:3px solid #EF4444;padding-left:8px' : ''}">
            <div style="font-weight:800;font-size:14px;color:#1A1A1A;margin-bottom:4px">${order.customer}</div>
            <div style="font-size:12px;color:#444;line-height:1.7">
              📍 ${order.address || '—'}<br>
              🛵 ${order.driverName || 'Sin repartidor'}<br>
              <span style="color:${delayed ? '#DC2626' : '#6B7280'};font-weight:${delayed ? '700' : '400'}">
                ⏱ ${fmtElapsed}${delayed ? ' — <strong>RETRASADO</strong>' : ''}
              </span>
            </div>
          </div>`

        L.marker([lat, lng], { icon })
          .addTo(map)
          .bindPopup(popupHtml, { maxWidth: 220 })

        bounds.push([lat, lng])
      })

      if (bounds.length === 1) {
        map.setView(bounds[0], 15)
      } else if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [30, 30] })
      }
    })()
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
      if (action === 'view_detail') {
        try {
          const data = await authFetch(`/orders/${orderId}`)
          alert(`Pedido #${orderId}\nCliente: ${data.customer}\nDirección: ${data.address}\nTotal: $${data.total}\nEstado: ${data.status}\n${data.driverName ? 'Repartidor: ' + data.driverName : ''}`)
        } catch (err) {
          alert('Error al obtener detalle: ' + err.message)
        }
        return
      }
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

  document.querySelectorAll('.order-delete-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const orderId = btn.dataset.orderId
      const confirmed = confirm('Eliminar pedido permanentemente?')
      if (!confirmed) return
      try {
        await deleteOrder(orderId)
        render()
      } catch (err) {
        alert('Error: ' + err.message)
      }
    })
  })

  /* -------------------------------------------------------
      Cancel order button click → open modal
  ------------------------------------------------------- */

  document.querySelectorAll('.order-cancel-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      cancelModalOrderId = btn.dataset.orderId
      render()
    })
  })

  /* -------------------------------------------------------
      Cancel modal confirm
  ------------------------------------------------------- */

  document.querySelector('#cancelModalConfirm')?.addEventListener('click', async () => {
    const orderId = document.querySelector('#cancelModalConfirm').dataset.orderId
    const reason = document.querySelector('#cancelReason').value
    const notes = document.querySelector('#cancelNotes').value.trim()
    if (!reason) {
      alert('Selecciona una razón de cancelación')
      return
    }
    try {
      await cancelOrder(orderId, { reason, notes: notes || undefined })
      cancelModalOrderId = null
      render()
    } catch (err) {
      alert('Error: ' + err.message)
    }
  })

  /* -------------------------------------------------------
      Cancel modal close / overlay dismiss
  ------------------------------------------------------- */

  document.querySelector('#cancelModalClose')?.addEventListener('click', () => {
    cancelModalOrderId = null
    render()
  })

  document.querySelector('.cancel-modal-overlay')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) {
      cancelModalOrderId = null
      render()
    }
  })

  /* -------------------------------------------------------
      Code reveal handlers
  ------------------------------------------------------- */

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.code-toggle-btn')
    if (!btn) return
    const orderId = btn.dataset.orderId
    const type = btn.dataset.type
    const action = btn.dataset.action

    if (action === 'show') {
      confirmCodeReveal = { orderId, type }
      render()
    } else if (action === 'hide') {
      delete revealedDeliveryCodes[orderId]
      render()
    }
  })

  document.querySelector('#confirmCodeCancel')?.addEventListener('click', () => {
    confirmCodeReveal = null
    render()
  })

  document.querySelector('.confirm-code-overlay')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) {
      confirmCodeReveal = null
      render()
    }
  })

  document.querySelector('#confirmCodeAccept')?.addEventListener('click', () => {
    const el = document.querySelector('#confirmCodeAccept')
    const orderId = el.dataset.orderId
    const type = el.dataset.type
    revealedDeliveryCodes[orderId] = true
    confirmCodeReveal = null
    render()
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

  scrollActiveTabIntoView()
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

  /* ── FAB scroll auto-hide ── */
  let fabScrollTicking = false
  window.addEventListener('scroll', () => {
    if (!fabScrollTicking) {
      window.requestAnimationFrame(() => {
        ['#fabNewOrder', '#fabNewProduct'].forEach(id => {
          const fab = document.querySelector(id)
          if (fab) {
            const currentScrollY = window.scrollY
            if (currentScrollY > lastScrollY + 10) {
              fab.classList.add('fab-hidden')
            } else if (currentScrollY < lastScrollY - 10) {
              fab.classList.remove('fab-hidden')
            }
            lastScrollY = currentScrollY
          }
        })
        fabScrollTicking = false
      })
      fabScrollTicking = true
    }
  }, { passive: true })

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

  setInterval(() => updateTimers(), 60000)
}

init()
