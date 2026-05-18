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
} from './auth'

const API_URL = 'http://192.168.1.86:3000'

const app = document.querySelector('#app')

let activeTab = localStorage.getItem('tiendita_support_tab') || 'monitoring'

let currentUser = getCurrentUser()
let isLoggedIn = !!getToken()

/* #########################################################
   RENDER LOGIN
######################################################### */

function renderLogin() {

  app.innerHTML = `

    <div style="
      display:flex;
      justify-content:center;
      align-items:center;
      min-height:80vh;
    ">

      <div class="form-card" style="
        width:360px;
        background:#1F2937;
        text-align:center;
      ">

        <h2 style="
          color:white;
          margin-bottom:20px;
        ">
          🛠 Tiendita Support
        </h2>

        <p style="
          color:#9CA3AF;
          margin-bottom:24px;
        ">
          Acceso solo para administración
        </p>

        <div id="loginError" style="
          color:#EF4444;
          margin-bottom:12px;
          display:none;
        "></div>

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

  document.querySelector('#loginForm').onsubmit = async (e) => {

    e.preventDefault()

    const email = document.querySelector('#loginEmail').value
    const password = document.querySelector('#loginPassword').value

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

      if (data.user.role !== 'SUPER_ADMIN') {

        const errEl = document.getElementById('loginError')
        errEl.textContent = 'Acceso denegado. Solo administradores.'
        errEl.style.display = 'block'
        return
      }

      setToken(data.token)
      setCurrentUser(data.user)
      currentUser = data.user
      isLoggedIn = true

      render()
    }

    catch (err) {
      const errEl = document.getElementById('loginError')
      errEl.textContent = err.message
      errEl.style.display = 'block'
    }
  }
}

/* #########################################################
   RENDER TABS
######################################################### */

function renderTabs() {

  return `

    <div class="tabs">

      <button
        id="tab-monitoring"
        class="tab-button"
        style="background:${activeTab === 'monitoring' ? '#2563EB' : '#374151'}"
      >
        📡 Monitoring
      </button>

      <button
        id="tab-stores"
        class="tab-button"
        style="background:${activeTab === 'stores' ? '#2563EB' : '#374151'}"
      >
        🏪 Stores
      </button>

      <button
        id="tab-drivers"
        class="tab-button"
        style="background:${activeTab === 'drivers' ? '#2563EB' : '#374151'}"
      >
        🛵 Drivers
      </button>

      <button
        id="tab-logs"
        class="tab-button"
        style="background:${activeTab === 'logs' ? '#2563EB' : '#374151'}"
      >
        📜 Logs
      </button>

      <button
        id="tab-deploy"
        class="tab-button"
        style="background:${activeTab === 'deploy' ? '#2563EB' : '#374151'}"
      >
        🚀 Deploy
      </button>

      <button
        id="tab-pm2"
        class="tab-button"
        style="background:${activeTab === 'pm2' ? '#2563EB' : '#374151'}"
      >
        ⚙️ PM2
      </button>

      <button
        id="tab-stale"
        class="tab-button"
        style="background:${activeTab === 'stale' ? '#D97706' : '#374151'}"
      >
        ⏳ Stale
      </button>

      <button
        id="tab-audit"
        class="tab-button"
        style="background:${activeTab === 'audit' ? '#7C3AED' : '#374151'}"
      >
        📋 Audit
      </button>

      <button
        id="tab-notes"
        class="tab-button"
        style="background:${activeTab === 'notes' ? '#2563EB' : '#374151'}"
      >
        📝 Notes
      </button>

      <button
        id="tab-map"
        class="tab-button"
        style="background:${activeTab === 'map' ? '#059669' : '#374151'}"
      >
        🗺️ Map
      </button>

      <button
        id="tab-timeline"
        class="tab-button"
        style="background:${activeTab === 'timeline' ? '#8B5CF6' : '#374151'}"
      >
        📋 Timeline
      </button>

      <button
        id="tab-tracking"
        class="tab-button"
        style="background:${activeTab === 'tracking' ? '#8B5CF6' : '#374151'}"
      >
        🔗 Seguimiento
      </button>

      <span style="
        margin-left:auto;
        display:flex;
        align-items:center;
        gap:8px;
        color:#9CA3AF;
        font-size:14px;
      ">
        <span>👤 ${currentUser?.name}</span>
        <span style="color:#6B7280;font-size:12px;">(${currentUser?.role})</span>

        <button
          onclick="window.handleLogout()"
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

    </div>

  `
}

/* -------------------------------------------------------
   Heartbeat state helper
   ONLINE:    < 90s
   WARNING:  90–300s
   OFFLINE:  > 300s
------------------------------------------------------- */

function getHeartbeatState(lastSeen) {

  const last =
    new Date(lastSeen).getTime()

  const now = Date.now()

  const seconds =
    (now - last) / 1000

  if (seconds < 90) {

    return 'online'
  }

  if (seconds < 300) {

    return 'warning'
  }

  return 'offline'
}

function getHeartbeatColor(state) {

  return state === 'online'
    ? '#10B981'
    : state === 'warning'
      ? '#F59E0B'
      : '#EF4444'
}

function getHeartbeatBg(state) {

  return state === 'online'
    ? '#065F46'
    : state === 'warning'
      ? '#78350F'
      : '#7F1D1D'
}

function getHeartbeatLabel(state) {

  return state === 'online'
    ? '🟢 ONLINE'
    : state === 'warning'
      ? '🟡 WARNING'
      : '🔴 OFFLINE'
}

/* #########################################################
   BUILD INFO (from /version)
######################################################### */

let _buildInfo = null

async function getBuildInfo() {

  if (_buildInfo) {
    return _buildInfo
  }

  try {

    const res = await fetch(
      'http://192.168.1.86:3000/version',
    )

    if (res.ok) {

      _buildInfo = await res.json()
    }
  }

  catch {
    // non-critical
  }

  return _buildInfo
}

/* #########################################################
   VIEW: MONITORING
######################################################### */

async function renderMonitoring() {

  let stores = []

  try {
    stores = await authFetch('/stores')
  }

  catch (err) {
    console.error(err)
  }

  if (!Array.isArray(stores)) {
    stores = []
  }

  return `

    <div style="padding:20px">

      <h2 style="color:#60A5FA;margin-bottom:20px">
        📡 Monitoring
      </h2>

      ${await getBuildInfo() ? `
        <div style="
          background:#111827;
          border:1px solid #374151;
          border-radius:12px;
          padding:12px 16px;
          margin-bottom:20px;
          display:flex;
          gap:20px;
          align-items:center;
          font-size:13px;
          color:#9CA3AF;
        ">
          <span>🏷️ <strong style="color:white">${_buildInfo.hash}</strong></span>
          <span>🕐 ${_buildInfo.buildTime}</span>
          <span>🌍 ${_buildInfo.environment}</span>
        </div>
      ` : ''}

      <div style="display:grid;gap:20px">

        ${stores.length === 0 ? `
          <div class="card" style="background:#1F2937">
            <div class="section">No hay stores registradas</div>
          </div>
        ` : stores.map(store => {

          const state = getHeartbeatState(store.lastSeen)

          return `

            <div style="
              background:${getHeartbeatBg(state)};
              border:2px solid ${getHeartbeatColor(state)};
              border-radius:16px;
              padding:20px;
              color:white;
            ">

              <div style="
                display:flex;
                justify-content:space-between;
                align-items:center;
                margin-bottom:20px;
              ">

                <div style="font-size:24px;font-weight:bold">
                  🏪 ${store.storeId}
                </div>

                <div style="
                  font-weight:bold;
                  color:${getHeartbeatColor(state)};
                ">
                  ${getHeartbeatLabel(state)}
                </div>

              </div>

              <div>🌐 IP: ${store.ip || 'N/A'}</div>
              <div>⚙️ Backend: ${store.backendStatus}</div>
              <div>🖥️ Admin: ${store.adminStatus}</div>
              <div>🛵 Driver: ${store.driverStatus}</div>
              <div>🧠 CPU: ${Number(store.cpuUsage || 0).toFixed(2)}%</div>
              <div>💾 RAM: ${(Number(store.memoryUsed || 0) / 1024 / 1024).toFixed(0)} MB</div>
              <div>⏱️ Uptime: ${Math.floor((store.uptime || 0) / 60)} min</div>

              <div style="margin-top:10px;opacity:0.7;font-size:12px">
                Last Seen: ${store.lastSeen}
              </div>

            </div>

          `
        }).join('')}

      </div>

    </div>

  `
}

/* #########################################################
   VIEW: STORES
######################################################### */

async function renderStores() {

  let stores = []

  try {
    stores = await authFetch('/stores')
  }

  catch (err) {
    console.error(err)
  }

  if (!Array.isArray(stores)) {
    stores = []
  }

  const online =
    stores.filter(
      s => getHeartbeatState(s.lastSeen) === 'online',
    ).length

  const warning =
    stores.filter(
      s => getHeartbeatState(s.lastSeen) === 'warning',
    ).length

  const offline =
    stores.filter(
      s => getHeartbeatState(s.lastSeen) === 'offline',
    ).length

  return `

    <div style="padding:20px">

      <h2 style="color:#60A5FA;margin-bottom:20px">
        🏪 Stores
      </h2>

      <div style="
        display:flex;
        gap:16px;
        margin-bottom:20px;
      ">
        <div style="
          flex:1;
          padding:16px;
          border-radius:12px;
          background:#065F46;
          text-align:center;
        ">
          <div style="font-size:28px;font-weight:bold">🟢 ${online}</div>
          <div style="color:#9CA3AF;font-size:13px">Online</div>
        </div>

        <div style="
          flex:1;
          padding:16px;
          border-radius:12px;
          background:#78350F;
          text-align:center;
        ">
          <div style="font-size:28px;font-weight:bold">🟡 ${warning}</div>
          <div style="color:#9CA3AF;font-size:13px">Warning</div>
        </div>

        <div style="
          flex:1;
          padding:16px;
          border-radius:12px;
          background:#7F1D1D;
          text-align:center;
        ">
          <div style="font-size:28px;font-weight:bold">🔴 ${offline}</div>
          <div style="color:#9CA3AF;font-size:13px">Offline</div>
        </div>

        <div style="
          flex:1;
          padding:16px;
          border-radius:12px;
          background:#1F2937;
          text-align:center;
        ">
          <div style="font-size:28px;font-weight:bold">📊 ${stores.length}</div>
          <div style="color:#9CA3AF;font-size:13px">Total</div>
        </div>
      </div>

      ${stores.map(store => {

        const state = getHeartbeatState(store.lastSeen)
        const lastSeenSec = Math.floor((Date.now() - new Date(store.lastSeen).getTime()) / 1000)

        return `

          <div style="
            background:#111827;
            border:2px solid ${getHeartbeatColor(state)};
            border-radius:16px;
            padding:20px;
            color:white;
            margin-bottom:12px;
          ">

            <div style="
              display:flex;
              justify-content:space-between;
              align-items:center;
            ">

              <div style="font-size:18px;font-weight:bold">
                🏪 ${store.storeId}
              </div>

              <div style="
                font-size:13px;
                font-weight:bold;
                color:${getHeartbeatColor(state)};
              ">
                ${getHeartbeatLabel(state)}
                · ${lastSeenSec}s
              </div>

            </div>

            <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap;font-size:13px;color:#9CA3AF">
              <span>⚙️ ${store.backendStatus || '?'}</span>
              <span>🖥️ ${store.adminStatus || '?'}</span>
              <span>🛵 ${store.driverStatus || '?'}</span>
              <span>🌐 ${store.ip || 'N/A'}</span>
            </div>

          </div>

        `
      }).join('')}

    </div>

  `
}

/* #########################################################
   VIEW: DRIVERS
######################################################### */

async function renderDrivers() {

  let drivers = []

  try {
    drivers = await authFetch('/users/drivers')
  }

  catch (err) {
    console.error(err)
  }

  if (!Array.isArray(drivers)) {
    drivers = []
  }

  return `

    <div style="padding:20px">

      <h2 style="color:#60A5FA;margin-bottom:20px">
        🛵 Drivers
      </h2>

      <div style="display:grid;gap:12px">

        ${drivers.length === 0 ? `
          <div class="card" style="background:#1F2937">
            <div class="section">No hay repartidores registrados</div>
          </div>
        ` : drivers.map(d => `

          <div style="
            background:#111827;
            border:2px solid #374151;
            border-radius:16px;
            padding:20px;
            color:white;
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
                · 📦 ${d.totalOrders ?? 0} pedidos
              </div>
            </div>

            <div style="text-align:right">
              <div style="font-weight:bold;color:${d.isAvailable ? '#10B981' : '#EF4444'}">
                ${d.isAvailable ? '🟢' : '🔴'} ${d.isAvailable ? 'Disponible' : 'No disponible'}
              </div>
              <button
                class="signals-btn"
                data-driver="${d.id}"
                style="
                  margin-top:8px;
                  padding:6px 14px;
                  background:#374151;
                  color:white;
                  border:none;
                  border-radius:8px;
                  cursor:pointer;
                  font-size:12px;
                "
              >
                📊 Señales
              </button>
            </div>

          </div>

        `).join('')}

      </div>

    </div>

  `
}

/* #########################################################
   VIEW: LOGS
######################################################### */

function renderLogs() {

  return `

    <div style="padding:20px">

      <h2 style="color:#60A5FA;margin-bottom:20px">
        📜 Logs
      </h2>

      <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:20px">

        <button
          class="button"
          style="background:#374151"
          onclick="window.fetchLogs('backend')"
        >
          📜 Backend Logs
        </button>

        <button
          class="button"
          style="background:#4B5563"
          onclick="window.fetchLogs('admin')"
        >
          📜 Admin Logs
        </button>

        <button
          class="button"
          style="background:#6B7280"
          onclick="window.fetchLogs('driver')"
        >
          📜 Driver Logs
        </button>

        <button
          class="button"
          style="background:#7F1D1D"
          onclick="window.fetchLogs('support')"
        >
          📜 Support Logs
        </button>

      </div>

      <div id="logOutput" style="
        background:#000;
        color:#00FF00;
        padding:16px;
        border-radius:12px;
        font-family:monospace;
        font-size:13px;
        white-space:pre-wrap;
        min-height:200px;
        max-height:600px;
        overflow-y:auto;
        display:none;
      "></div>

    </div>

  `
}

/* #########################################################
   VIEW: DEPLOY
######################################################### */

function renderDeploy() {

  return `

    <div style="padding:20px">

      <h2 style="color:#60A5FA;margin-bottom:20px">
        🚀 Deploy
      </h2>

      <div style="
        background:#111827;
        border:2px solid #374151;
        border-radius:16px;
        padding:24px;
        text-align:center;
      ">

        <div style="font-size:48px;margin-bottom:16px">🚀</div>

        <h3 style="color:white;margin-bottom:12px">
          Deploy Backend
        </h3>

        <p style="color:#9CA3AF;margin-bottom:20px">
          Git pull + npm install + prisma generate + pm2 restart
        </p>

        <button
          id="deployBtn"
          class="button"
          style="
            background:#2563EB;
            padding:14px 32px;
            font-size:16px;
          "
        >
          🚀 Deploy Now
        </button>

        <div id="deployStatus" style="
          margin-top:16px;
          color:#9CA3AF;
          font-size:14px;
          display:none;
        "></div>

      </div>

    </div>

  `
}

/* #########################################################
   VIEW: PM2
######################################################### */

function renderPm2() {

  const services = ['backend', 'admin', 'driver', 'support']

  return `

    <div style="padding:20px">

      <h2 style="color:#60A5FA;margin-bottom:20px">
        ⚙️ PM2 Controls
      </h2>

      <div style="display:grid;gap:12px">

        ${services.map(s => `

          <div style="
            background:#111827;
            border:2px solid #374151;
            border-radius:16px;
            padding:20px;
            color:white;
            display:flex;
            justify-content:space-between;
            align-items:center;
            flex-wrap:wrap;
            gap:12px;
          ">

            <div style="font-size:18px;font-weight:bold">
              ⚙️ ${s}
            </div>

            <button
              class="button"
              style="background:#065F46"
              onclick="window.restartService('${s}')"
            >
              🔄 Restart
            </button>

          </div>

        `).join('')}

      </div>

    </div>

  `
}

/* #########################################################
   VIEW: STALE ORDERS
######################################################### */

async function renderStaleOrders() {

  let stale = []

  try {
    stale = await authFetch('/orders/stale')
  }

  catch (err) {
    console.error(err)
  }

  if (!Array.isArray(stale)) {
    stale = []
  }

  return `

    <div style="padding:20px">

      <h2 style="color:#D97706;margin-bottom:20px">
        ⏳ Stale Orders
      </h2>

      ${stale.length === 0 ? `
        <div style="
          background:#065F46;
          border-radius:16px;
          padding:40px;
          text-align:center;
          color:#10B981;
          font-size:18px;
          font-weight:bold;
        ">
          ✅ Sin pedidos estancados
        </div>
      ` : stale.map(o => `

        <div style="
          background:${o.severity === 'severe' ? '#3A0B0B' : '#78350F'};
          border:2px solid ${o.severity === 'severe' ? '#EF4444' : '#F59E0B'};
          border-radius:16px;
          padding:20px;
          color:white;
          margin-bottom:12px;
        ">

          <div style="
            display:flex;
            justify-content:space-between;
            align-items:center;
          ">

            <div style="font-size:18px;font-weight:bold">
              🆔 ${o.orderId.slice(0, 8)}…
            </div>

            <div style="
              font-size:13px;
              font-weight:bold;
              color:${o.severity === 'severe' ? '#EF4444' : '#F59E0B'};
            ">
              ${o.severity === 'severe' ? '🔴 SEVERE' : '🟡 WARNING'}
              · ${o.ageMinutes}m
            </div>

          </div>

          <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap;font-size:13px;color:#9CA3AF">
            <span>📋 ${o.status}</span>
            <span>🏪 ${o.storeId || '—'}</span>
            <span>🛵 ${o.driverName || 'Sin asignar'}</span>
          </div>

        </div>

      `).join('')}

    </div>

  `
}

/* #########################################################
   VIEW: AUDIT LOGS
######################################################### */

async function renderAuditLogs() {

  let logs = []

  try {
    logs = await authFetch('/audit-logs')
  }

  catch (err) {
    console.error(err)
  }

  if (!Array.isArray(logs)) {
    logs = []
  }

  return `

    <div style="padding:20px">

      <h2 style="color:#7C3AED;margin-bottom:20px">
        📋 Audit Logs
      </h2>

      ${logs.length === 0 ? `
        <div class="card" style="background:#1F2937">
          <div class="section">Sin registros de auditoría</div>
        </div>
      ` : `

        <div style="
          background:#111827;
          border-radius:16px;
          padding:16px;
          overflow-x:auto;
        ">

          <table style="
            width:100%;
            border-collapse:collapse;
            font-size:13px;
          ">

            <thead>
              <tr style="color:#9CA3AF;text-align:left;border-bottom:1px solid #374151">
                <th style="padding:8px">🕐</th>
                <th style="padding:8px">👤 Actor</th>
                <th style="padding:8px">🔧 Acción</th>
                <th style="padding:8px">📦 Entidad</th>
                <th style="padding:8px">📋 Metadata</th>
              </tr>
            </thead>

            <tbody>
              ${logs.map(log => `

                <tr style="border-bottom:1px solid #1F2937">
                  <td style="padding:8px;color:#6B7280;font-size:12px;white-space:nowrap">
                    ${new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td style="padding:8px;color:white">
                    ${log.actorRole || '—'}
                  </td>
                  <td style="padding:8px;color:#60A5FA;font-weight:bold">
                    ${log.action}
                  </td>
                  <td style="padding:8px;color:#9CA3AF;font-size:12px">
                    ${log.entityType || ''}
                    ${log.entityId ? '· ' + log.entityId.slice(0, 12) + '…' : ''}
                  </td>
                  <td style="padding:8px;color:#6B7280;font-size:12px;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
                    ${log.metadata
                      ? Object.entries(log.metadata)
                          .filter(([k]) => k !== 'timestamp')
                          .map(([k, v]) => `${k}: ${v}`)
                          .join(', ')
                      : '—'}
                  </td>
                </tr>

              `).join('')}
            </tbody>

          </table>

        </div>

      `}

    </div>

  `
}

/* #########################################################
   VIEW: SUPPORT NOTES
######################################################### */

async function renderSupportNotes() {

  let notes = []

  try {
    notes = await authFetch('/support-notes')
  }

  catch (err) {
    console.error(err)
  }

  if (!Array.isArray(notes)) {
    notes = []
  }

  return `

    <div style="padding:20px">

      <h2 style="color:#0891B2;margin-bottom:20px">
        📝 Support Notes
      </h2>

      <div style="
        background:#111827;
        border:2px solid #374151;
        border-radius:16px;
        padding:24px;
        margin-bottom:20px;
      ">

        <div style="font-size:16px;font-weight:bold;color:white;margin-bottom:12px">
          ✍️ Nueva nota
        </div>

        <textarea
          id="noteInput"
          style="
            width:100%;
            padding:12px;
            border-radius:8px;
            border:none;
            background:#1F2937;
            color:white;
            font-size:14px;
            resize:vertical;
            min-height:80px;
          "
          placeholder="Escribe una nota operativa..."
        ></textarea>

        <button
          id="saveNoteBtn"
          class="button"
          style="
            background:#0891B2;
            margin-top:12px;
          "
        >
          💾 Guardar nota
        </button>

      </div>

      ${notes.length === 0 ? `
        <div class="card" style="background:#1F2937">
          <div class="section">Sin notas</div>
        </div>
      ` : notes.map(note => `

        <div style="
          background:#1F2937;
          border-radius:12px;
          padding:16px;
          margin-bottom:10px;
        ">

          <div style="
            display:flex;
            justify-content:space-between;
            margin-bottom:8px;
            font-size:12px;
            color:#6B7280;
          ">
            <span>🕐 ${new Date(note.createdAt).toLocaleString()}</span>
            <span>${note.orderId ? '🆔 ' + note.orderId.slice(0, 8) + '…' : ''}</span>
          </div>

          <div style="color:white;font-size:14px">
            ${note.note}
          </div>

        </div>

      `).join('')}

    </div>

  `
}

/* #########################################################
   VIEW: MAP
######################################################### */

async function renderMap() {

  let orders = []
  let stores = []

  try {
    const [o, s] = await Promise.all([
      authFetch('/orders').catch(() => []),
      authFetch('/stores').catch(() => []),
    ])
    orders = Array.isArray(o) ? o : []
    stores = Array.isArray(s) ? s : []
  }

  catch (err) {
    console.error(err)
  }

  const staleOrders = orders.filter(o =>
    o.status === 'pending_driver'
    || o.status === 'driver_assigned'
    || o.status === 'picked_up'
  )

  return `

    <div style="padding:20px">

      <h2 style="color:#059669;margin-bottom:16px">
        🗺️ Mapa Operativo
      </h2>

      <div style="
        display:flex;
        gap:16px;
        margin-bottom:16px;
        font-size:13px;
        color:#9CA3AF;
      ">
        <span>🏪 Tiendas: <strong style="color:white">${stores.length}</strong></span>
        <span>📦 Pedidos activos: <strong style="color:white">${staleOrders.length}</strong></span>
        <span>📍 Con coordenadas: <strong style="color:white">${orders.filter(o => o.hasCoordinates).length}</strong></span>
      </div>

      <div
        id="supportMap"
        style="
          height:600px;
          border-radius:16px;
          border:2px solid #374151;
        "
      ></div>

    </div>

  `
}

/* #########################################################
   VIEW: TIMELINE
######################################################### */

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'hace unos segundos'
  if (mins < 60) return `hace ${mins} min`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `hace ${hours}h`
  const days = Math.floor(hours / 24)
  return `hace ${days}d`
}

function statusBadge(status) {
  const colors = {
    pending_driver: { bg: '#78350F', color: '#F59E0B' },
    driver_assigned: { bg: '#1E3A5F', color: '#60A5FA' },
    picked_up: { bg: '#064E3B', color: '#34D399' },
    on_the_way: { bg: '#064E3B', color: '#10B981' },
    delivery_attempted: { bg: '#5B2E0E', color: '#F97316' },
    delivered: { bg: '#065F46', color: '#10B981' },
    CANCELLED: { bg: '#7F1D1D', color: '#EF4444' },
    cancelled_driver: { bg: '#7F1D1D', color: '#EF4444' },
  }
  const c = colors[status] || { bg: '#374151', color: '#9CA3AF' }
  return `<span style="background:${c.bg};color:${c.color};padding:4px 10px;border-radius:20px;font-size:12px;font-weight:bold">${status}</span>`
}

async function renderTimeline() {
  let orders = []
  try {
    orders = await authFetch('/orders')
  } catch (err) {
    console.error(err)
  }
  if (!Array.isArray(orders)) orders = []

  const sorted = [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

  return `
    <div style="padding:20px">
      <h2 style="color:#8B5CF6;margin-bottom:20px">
        📋 Timeline de Pedidos
      </h2>

      <div style="display:grid;gap:12px">
        ${sorted.length === 0 ? `
          <div class="card" style="background:#1F2937">
            <div class="section">No hay pedidos</div>
          </div>
        ` : sorted.map(o => `
          <div style="
            background:#111827;
            border:2px solid #374151;
            border-radius:16px;
            padding:20px;
            color:white;
          ">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
              <div style="font-size:18px;font-weight:bold">
                🆔 ${o.orderId ? o.orderId.slice(0, 8) + '…' : '—'}
              </div>
              ${statusBadge(o.status)}
            </div>

            <div style="display:flex;gap:16px;flex-wrap:wrap;font-size:13px;color:#9CA3AF;margin-bottom:12px">
              <span>👤 ${o.customer || '—'}</span>
              <span>💰 $${o.total ?? '—'}</span>
              ${o.paymentMethod ? `
                <span style="color:${o.paymentMethod === 'cash' ? '#F59E0B' : '#3B82F6'}">
                  ${o.paymentMethod === 'cash' ? '💵 Efectivo' : '💳 Tarjeta'}
                </span>
              ` : ''}
              <span>🏪 ${o.storeId || '—'}</span>
              ${o.driverName ? `<span>🛵 ${o.driverName}</span>` : ''}
            </div>

            <div style="border-left:3px solid #374151;padding-left:16px;margin-bottom:12px">
              <div style="display:flex;gap:12px;align-items:center;margin-bottom:6px">
                <span style="color:#34D399;font-size:14px">🕐</span>
                <span style="color:white;font-size:13px">Creado</span>
                <span style="color:#6B7280;font-size:12px">${new Date(o.createdAt).toLocaleString()}</span>
                <span style="color:#6B7280;font-size:11px">(${timeAgo(o.createdAt)})</span>
              </div>

              <div style="display:flex;gap:12px;align-items:center;margin-bottom:6px">
                <span style="color:#60A5FA;font-size:14px">📋</span>
                <span style="color:white;font-size:13px">Estado actual: ${o.status}</span>
                <span style="color:#6B7280;font-size:12px">${new Date(o.updatedAt).toLocaleString()}</span>
                <span style="color:#6B7280;font-size:11px">(${timeAgo(o.updatedAt)})</span>
              </div>
            </div>

            <div style="
              background:#1F2937;
              border-radius:8px;
              padding:10px 14px;
              font-size:12px;
              color:#9CA3AF;
            ">
              ⏳ Seguimiento detallado próximamente
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `
}

/* #########################################################
   TRACKING VIEW
######################################################### */

async function renderTrackingView() {
  return `
    <div style="padding:20px">
      <h2 style="color:#9CA3AF;margin-bottom:16px">🔗 Seguimiento de pedido</h2>
      <div style="
        background:#111827;
        border:2px solid #374151;
        border-radius:16px;
        padding:20px;
        color:white;
      ">
        <div style="margin-bottom:12px;color:#9CA3AF;font-size:13px">
          Ingresa el token de seguimiento para inspeccionar la vista pública
        </div>
        <div style="display:flex;gap:8px;margin-bottom:16px">
          <input
            id="trackingTokenInput"
            type="text"
            placeholder="track_..."
            style="
              flex:1;
              padding:12px;
              background:#1F2937;
              border:1px solid #374151;
              border-radius:8px;
              color:white;
              font-size:14px;
            "
          >
          <button
            id="trackingInspectBtn"
            style="
              padding:12px 20px;
              background:#8B5CF6;
              color:white;
              border:none;
              border-radius:8px;
              font-size:14px;
              font-weight:bold;
              cursor:pointer;
            "
          >
            Inspeccionar
          </button>
        </div>
        <div id="trackingResult"></div>
      </div>
    </div>
  `
}

/* #########################################################
   TRACKING CARD RENDERER (shared between tracking view and inline)
######################################################### */

function renderTrackingCard(d) {
  const STEP_KEYS = ['pending_driver', 'preparing', 'ready_for_pickup', 'driver_assigned', 'picked_up', 'delivered']
  const STEP_LABELS = ['Recibido', 'Preparando', 'Listo', 'Asignado', 'En camino', 'Entregado']
  const si = STEP_KEYS.indexOf(d.status)
  const stepIdx = si >= 0 ? si : (d.status === 'delivery_attempted' || d.status === 'customer_unreachable' ? 4 : -1)

  const statusIcons = {
    pending_driver: '⏳', preparing: '👨‍🍳', ready_for_pickup: '📦', driver_assigned: '🛵',
    picked_up: '🚗', delivery_attempted: '📍', customer_unreachable: '📞',
    delivered: '✅', cancelled_driver: '🚫', CANCELLED: '🚫',
  }

  return `
    <div style="background:#1F2937;border-radius:12px;padding:20px;margin-bottom:12px">
      <div style="display:flex;align-items:center;gap:12px">
        <div style="font-size:32px">${statusIcons[d.status] || '📋'}</div>
        <div style="flex:1">
          <div style="font-size:18px;font-weight:bold;color:white">${d.customerStatus}</div>
          ${d.eta ? '<div style="color:#FBBF24;font-size:13px;margin-top:2px">' + d.eta + '</div>' : ''}
        </div>
      </div>
    </div>
    <div style="background:#1F2937;border-radius:12px;padding:16px;margin-bottom:12px">
      <div style="display:flex;justify-content:space-between">
        ${STEP_KEYS.map((k, i) => `
          <div style="text-align:center;flex:1">
            <div style="
              width:24px;height:24px;border-radius:50%;margin:0 auto 4px;
              display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:bold;
              ${i < stepIdx ? 'background:#10B981;color:white' : i === stepIdx ? 'background:#FBBF24;color:#0a0a0f' : 'background:#374151;color:#6B7280'}
            ">${i < stepIdx ? '✓' : i + 1}</div>
            <div style="font-size:9px;color:#6B7280">${STEP_LABELS[i]}</div>
          </div>
        `).join('')}
      </div>
    </div>
    ${d.items && d.items.length ? `
      <div style="background:#1F2937;border-radius:12px;padding:16px;margin-bottom:12px">
        <div style="color:#9CA3AF;font-size:12px;margin-bottom:8px">🛒 Pedido</div>
        ${d.items.map(i => '<div style="display:flex;justify-content:space-between;padding:4px 0;font-size:13px;border-bottom:1px solid #374151"><span style="color:white">' + i.name + '</span><span style="color:#9CA3AF">×' + i.quantity + '</span></div>').join('')}
      </div>
    ` : ''}
    <div style="background:#1F2937;border-radius:12px;padding:16px;margin-bottom:12px">
      <div style="color:#9CA3AF;font-size:12px;margin-bottom:8px">ℹ️ Detalles</div>
      <div style="display:flex;justify-content:space-between;padding:4px 0;font-size:13px">
        <span style="color:#6B7280">Pago</span>
        <span style="color:white">${d.paymentMethod === 'card' ? '💳 Tarjeta' : '💵 Efectivo'}</span>
      </div>
      ${d.createdAt ? `
        <div style="display:flex;justify-content:space-between;padding:4px 0;font-size:13px">
          <span style="color:#6B7280">Pedido</span>
          <span style="color:white">${new Date(d.createdAt).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
        </div>
      ` : ''}
    </div>
    ${d.status === 'delivered' ? `
      <div style="background:#064E3B;border-radius:12px;padding:16px;text-align:center;margin-bottom:12px">
        <div style="font-size:28px">✅</div>
        <div style="color:#6EE7B7;font-size:15px;font-weight:bold;margin-top:4px">Entregado</div>
        ${d.deliveredTo ? '<div style="color:#6EE7B7;font-size:13px;margin-top:2px">Recibió: ' + d.deliveredTo + '</div>' : ''}
        <div style="color:#6B7280;font-size:12px;margin-top:4px">${d.deliveredAt ? new Date(d.deliveredAt).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}</div>
      </div>
    ` : ''}
    ${d.status === 'cancelled_driver' || d.status === 'CANCELLED' ? `
      <div style="background:#1F2937;border:2px solid #7F1D1D;border-radius:12px;padding:16px;text-align:center">
        <div style="color:#FCA5A5;font-size:15px">🚫 Este pedido fue cancelado</div>
      </div>
    ` : ''}
  `
}

/* #########################################################
   RENDER
######################################################### */

async function render() {

  if (!isLoggedIn) {
    renderLogin()
    return
  }

  let content = ''

  try {

    if (activeTab === 'monitoring') {
      content = await renderMonitoring()
    }

    else if (activeTab === 'stores') {
      content = await renderStores()
    }

    else if (activeTab === 'drivers') {
      content = await renderDrivers()
    }

    else if (activeTab === 'logs') {
      content = renderLogs()
    }

    else if (activeTab === 'deploy') {
      content = renderDeploy()
    }

    else if (activeTab === 'pm2') {
      content = renderPm2()
    }

    else if (activeTab === 'stale') {
      content = await renderStaleOrders()
    }

    else if (activeTab === 'audit') {
      content = await renderAuditLogs()
    }

    else if (activeTab === 'notes') {
      content = await renderSupportNotes()
    }

    else if (activeTab === 'map') {
      content = await renderMap()
    }

    else if (activeTab === 'timeline') {
      content = await renderTimeline()
    }

    else if (activeTab === 'tracking') {
      content = await renderTrackingView()
    }
  }

  catch (err) {

    console.error(err)

    content = `
      <div style="padding:40px;text-align:center;color:#EF4444">
        Error al cargar vista: ${err.message}
      </div>
    `
  }

  const supportLastSync = localStorage.getItem('tiendita_support_lastSync')
  const supportSyncText = supportLastSync ? (() => {
    const s = Math.floor((Date.now() - Number(supportLastSync)) / 1000)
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
        padding:8px;
        font-size:12px;
        font-weight:bold;
      ">
        📡 Sin conexión — los datos pueden estar desactualizados
      </div>
    ` : ''}

    ${supportSyncText ? `
      <div style="text-align:center;color:#6B7280;font-size:11px;padding:4px 0 0">
        Última sincronización: ${supportSyncText}
      </div>
    ` : ''}

    <div class="app">

      <h1 class="title" style="color:white">
        🛠 Tiendita Support
      </h1>

      ${renderTabs()}

      ${content}

    </div>

  `

  const saveTab = (tab) => {
    activeTab = tab
    localStorage.setItem('tiendita_support_tab', tab)
    render()
  }

  document.querySelector('#tab-monitoring')?.addEventListener('click', () => saveTab('monitoring'))
  document.querySelector('#tab-stores')?.addEventListener('click', () => saveTab('stores'))
  document.querySelector('#tab-drivers')?.addEventListener('click', () => saveTab('drivers'))
  document.querySelector('#tab-logs')?.addEventListener('click', () => saveTab('logs'))
  document.querySelector('#tab-deploy')?.addEventListener('click', () => saveTab('deploy'))
  document.querySelector('#tab-pm2')?.addEventListener('click', () => saveTab('pm2'))
  document.querySelector('#tab-stale')?.addEventListener('click', () => saveTab('stale'))
  document.querySelector('#tab-audit')?.addEventListener('click', () => saveTab('audit'))
  document.querySelector('#tab-notes')?.addEventListener('click', () => saveTab('notes'))
  document.querySelector('#tab-map')?.addEventListener('click', () => saveTab('map'))
  document.querySelector('#tab-timeline')?.addEventListener('click', () => saveTab('timeline'))
  document.querySelector('#tab-tracking')?.addEventListener('click', () => saveTab('tracking'))

  const trackingInspectBtn = document.querySelector('#trackingInspectBtn')
  if (trackingInspectBtn) {
    trackingInspectBtn.addEventListener('click', async () => {
      if (window._trackingPending) return
      window._trackingPending = true
      trackingInspectBtn.disabled = true

      const input = document.querySelector('#trackingTokenInput')
      const result = document.querySelector('#trackingResult')
      if (!input?.value?.trim()) {
        window._trackingPending = false
        trackingInspectBtn.disabled = false
        return
      }
      result.innerHTML = '<div style="color:#6B7280;text-align:center;padding:20px">Cargando...</div>'
      try {
        const data = await authFetch(`/track/${input.value.trim()}/data`)
        result.innerHTML = renderTrackingCard(data)
      } catch {
        result.innerHTML = '<div style="color:#EF4444;text-align:center;padding:20px">Token no válido</div>'
      }
      window._trackingPending = false
      trackingInspectBtn.disabled = false
    })
  }

  const saveNoteBtn = document.querySelector('#saveNoteBtn')
  if (saveNoteBtn) {
    saveNoteBtn.addEventListener('click', async () => {
      if (window._notePending) return
      window._notePending = true
      saveNoteBtn.disabled = true

      const input = document.querySelector('#noteInput')
      if (!input?.value?.trim()) {
        window._notePending = false
        saveNoteBtn.disabled = false
        return
      }
      try {
        await authFetch('/support-notes', {
          method: 'POST',
          body: JSON.stringify({ note: input.value.trim() }),
        })
        input.value = ''
        window._notePending = false
        render()
      } catch (err) {
        window._notePending = false
        saveNoteBtn.disabled = false
        alert('Error: ' + err.message)
      }
    })
  }

  document.querySelectorAll('.signals-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (window._signalsPending) return
      window._signalsPending = true
      btn.disabled = true

      const driverId = btn.dataset.driver
      try {
        const [signals, risk] = await Promise.all([
          authFetch(`/store-driver-access/signals/${driverId}`),
          authFetch(`/orders/driver-risk/${driverId}`).catch(() => null),
        ])
        alert(`
📊 Señales del repartidor

📅 Cuenta: ${signals.accountAge} días
🏪 Tiendas activas: ${signals.activeStoresCount}
✅ Entregas: ${signals.completedOrdersCount}
❌ Cancelaciones: ${signals.cancelledOrdersCount}
⚠️ Incidencias: ${signals.recentIncidentCount}
🕐 Última actividad: ${signals.lastActivityAt ? new Date(signals.lastActivityAt).toLocaleString() : '—'}
${risk ? `
⚡ Señales de riesgo:
🔄 Cambios disp.: ${risk.availabilityToggles24h} (${risk.isToggleFrequent ? '⚠️ frecuente' : 'normal'})
📋 Asig. canceladas: ${risk.recentClaimCancelCount} (${risk.isOnClaimCooldown ? '⚠️ en espera' : 'normal'})
❌ Cancelaciones 24h: ${risk.recentCancels24h}
✅ Entregas 24h: ${risk.recentDeliveries24h}
🚨 Incidencias 24h: ${risk.recentIncidences24h}
🔐 Codigos fallidos 24h: ${risk.recentFailedDeliveryCodes24h}
` : ''}
`)
      } catch (err) {
        alert('Error: ' + err.message)
      }
      window._signalsPending = false
      btn.disabled = false
    })
  })

  const deployBtn = document.querySelector('#deployBtn')
  if (deployBtn) {
    deployBtn.addEventListener('click', async () => {
      if (window._deployPending) return
      window._deployPending = true
      deployBtn.disabled = true

      const statusEl = document.querySelector('#deployStatus')
      statusEl.style.display = 'block'
      statusEl.textContent = '🚀 Deploy iniciado...'
      try {
        await authFetch('/deploy/backend', { method: 'POST' })
        statusEl.textContent = '✅ Deploy completado'
        statusEl.style.color = '#10B981'
      } catch (err) {
        statusEl.textContent = '❌ Error: ' + err.message
        statusEl.style.color = '#EF4444'
      }
      window._deployPending = false
      deployBtn.disabled = false
    })
  }

  /* -------------------------------------------------------
     Init support map when map tab is active
  ------------------------------------------------------- */

  const mapEl = document.querySelector('#supportMap')

  if (mapEl && activeTab === 'map' && typeof L !== 'undefined') {

    if (window._supportMap) {
      window._supportMap.remove()
      window._supportMap = null
    }

    const map = L.map(mapEl, {
      zoomControl: true,
      attributionControl: false,
    }).setView([19.4326, -99.1332], 6)

    L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      { maxZoom: 19 },
    ).addTo(map)

    /* ---- Fetch data for markers ---- */

    const loadMarkers = async () => {

      let orders = []
      let stores = []

      try {
        const [o, s] = await Promise.all([
          authFetch('/orders').catch(() => []),
          authFetch('/stores').catch(() => []),
        ])
        orders = Array.isArray(o) ? o : []
        stores = Array.isArray(s) ? s : []
      } catch (err) {
        console.error(err)
      }

      /* --- Store markers (blue) --- */

      const STORE_LAT = 19.4326
      const STORE_LNG = -99.1332

      stores.forEach((store, i) => {
        const lat = STORE_LAT + (Math.random() - 0.5) * 0.02
        const lng = STORE_LNG + (Math.random() - 0.5) * 0.02

        L.circleMarker([lat, lng], {
          radius: 12,
          fillColor: '#3B82F6',
          color: '#1D4ED8',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.8,
        })
          .addTo(map)
          .bindPopup(`🏪 <strong>${store.storeId}</strong><br>${store.ip || 'N/A'}`)
      })

      /* --- Delivery markers --- */

      orders.forEach(order => {

        if (!order.deliveryLatitude || !order.deliveryLongitude) return

        const isStale =
          order.status === 'pending_driver'
          || order.status === 'driver_assigned'
          || order.status === 'picked_up'

        const isDelivered = order.status === 'delivered'
        const isCancelled = order.status === 'CANCELLED' || order.status === 'cancelled_driver'

        let color = '#10B981'
        let label = '✅ Entregado'

        if (isStale) {
          color = '#F59E0B'
          label = '⏳ Activo'
        }

        if (isCancelled) {
          color = '#EF4444'
          label = '❌ Cancelado'
        }

        L.circleMarker(
          [order.deliveryLatitude, order.deliveryLongitude],
          {
            radius: 8,
            fillColor: color,
            color: '#fff',
            weight: 2,
            opacity: 1,
            fillOpacity: 0.9,
          },
        )
          .addTo(map)
          .bindPopup(`
            👤 <strong>${order.customer}</strong><br>
            📍 ${order.address}<br>
            ${label}<br>
            💰 $${order.total}
            ${order.driverName ? `<br>🛵 ${order.driverName}` : ''}
          `)
      })
    }

    await loadMarkers()
    window._supportMap = map
  }
}

/* #########################################################
   WINDOW HANDLERS
######################################################### */

window.handleLogout = () => {
  clearToken()
  currentUser = null
  isLoggedIn = false
  renderLogin()
}

window.restartService = async (service) => {
  if (window._restartPending) return
  window._restartPending = true
  try {
    await authFetch(`/restart/${service}`, { method: 'POST' })
    alert(`✅ ${service} reiniciado`)
  } catch (err) {
    alert('❌ Error: ' + err.message)
  }
  window._restartPending = false
}

window.fetchLogs = async (service) => {
  if (window._logsPending) return
  window._logsPending = true

  const outputEl = document.querySelector('#logOutput')
  if (!outputEl) {
    window._logsPending = false
    return
  }
  outputEl.style.display = 'block'
  outputEl.textContent = `📜 Cargando logs de ${service}...`
  try {
    const data = await authFetch(`/logs/${service}`)
    outputEl.textContent = data.logs || 'Sin logs'
  } catch (err) {
    outputEl.textContent = '❌ Error: ' + err.message
  }
  window._logsPending = false
}

/* #########################################################
   INIT
######################################################### */

async function init() {

  const token = getToken()

  if (token) {

    try {

      const user = await authFetch('/auth/profile')

      if (user.role !== 'SUPER_ADMIN') {
        clearToken()
        renderLogin()
        return
      }

      setCurrentUser(user)
      currentUser = user
      isLoggedIn = true
    }

    catch {
      clearToken()
    }
  }

  render()
  startPolling()
}

/* #########################################################
   AUTO REFRESH (30s)
######################################################### */

let _pollTimer = null

function startPolling() {
  if (_pollTimer) return

  const poll = async () => {
    if (!isLoggedIn) return
    const typing = document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')
    if (!typing) {
      try {
        await render()
      } catch (e) {
        console.error(e)
      }
    }
  }

  _pollTimer = setInterval(poll, 30000)
}

window.addEventListener('online', () => {
  if (isLoggedIn) render()
})

window.addEventListener('offline', () => {
  render()
})

init()
