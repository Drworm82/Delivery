const API_URL = import.meta.env.VITE_API_URL
const POLL_INTERVAL = 15000

let currentStatus = null
let etaInterval = null
let isUpdating = false
let lastUpdated = null

const app = document.querySelector('#app')

function getTrackingToken() {
  return new URLSearchParams(window.location.search).get('token')
}

function formatTime(date) {
  return new Date(date).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
}

function getStepIndex(status) {
  const steps = ['pending_driver', 'preparing', 'driver_assigned', 'picked_up', 'delivered']
  if (['cancelled_driver', 'CANCELLED'].includes(status)) return -1
  if (status === 'ready_for_pickup') return 2
  if (status === 'delivery_attempted' || status === 'customer_unreachable') return 3
  const idx = steps.indexOf(status)
  return idx === -1 ? 0 : idx
}

function getVehicleIcon(vehicle) {
  const v = (vehicle || '').toLowerCase()
  if (v.includes('moto') || v.includes('scooter')) return '🛵'
  if (v.includes('bici') || v.includes('bicycle')) return '🚲'
  if (v.includes('auto') || v.includes('car') || v.includes('carro')) return '🚗'
  return '🛵'
}

function getStatusMeta(status) {
  const map = {
    pending_driver:       { label: 'Buscando repartidor',   color: '#F59E0B', icon: '⏳' },
    preparing:            { label: 'Preparando pedido',      color: '#8B5CF6', icon: '👨‍🍳' },
    ready_for_pickup:     { label: 'Listo para recolección', color: '#8B5CF6', icon: '📦' },
    driver_assigned:      { label: 'Repartidor asignado',   color: '#3B82F6', icon: '🛵' },
    picked_up:            { label: 'Pedido en camino',       color: '#3B82F6', icon: '📦' },
    delivery_attempted:   { label: 'Intento de entrega',     color: '#F59E0B', icon: '🔔' },
    customer_unreachable: { label: 'Cliente no localizado',  color: '#EF4444', icon: '📵' },
    delivered:            { label: 'Entregado',              color: '#10B981', icon: '✅' },
    cancelled_driver:     { label: 'Cancelado',              color: '#EF4444', icon: '❌' },
    CANCELLED:            { label: 'Cancelado',              color: '#EF4444', icon: '❌' },
  }
  return map[status] || { label: status, color: '#6B7280', icon: '❓' }
}

function startEtaCountdown(etaString) {
  if (etaInterval) clearInterval(etaInterval)
  const etaEl = document.getElementById('eta-countdown')
  if (!etaEl || !etaString) return
  function tick() {
    const diff = new Date(etaString).getTime() - Date.now()
    if (diff <= 0) { etaEl.textContent = 'Llegando...'; clearInterval(etaInterval); return }
    const mins = Math.floor(diff / 60000)
    const secs = Math.floor((diff % 60000) / 1000)
    etaEl.textContent = `${mins}:${String(secs).padStart(2, '0')} min`
  }
  tick()
  etaInterval = setInterval(tick, 1000)
}

function setupPullToRefresh(onRefresh) {
  let startY = 0, pulling = false
  const indicator = document.getElementById('ptr-indicator')
  document.addEventListener('touchstart', e => {
    if (window.scrollY === 0) { startY = e.touches[0].clientY; pulling = true }
  }, { passive: true })
  document.addEventListener('touchmove', e => {
    if (!pulling) return
    if (e.touches[0].clientY - startY > 60 && indicator) {
      indicator.style.opacity = '1'; indicator.style.transform = 'translateY(0)'
    }
  }, { passive: true })
  document.addEventListener('touchend', e => {
    if (!pulling) return
    pulling = false
    if (e.changedTouches[0].clientY - startY > 60) onRefresh()
    if (indicator) { indicator.style.opacity = '0'; indicator.style.transform = 'translateY(-100%)' }
  }, { passive: true })
}

function renderError(msg) {
  app.innerHTML = `
    <div style="min-height:100vh;background:#020817;display:flex;justify-content:center;align-items:center;padding:24px;font-family:system-ui,sans-serif;">
      <div style="background:#0F172A;border:1px solid #1E293B;border-radius:16px;padding:48px 24px;text-align:center;max-width:400px;width:100%;">
        <div style="font-size:48px;margin-bottom:16px;">📭</div>
        <h2 style="color:#F1F5F9;margin:0 0 8px;font-size:18px;">${msg}</h2>
        <p style="color:#64748B;font-size:14px;margin:0;">Verifica el enlace e intenta de nuevo</p>
      </div>
    </div>`
}

