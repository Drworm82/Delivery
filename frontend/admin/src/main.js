/* #########################################################
   01. IMPORTS CSS
######################################################### */

import './styles/main.css'
import './styles/orders.css'
import './styles/products.css'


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

import Monitoring
  from './monitoring/Monitoring'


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

  await createOrder({

    customer,
    address,
    items,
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
        id="monitoringTab"

        class="
          tab-button
        "
      >
        📡 Monitoring
      </button>

      <button
        id="shutdownBtn"

        class="
          tab-button
        "

        style="
          background:#7F1D1D;
          color:white;
        "
      >
        🛑 Apagar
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
   17. VIEW PEDIDOS
######################################################### */

async function renderOrdersView() {

  let products = []
  let orders = []

  try {

    products =
      await loadProducts() || []

    orders =
      await loadOrders() || []
  }

  catch (err) {

    console.error(
      'Error loading orders:',
      err
    )
  }

  if (!Array.isArray(products)) {

    products = []
  }

  if (!Array.isArray(orders)) {

    orders = []
  }

  return `

    <div class="panel orders-panel">

      <h2 style="
        color:#60A5FA;
      ">
        🚚 Gestión de Pedidos
      </h2>

      <form
        id="orderForm"

        class="
          form-card
          orders-form
        "
      >

        <input
          id="customer"
          placeholder="Cliente"

          class="input"
        >

        <input
          id="address"
          placeholder="Dirección"

          class="input"
        >

        ${products.map(product => `

          <div class="order-product">

            <strong>
              ${product.name}
            </strong>

            <div>
              💲 ${product.price}
              —
              📦 ${product.stock}
            </div>

            <input
              id="qty-${product.id}"

              type="number"

              value="0"

              min="0"

              max="${product.stock}"

              ${product.stock <= 0
                ? 'disabled'
                : ''
              }

              class="input"

              style="
                width:120px;
                margin-top:10px;
              "
            >

          </div>

        `).join('')}

        <button
          type="submit"

          class="
            button
            orders-button
          "
        >
          Crear Pedido
        </button>

      </form>

      ${orders.map(order => {

        const status =
          getStatusConfig(
            order.status
          )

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

        return `

          <div

            class="
              card
              order-card
            "

            style="
              border-left:
              6px solid
              ${status.color};
            "
          >

            <div style="
              display:flex;
              justify-content:space-between;
              align-items:center;
              gap:20px;
              flex-wrap:wrap;
            ">

              <div>

                <div style="
                  font-size:22px;
                  font-weight:bold;
                ">
                  👤 ${order.customer}
                </div>

                <div>
                  📍 ${order.address}
                </div>

                <div>
                  💰 $${order.total}
                </div>

                <div>
                  🔐 ${order.pickupCode}
                </div>

                <div>
                  ⚖️ ${totalWeight.toFixed(1)} KG
                </div>

                ${order.driverName
                  ? `
                    <div style="
                      margin-top:10px;
                      color:#C084FC;
                      font-weight:bold;
                    ">
                      🛵 ${order.driverName}
                      —
                      ${order.driverVehicle}
                    </div>
                  `
                  : ''
                }

                ${Array.isArray(order.interests) && order.interests.length
                  ? `

                    <div style="
                      margin-top:16px;
                      padding:12px;
                      border-radius:12px;
                      background:#111827;
                    ">

                      <div style="
                        font-weight:bold;
                        margin-bottom:10px;
                        color:#FBBF24;
                      ">
                        🚚 Repartidores interesados
                      </div>

                      ${order.interests.map(interest => `

                        <div style="
                          margin-top:8px;
                          padding:10px;
                          border-radius:10px;
                          background:#1F2937;
                        ">

                          🛵 ${interest.driverName}
                          —
                          ${interest.driverVehicle}

                        </div>

                      `).join('')}

                    </div>

                  `
                  : ''
                }

              </div>

              <div

                class="order-status"

                style="
                  color:${status.color};
                  background:${status.background};
                  border:2px solid ${status.color};
                  padding:10px 16px;
                  border-radius:999px;
                  font-weight:bold;
                "
              >
                ${status.icon}
                ${status.label}
              </div>

            </div>

            <ul>

              ${order.items.map(item => `

                <li>

                  ${item.product.name}

                  x

                  ${item.quantity}

                </li>

              `).join('')}

            </ul>

            <div class="status-buttons">

              <button

                class="
                  status-btn
                  pending
                "

                onclick="
                  updateOrder(
                    '${order.id}',
                    'PENDING'
                  )
                "
              >
                ⏳ Pendiente
              </button>

              <button

                class="
                  status-btn
                  preparing
                "

                onclick="
                  updateOrder(
                    '${order.id}',
                    'PREPARING'
                  )
                "
              >
                🍳 Preparando
              </button>

              <button

                class="
                  status-btn
                  on-the-way
                "

                onclick="
                  updateOrder(
                    '${order.id}',
                    'ON_THE_WAY'
                  )
                "
              >
                🚚 En Camino
              </button>

              <button

                class="
                  status-btn
                  delivered
                "

                onclick="
                  updateOrder(
                    '${order.id}',
                    'DELIVERED'
                  )
                "
              >
                ✅ Entregado
              </button>

              <button

                class="
                  status-btn
                  cancelled
                "

                onclick="
                  updateOrder(
                    '${order.id}',
                    'CANCELLED'
                  )
                "
              >
                ❌ Cancelado
              </button>

              <button

                class="
                  status-btn
                  delete-btn
                "

                onclick="
                  removeOrder(
                    '${order.id}'
                  )
                "
              >
                🗑 Eliminar
              </button>

            </div>

          </div>

        `
      }).join('')}

    </div>

  `
}

/* #########################################################
   18. VIEW PRODUCTOS
######################################################### */

async function renderProductsView() {

  let products = []

  try {

    products =
      await loadProducts() || []
  }

  catch (err) {

    console.error(
      'Error loading products:',
      err
    )
  }

  if (!Array.isArray(products)) {

    products = []
  }

  return `

    <div class="panel products-panel">

      <h2 style="
        color:#34D399;
      ">
        📦 Inventario
      </h2>

      <form

        id="productForm"

        class="
          form-card
          products-form
        "
      >

        <input
          id="newProductName"
          placeholder="Nombre"

          class="input"
        >

        <textarea
          id="newProductDescription"

          placeholder="Descripción"

          class="input"

          style="
            min-height:90px;
          "
        ></textarea>

        <input
          id="newProductCategory"

          placeholder="Categoría"

          class="input"
        >

        <input
          id="newProductImage"

          placeholder="Image URL"

          class="input"
        >

        <input
          id="newProductPrice"

          type="number"

          placeholder="Precio"

          class="input"
        >

        <input
          id="newProductStock"

          type="number"

          placeholder="Stock"

          class="input"
        >

        <input
          id="newProductWeight"

          type="number"

          step="0.1"

          placeholder="Peso KG"

          class="input"
        >

        <button

          type="submit"

          class="
            button
            products-button
          "
        >
          Agregar Producto
        </button>

      </form>

      ${products.map(product => `

        <div class="
          card
          product-card
        ">

          ${product.imageUrl
            ? `
<img
  src="${product.imageUrl}"

  style="
    width:140px;
    height:140px;
    object-fit:contain;
    border-radius:14px;
    margin-bottom:15px;
    background:#111827;
    padding:10px;
    display:block;
    margin-left:auto;
    margin-right:auto;
  "
>            `
            : ''
          }

          <div style="
            font-size:22px;
            font-weight:bold;
          ">
            ${product.name}
          </div>

          ${product.category
            ? `
              <div style="
                margin-top:10px;
                color:#60A5FA;
                font-weight:bold;
              ">
                🏷 ${product.category}
              </div>
            `
            : ''
          }

          ${product.description
            ? `
              <div style="
                margin-top:10px;
                opacity:0.85;
                line-height:1.5;
              ">
                ${product.description}
              </div>
            `
            : ''
          }

          <div style="
            margin-top:15px;
          ">
            💲 $${product.price}
          </div>

          <div style="
            margin-top:8px;
          ">
            ⚖️ ${product.weightKg} KG
          </div>

          <div

            class="
              ${product.stock <= 0
                ? 'stock-empty'
                : product.stock <= 5
                ? 'stock-low'
                : 'stock-ok'
              }
            "
          >
            📦 ${product.stock}
          </div>

          <div style="
            margin-top:10px;
            font-weight:bold;
            color:${product.active
              ? '#10B981'
              : '#EF4444'
            };
          ">
            ${product.active
              ? '🟢 ACTIVO'
              : '🔴 INACTIVO'
            }
          </div>

          <button

            class="
              button
              products-button
            "

            style="
              margin-top:15px;
            "

            onclick="
              editProduct('${product.id}')
            "
          >
            ✏️ Editar
          </button>

          <button

            class="
              button
              ${product.active
                ? 'delete-btn'
                : 'products-button'
              }
            "

            style="
              margin-top:10px;
              margin-left:10px;
            "

            onclick="
              toggleProduct('${product.id}')
            "
          >

            ${product.active
              ? '🔴 Desactivar'
              : '🟢 Activar'
            }

          </button>

          <button

            class="
              button
              delete-btn
            "

            style="
              margin-top:10px;
            "

            onclick="
              removeProduct('${product.id}')
            "
          >
            🗑 Eliminar
          </button>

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
      activeTab === 'monitoring'
    ) {

      content =
        await Monitoring()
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

  app.innerHTML = `

    <div class="app">

      <h1 class="title">
        🛒 Tiendita Admin
      </h1>

      ${renderTabs()}

      ${content}

    </div>

  `

  document
    .querySelector('#ordersTab')
    .addEventListener('click', () => {

      activeTab = 'orders'

      render()
    })

  document
    .querySelector('#productsTab')
    .addEventListener('click', () => {

      activeTab = 'products'

      render()
    })

document
  .querySelector('#monitoringTab')
  .addEventListener('click', () => {

    activeTab = 'monitoring'

    render()
  })

  document
    .querySelector('#shutdownBtn')
    .addEventListener('click', async () => {

      const confirmed = confirm(

        'Apagar sistema completo?'
      )

      if (!confirmed) {
        return
      }

      try {

        await authFetch(
          '/shutdown',
          { method: 'POST' }
        )

        alert(
          'Sistema apagándose'
        )
      }

      catch (err) {

        alert(
          'Error: ' + err.message
        )
      }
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

async function init() {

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

  }, 10000)
}

init()

window.showLogs = async (service) => {

  const data =
    await authFetch(
      `/logs/${service}`
    )

  const logs =
    data.logs || 'No logs'

  const popup =
    window.open(
      '',
      '_blank',
      'width=1200,height=800'
    )

  popup.document.write(`

    <html>

      <body style="
        background:black;
        color:#00FF00;
        padding:20px;
        font-family:monospace;
        white-space:pre-wrap;
      ">

${logs}

      </body>

    </html>

  `)
}
