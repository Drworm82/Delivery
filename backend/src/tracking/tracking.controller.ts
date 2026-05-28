import { Controller, Get, Param, Res } from '@nestjs/common'
import { Throttle } from '@nestjs/throttler'
import { TrackingService } from './tracking.service'

/**
 * @deprecated
 * This controller exists only for backward‑compatibility.
 * The public tracking endpoint has been moved to `/orders/tracking/:token`.
 * All requests to `/track/:token` are now permanently redirected (HTTP 301)
 * to the canonical endpoint.
 */
@Controller('track')
@Throttle({ default: { limit: 60, ttl: 300000 } })
export class TrackingController {
  constructor(private readonly trackingService: TrackingService) {}

  @Get(':token/data')
  async getTrackingData(@Param('token') token: string) {
    return this.trackingService.getTrackingData(token)
  }

  @Get(':token')
  async redirect(@Param('token') token: string, @Res() res: any) {
    // Temporary compatibility: redirect to the canonical tracking endpoint
    return res.redirect(301, `/orders/tracking/${token}`)
  }

  private renderTrackingPage(token: string) {
    return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0,maximum-scale=1.0,user-scalable=no">
<meta name="robots" content="noindex,nofollow">
<title>Seguimiento de pedido</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#0a0a0f;color:white;min-height:100vh}
.container{max-width:480px;margin:0 auto;padding:20px}
.header{text-align:center;padding:24px 0 8px}
.header h1{font-size:22px;font-weight:700;color:#fbbf24}
.header p{font-size:13px;color:#6b7280;margin-top:4px}
.card{background:#111827;border-radius:16px;padding:20px;margin-bottom:16px;border:1px solid #1f2937}
.status-row{display:flex;align-items:center;gap:14px}
.status-icon{font-size:40px;width:50px;text-align:center}
.status-text{flex:1}
.status-text h2{font-size:20px;font-weight:700;color:white}
.status-text .eta{font-size:14px;color:#fbbf24;margin-top:4px}
.status-text .updated{font-size:12px;color:#6b7280;margin-top:6px}
.steps{display:flex;justify-content:space-between;margin:20px 0 8px;position:relative}
.steps::before{content:'';position:absolute;top:14px;left:12%;right:12%;height:3px;background:#374151;z-index:0}
.step{display:flex;flex-direction:column;align-items:center;gap:6px;position:relative;z-index:1;flex:1}
.step-circle{width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;background:#374151;color:#6b7280;transition:all .3s}
.step.active .step-circle{background:#fbbf24;color:#0a0a0f}
.step.done .step-circle{background:#10b981;color:white}
.step-label{font-size:10px;color:#6b7280;text-align:center;max-width:60px;line-height:1.2}
.step.active .step-label{color:#fbbf24;font-weight:600}
.step.done .step-label{color:#10b981}
.item{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #1f2937;font-size:14px}
.item:last-child{border-bottom:none}
.item-name{color:white}
.item-qty{color:#9ca3af}
.info-row{display:flex;justify-content:space-between;padding:8px 0;font-size:14px;border-bottom:1px solid #1f2937}
.info-row:last-child{border-bottom:none}
.info-label{color:#6b7280}
.info-value{color:white}
.badge{display:inline-block;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600}
.badge-cash{background:#78350f;color:#fbbf24}
.badge-card{background:#1e3a5f;color:#60a5fa}
.delivery-proof{background:#064e3b;border-radius:12px;padding:16px;text-align:center;margin-top:12px}
.delivery-proof .check{font-size:32px}
.delivery-proof .text{color:#6ee7b7;font-size:15px;font-weight:600;margin-top:6px}
.delivery-proof .sub{color:#6b7280;font-size:12px;margin-top:4px}
.btn-share{display:block;width:100%;padding:14px;background:#1f2937;color:white;border:1px solid #374151;border-radius:12px;font-size:15px;font-weight:600;cursor:pointer;text-align:center;transition:background .2s}
.btn-share:hover{background:#374151}
.btn-share:active{background:#4b5563}
.btn-share.copied{background:#065f46;border-color:#10b981;color:#6ee7b7}
.loading{text-align:center;padding:60px 20px;color:#6b7280;font-size:15px}
.loading .spinner{font-size:32px;margin-bottom:12px;animation:pulse 1.5s infinite}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}
.error{text-align:center;padding:60px 20px}
.error .icon{font-size:48px;margin-bottom:12px}
.error h2{color:#fca5a5;font-size:18px;margin-bottom:8px}
.error p{color:#6b7280;font-size:14px}
.footer{text-align:center;padding:20px;color:#4b5563;font-size:11px}
</style>
</head>
<body>
<div class="container" id="app">
<div class="loading"><div class="spinner">⏳</div><div>Cargando seguimiento...</div></div>
</div>
<script>
const TOKEN = '${token}'
const POLL_MS = 40000

async function fetchData(){const r=await fetch('/track/'+TOKEN+'/data');if(!r.ok)throw new Error();return r.json()}

function timeAgo(d){const s=Math.floor((Date.now()-new Date(d).getTime())/1000);if(s<120)return'unos momentos';const m=Math.floor(s/60);return m+' min'}

function statusIcon(s){const m={'pending_driver':'⏳','preparing':'👨‍🍳','ready_for_pickup':'📦','driver_assigned':'🛵','picked_up':'🚗','delivery_attempted':'📍','customer_unreachable':'📞','delivered':'✅','cancelled_driver':'🚫','CANCELLED':'🚫'};return m[s]||'📋'}

const STEP_KEYS=['pending_driver','preparing','ready_for_pickup','driver_assigned','picked_up','delivered']
const STEP_LABELS=['Recibido','Preparando','Listo','Asignado','En camino','Entregado']

function stepIndex(s){const i=STEP_KEYS.indexOf(s);if(i>=0)return i;if(s==='delivery_attempted'||s==='customer_unreachable')return 4;return-1}

function renderCard(d){const si=stepIndex(d.status);return\`
<div class="card">
<div class="status-row">
<div class="status-icon">\${statusIcon(d.status)}</div>
<div class="status-text">
<h2>\${d.customerStatus}</h2>
\${d.eta?'<div class="eta">'+d.eta+'</div>':''}
<div class="updated">Última actualización: \${timeAgo(d.updatedAt)}</div>
</div>
</div>
</div>
<div class="card">
<div class="steps">
\${STEP_KEYS.map((k,i)=>'<div class="step '+(i<si?'done':i===si?'active':'')+'"><div class="step-circle">'+(i<si?'✓':i+1)+'</div><div class="step-label">'+STEP_LABELS[i]+'</div></div>').join('')}
</div>
</div>
\${d.items&&d.items.length?'<div class="card"><h3 style="color:#9ca3af;font-size:13px;margin-bottom:12px">🛒 Pedido</h3>'+d.items.map(i=>'<div class="item"><span class="item-name">'+i.name+'</span><span class="item-qty">×'+i.quantity+'</span></div>').join('')+'</div>':''}
<div class="card">
<h3 style="color:#9ca3af;font-size:13px;margin-bottom:12px">ℹ️ Detalles</h3>
<div class="info-row"><span class="info-label">Pago</span><span class="info-value"><span class="badge '+(d.paymentMethod==='card'?'badge-card':'badge-cash')+'">'+(d.paymentMethod==='card'?'💳 Tarjeta':'💵 Efectivo')+'</span></span></div>
\${d.customer?'<div class="info-row"><span class="info-label">Cliente</span><span class="info-value">'+d.customer+'</span></div>':''}
\${d.createdAt?'<div class="info-row"><span class="info-label">Pedido</span><span class="info-value" style="font-size:13px">'+new Date(d.createdAt).toLocaleString('es-MX',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+'</span></div>':''}
</div>
\${d.status==='delivered'?'<div class="card"><div class="delivery-proof"><div class="check">✅</div><div class="text">Entregado</div>'+(d.deliveredTo?'<div style="color:#6ee7b7;font-size:13px;margin-top:2px">Recibió: '+d.deliveredTo+'</div>':'')+'<div class="sub">'+(d.deliveredAt?new Date(d.deliveredAt).toLocaleString('es-MX',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'')+'</div></div></div>':''}
\${d.deliveryCode&&(d.status==='picked_up'||d.status==='delivery_attempted'||d.status==='customer_unreachable')?'<div class=\"card\" style=\"border-color:#fbbf24;text-align:center;padding:20px\"><div style=\"font-size:13px;color:#9ca3af;margin-bottom:10px\">🔐 Código de entrega</div><div style=\"font-size:44px;font-weight:900;letter-spacing:10px;color:#fbbf24\">'+d.deliveryCode+'</div><div style=\"font-size:12px;color:#6b7280;margin-top:10px\">Díselo al repartidor cuando llegue</div></div>':''}\n\${d.status==='cancelled_driver'||d.status==='CANCELLED'?'<div class="card" style="border-color:#7f1d1d"><div style="text-align:center;color:#fca5a5;font-size:15px">🚫 Este pedido fue cancelado</div></div>':''}
<button class="btn-share" id="shareBtn">🔗 Compartir enlace</button>
\`}

let data=null
let err=null

async function load(){try{data=await fetchData();err=null}catch(e){err=true}render()}

function render(){const app=document.getElementById('app')
if(err){app.innerHTML='<div class="error"><div class="icon">🔗</div><h2>Enlace no válido</h2><p>Este enlace de seguimiento no es válido o el pedido ya no está disponible.</p></div>';return}
if(!data){app.innerHTML='<div class="loading"><div class="spinner">⏳</div><div>Cargando seguimiento...</div></div>';return}
app.innerHTML=renderCard(data)}

document.addEventListener('click',function(e){const btn=e.target.closest('#shareBtn');if(!btn)return
const url=window.location.href
if(navigator.clipboard){navigator.clipboard.writeText(url).then(function(){btn.textContent='✅ Enlace copiado';btn.classList.add('copied');setTimeout(function(){btn.textContent='🔗 Compartir enlace';btn.classList.remove('copied')},2500)}).catch(function(){})}})

load()
setInterval(load,POLL_MS)
</script>
<div class="footer">Seguimiento de pedido</div>
</div>
</body>
</html>`
  }

  private renderErrorPage() {
    return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<meta name="robots" content="noindex,nofollow">
<title>Seguimiento no disponible</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#0a0a0f;color:white;min-height:100vh;display:flex;align-items:center;justify-content:center}
.container{text-align:center;padding:40px 20px;max-width:400px}
.icon{font-size:48px;margin-bottom:16px}
h2{color:#fca5a5;font-size:18px;margin-bottom:8px}
p{color:#6b7280;font-size:14px;line-height:1.5}
</style>
</head>
<body>
<div class="container">
<div class="icon">🔗</div>
<h2>Enlace no válido</h2>
<p>Este enlace de seguimiento no es válido o el pedido ya no está disponible.</p>
</div>
</body>
</html>`
  }
}
