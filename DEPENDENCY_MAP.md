# Dependencia Front‑end → Back‑end

**Resumen**

| Front‑end (carpeta) | Archivo que llama | Endpoint consumido | Controlador / método | Guard aplicado |
|---------------------|-------------------|--------------------|----------------------|----------------|
| admin | `frontend/admin/src/orders/orders.js` | `POST /orders` | `OrdersController.create` (POST) | ✅ JWT + RolesGuard (STORE_ADMIN/SUPER_ADMIN) |
| admin | `frontend/admin/src/products/products.js` | `GET /products` | `ProductsController.findAll` (GET) | ✅ JWT + RolesGuard |
| admin | `frontend/admin/src/shared/api.js` (uso genérico) | `GET /store-config` | `StoreConfigController.findOne` (GET) | ✅ JWT + RolesGuard |
| driver | `frontend/driver/src/main.js` | `POST /auth/login` | `AuthController.login` (POST) | ❌ Sólo JWT (login) |
| driver | `frontend/driver/src/auth.js` | `PATCH /auth/availability` | `AuthController.updateAvailability` (PATCH) | ✅ JWT (check manual role) |
| driver | `frontend/driver/src/main.js` | `GET /orders/driver` | `OrdersController.findForDriver` (GET) | ✅ JWT + RolesGuard (DRIVER) |
| support | `frontend/support/src/main.js` | `GET /orders` | `OrdersController.findAll` (GET) | ✅ JWT + RolesGuard (SUPPORT) |
| support | `frontend/support/src/main.js` | `POST /whatsapp/send-message` | `WhatsappController.sendMessage` (POST) | ✅ JWT + RolesGuard (SUPPORT) |
| tracking | `frontend/tracking/src/main.js` | `GET /orders/tracking/:token` | `OrdersController.tracking` (GET) | ❌ Público |
| support (inline) | `frontend/support/src/main.js` (HTML form) | `GET /tracking/:token` | `TrackingController.get` (GET) | ❌ Público |

**Diagrama PlantUML**

```plantuml
@startuml
package "Frontend" {
  [admin] as admin
  [driver] as driver
  [support] as support
  [tracking] as tracking
}
package "Backend Controllers" {
  [AuthController] as Auth
  [OrdersController] as Orders
  [ProductsController] as Products
  [StoreConfigController] as StoreCfg
  [WhatsappController] as WA
  [TrackingController] as TrackAlt
}
admin --> Auth : login/register
admin --> Orders : CRUD orders
admin --> Products : CRUD products
admin --> StoreCfg : config
admin --> WA : send test msg

driver --> Auth : login/availability
 driver --> Orders : driver view
support --> Auth : login
support --> Orders : view orders
support --> WA : send msg
tracking --> Orders : tracking public
support --> TrackAlt : tracking (HTML form)

Auth ..> JwtAuthGuard : uses
Orders ..> JwtAuthGuard : uses
Orders ..> RolesGuard : uses
Products ..> RolesGuard : uses
StoreCfg ..> RolesGuard : uses
WA ..> RolesGuard : uses
TrackAlt ..> (none) : public
@enduml
```

---

*Los archivos *.html* fueron incluidos en la tabla (p. ej. formulario de tracking en `frontend/support/src/main.js`).