function renderTracking(order) {
  const meta = getStatusMeta(order.status)
  const stepIndex = getStepIndex(order.status)
  const isCancelled = ['cancelled_driver', 'CANCELLED'].includes(order.status)
  const isDelivered = order.status === 'delivered'
  const showCode = !!order.deliveryCode

  const STEPS = [
    { key: 'pending_driver',  label: 'Buscando',   icon: '🔍' },
    { key: 'preparing',       label: 'Preparando', icon: '👨‍🍳' },
    { key: 'driver_assigned', label: 'En camino',  icon: '🛵' },
    { key: 'picked_up',       label: 'Con usted',  icon: '📦' },
    { key: 'delivered',       label: 'Entregado',  icon: '✅' },
  ]

  const stepsHtml = STEPS.map((s, i) => {
    const done   = i < stepIndex && !isCancelled
    const active = i === stepIndex && !isCancelled
    const cls    = done ? 'step-done' : active ? 'step-active' : 'step-pending'
    return `
      <div class="step-item ${cls}">
        <div class="step-dot">${done ? '<span style="font-size:11px">✓</span>' : `<span style="font-size:13px">${s.icon}</span>`}</div>
        <div class="step-label">${s.label}</div>
        ${i < STEPS.length - 1 ? '<div class="step-connector"></div>' : ''}
      </div>`
  }).join('')

  const driverHtml = order.driverName ? `
    <div class="tkt-section">
      <div class="driver-card">
        <div class="driver-avatar">${order.driverName.charAt(0).toUpperCase()}</div>
        <div class="driver-info">
          <div class="driver-name">${order.driverName}</div>
          <div class="driver-vehicle">${getVehicleIcon(order.driverVehicle)} ${order.driverVehicle || 'Repartidor'}</div>
        </div>
        ${order.driverPhone ? `<a href="tel:${order.driverPhone}" class="driver-call">📞</a>` : ''}
      </div>
    </div>` : ''

  const etaHtml = order.eta && !isDelivered && !isCancelled ? `
    <div class="eta-bar">
      <div class="eta-label">Tiempo estimado</div>
      <div class="eta-time" id="eta-countdown">--:--</div>
      <div class="eta-sub">Llegada aprox. ${formatTime(order.eta)}</div>
    </div>` : ''

  const mapsUrl = order.deliveryLatitude != null && order.deliveryLongitude != null
    ? `https://www.google.com/maps?q=${order.deliveryLatitude},${order.deliveryLongitude}`
    : order.address
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.address)}`
      : null

  const addressHtml = order.address ? `
    <div class="tkt-section">
      <div class="address-row">
        <div style="flex:1">
          <div class="address-label">Dirección de entrega</div>
          <div class="address-value">${order.address}</div>
        </div>
        ${mapsUrl ? `<a href="${mapsUrl}" target="_blank" rel="noopener" class="maps-btn">🗺️</a>` : ''}
      </div>
    </div>` : ''

  const itemsHtml = order.items && order.items.length ? `
    <div class="tkt-section">
      <div class="section-title">Tu pedido</div>
      ${order.items.map(it => `
        <div class="item-row">
          <div class="item-qty">${it.quantity}×</div>
          <div class="item-name">${it.name}</div>
          <div class="item-price">$${(it.price * it.quantity).toFixed(2)}</div>
        </div>`).join('')}
    </div>` : ''

  const codeHtml = showCode ? `
    <div class="code-card" id="deliveryCodeCard">
      <div class="code-label">Código de entrega</div>
      <div class="code-digits" id="deliveryCodeValue" style="display:none">${order.deliveryCode}</div>
      <button onclick="revealCode()" id="revealCodeBtn" style="background:#1E293B;border:1px solid #FBBF24;color:#FBBF24;padding:12px 20px;border-radius:10px;font-size:15px;font-weight:700;cursor:pointer;width:100%">👁 Mostrar código</button>
      <div class="code-hint" style="margin-top:10px;font-size:12px;color:#EF4444">Solo muéstralo cuando el repartidor llegue</div>
    </div>` : ''

  const deliveredHtml = isDelivered ? `
    <div class="delivered-card">
      <div style="font-size:40px;margin-bottom:8px">🎉</div>
      <div class="delivered-title">¡Pedido entregado!</div>
      ${order.deliveredTo ? `<div class="delivered-sub">Recibido por: ${order.deliveredTo}</div>` : ''}
      ${order.deliveredAt ? `<div class="delivered-sub">A las ${formatTime(order.deliveredAt)}</div>` : ''}
    </div>` : ''

  const cancelledHtml = isCancelled ? `
    <div class="cancelled-card">
      <div style="font-size:32px;margin-bottom:8px">❌</div>
      <div class="cancelled-title">Pedido cancelado</div>
      <div class="cancelled-sub">Contacta con soporte si tienes dudas</div>
    </div>` : ''

  app.innerHTML = `
    <style>
      *{box-sizing:border-box;margin:0;padding:0}
      body{background:#020817;font-family:'Segoe UI',system-ui,sans-serif;-webkit-font-smoothing:antialiased}
      .tkt-bg{min-height:100vh;background:#020817;display:flex;justify-content:center;padding:16px 12px 40px}
      .tkt-wrap{width:100%;max-width:480px;display:flex;flex-direction:column}
      #ptr-indicator{position:fixed;top:0;left:0;right:0;background:#1E293B;color:#FBBF24;text-align:center;padding:10px;font-size:13px;opacity:0;transform:translateY(-100%);transition:opacity .2s,transform .2s;z-index:99}
      .tkt-header{text-align:center;padding:24px 0 16px}
      .tkt-logo{font-size:26px;font-weight:700;color:#F1F5F9;letter-spacing:-.5px}
      .tkt-logo span{color:#FBBF24}
      .status-badge{display:flex;align-items:center;justify-content:center;gap:10px;padding:14px 20px;border-radius:16px;font-size:18px;font-weight:700;margin-bottom:20px;background:${meta.color}22;border:1.5px solid ${meta.color}55;color:${meta.color};animation:fadeSlideIn .4s ease}
      @keyframes fadeSlideIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:translateY(0)}}
      .eta-bar{background:#0F172A;border:1px solid #1E293B;border-radius:14px;padding:16px 20px;text-align:center;margin-bottom:16px}
      .eta-label{font-size:11px;font-weight:600;letter-spacing:.08em;color:#64748B;text-transform:uppercase;margin-bottom:6px}
      .eta-time{font-size:38px;font-weight:800;color:#FBBF24;font-variant-numeric:tabular-nums;letter-spacing:-1px;line-height:1}
      .eta-sub{font-size:12px;color:#475569;margin-top:6px}
      .steps-wrap{background:#0F172A;border:1px solid #1E293B;border-radius:14px;padding:20px 16px;margin-bottom:16px;overflow-x:auto}
      .steps-row{display:flex;align-items:flex-start;justify-content:space-between;min-width:300px}
      .step-item{display:flex;flex-direction:column;align-items:center;flex:1;position:relative}
      .step-dot{width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;z-index:1}
      .step-done .step-dot{background:#059669;border:2px solid #059669;color:#fff}
      .step-active .step-dot{background:#FBBF24;border:2px solid #FBBF24;color:#020817;animation:pulse-dot 2s ease-in-out infinite}
      @keyframes pulse-dot{0%,100%{box-shadow:0 0 0 4px #FBBF2433}50%{box-shadow:0 0 0 10px #FBBF2411}}
      .step-pending .step-dot{background:#1E293B;border:2px solid #334155;color:#475569}
      .step-label{font-size:10px;margin-top:6px;text-align:center;line-height:1.2}
      .step-done .step-label{color:#34D399}
      .step-active .step-label{color:#FBBF24;font-weight:700}
      .step-pending .step-label{color:#475569}
      .step-connector{position:absolute;top:17px;left:50%;right:-50%;height:2px;background:#1E293B;z-index:0}
      .step-done .step-connector{background:#059669}
      .tkt-section{background:#0F172A;border:1px solid #1E293B;border-radius:14px;padding:16px;margin-bottom:12px}
      .section-title{font-size:11px;font-weight:600;letter-spacing:.08em;color:#64748B;text-transform:uppercase;margin-bottom:12px}
      .driver-card{display:flex;align-items:center;gap:12px}
      .driver-avatar{width:44px;height:44px;border-radius:50%;background:#FBBF24;color:#020817;font-size:18px;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0}
      .driver-info{flex:1}
      .driver-name{font-size:15px;font-weight:600;color:#F1F5F9}
      .driver-vehicle{font-size:13px;color:#64748B;margin-top:2px}
      .driver-call{width:38px;height:38px;background:#1E293B;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:18px;text-decoration:none;flex-shrink:0}
      .address-row{display:flex;align-items:center;gap:12px}
      .address-label{font-size:11px;font-weight:600;letter-spacing:.08em;color:#64748B;text-transform:uppercase;margin-bottom:4px}
      .address-value{font-size:14px;color:#CBD5E1;line-height:1.4}
      .maps-btn{width:42px;height:42px;background:#1E293B;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:20px;text-decoration:none;flex-shrink:0}
      .item-row{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #1E293B;font-size:14px}
      .item-row:last-child{border-bottom:none}
      .item-qty{color:#FBBF24;font-weight:700;min-width:24px}
      .item-name{color:#CBD5E1;flex:1}
      .item-price{color:#94A3B8;font-size:13px}
      .code-card{background:#0F172A;border:2px solid #FBBF24;border-radius:18px;padding:24px;text-align:center;margin-bottom:12px;animation:fadeSlideIn .4s ease}
      .code-label{font-size:11px;font-weight:600;letter-spacing:.1em;color:#64748B;text-transform:uppercase;margin-bottom:12px}
      .code-digits{font-size:58px;font-weight:900;letter-spacing:12px;color:#FBBF24;font-variant-numeric:tabular-nums;line-height:1;margin-bottom:12px}
      .code-hint{font-size:13px;color:#64748B;line-height:1.5}
      .delivered-card{background:#022C22;border:1.5px solid #059669;border-radius:16px;padding:24px;text-align:center;margin-bottom:12px;animation:fadeSlideIn .4s ease}
      .delivered-title{font-size:20px;font-weight:700;color:#34D399;margin-bottom:6px}
      .delivered-sub{font-size:13px;color:#065F46}
      .cancelled-card{background:#1C0A0A;border:1.5px solid #EF4444;border-radius:16px;padding:24px;text-align:center;margin-bottom:12px;animation:fadeSlideIn .4s ease}
      .cancelled-title{font-size:18px;font-weight:700;color:#F87171;margin-bottom:4px}
      .cancelled-sub{font-size:13px;color:#7F1D1D}
      .share-btn{width:100%;padding:14px;background:#1E293B;border:1px solid #334155;border-radius:12px;color:#94A3B8;font-size:14px;font-weight:600;cursor:pointer;margin-bottom:12px}
      .updated-row{display:flex;align-items:center;justify-content:flex-end;gap:8px;padding:4px 0 8px;font-size:12px;color:#475569;min-height:24px}
    </style>

    <div id="ptr-indicator">↓ Suelta para actualizar</div>

    <div class="tkt-bg">
      <div class="tkt-wrap">
        <div class="tkt-header"><div class="tkt-logo">tiend<span>ita</span></div></div>
        <div class="status-badge"><span>${meta.icon}</span><span>${meta.label}</span></div>
        ${etaHtml}
        <div class="steps-wrap"><div class="steps-row">${stepsHtml}</div></div>
        ${driverHtml}
        ${addressHtml}
        ${codeHtml}
        ${deliveredHtml}
        ${cancelledHtml}
        ${itemsHtml}
        <button class="share-btn" onclick="handleShare()">🔗 Compartir seguimiento</button>
        <div class="updated-row">
          <span id="updating-indicator" style="display:none">🔄 Actualizando...</span>
          <span id="updated-text" style="color:#475569;font-size:12px">Actualizado ${lastUpdated ? formatTime(lastUpdated) : 'ahora'}</span>
        </div>
      </div>
    </div>`

  startEtaCountdown(order.eta)
  setupPullToRefresh(loadTracking)
}

window.revealCode = function() {
  const el = document.getElementById('deliveryCodeValue')
  const btn = document.getElementById('revealCodeBtn')
  if (el && btn) {
    el.style.display = 'block'
    btn.style.display = 'none'
  }
}

window.handleShare = async function() {
  const url = window.location.href
  if (navigator.share) {
    try { await navigator.share({ title: 'Seguimiento de pedido', url }) } catch(_) {}
  } else {
    await navigator.clipboard.writeText(url)
    alert('Enlace copiado al portapapeles')
  }
}

async function loadTracking() {
  const token = getTrackingToken()
  if (!token) { renderError('Tracking inválido'); return }
  if (isUpdating) return
  isUpdating = true

  const indicator = document.getElementById('updating-indicator')
  const updatedText = document.getElementById('updated-text')
  if (indicator) indicator.style.display = 'inline'

  try {
    const res = await fetch(`${API_URL}/orders/tracking/${token}`)
    if (!res.ok) throw new Error('not found')
    const order = await res.json()
    lastUpdated = new Date()

    if (order.status !== currentStatus) {
      currentStatus = order.status
      renderTracking(order)
    } else {
      if (updatedText) updatedText.textContent = `Actualizado ${formatTime(lastUpdated)}`
      if (indicator) indicator.style.display = 'none'
    }
  } catch(err) {
    console.error(err)
    if (!currentStatus) renderError('Pedido no encontrado')
    if (indicator) indicator.style.display = 'none'
  }

  isUpdating = false
}

loadTracking()
setInterval(loadTracking, POLL_INTERVAL)
