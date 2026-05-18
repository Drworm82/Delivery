# Decisiones sobre endpoint de tracking

## Situación actual

- **OrdersController** expone `GET /orders/tracking/:token` (público).  
- **TrackingController** expone `GET /tracking/:token` (público) y simplemente delega a `OrdersService`.
- Ambos endpoints devuelven esencialmente el mismo objeto `Order` sin filtrado.

## Análisis de uso

| Front‑end | Archivo que llama | Endpoint usado |
|-----------|-------------------|----------------|
| tracking | `frontend/tracking/src/main.js` | `/orders/tracking/:token` |
| support (vista inline) | `frontend/support/src/main.js` (formulario HTML) | `/tracking/:token` |

No existe ninguna lógica distinta entre ambos; la única diferencia es la ruta.

## Riesgos de mantener ambos

1. **Código muerto** – `TrackingController` es redundante y aumenta la superficie de mantenimiento.
2. **Posible divergencia** – Si en el futuro se cambia la respuesta de uno, el otro podría quedar desactualizado.
3. **Confusión** – Los desarrolladores deben decidir cuál usar.

## Recomendación

- **Mantener** únicamente el endpoint bajo **OrdersController** (`/orders/tracking/:token`).  
- **Eliminar** `TrackingController` y su módulo (`tracking.module.ts`).  
- Opcionalmente, exponer una **redirección** HTTP 301 desde `/tracking/:token` a `/orders/tracking/:token` para evitar rotura de enlaces antiguos.
- Actualizar la documentación y los tests que referencian `TrackingController`.

## Impacto estimado

- Cambios mínimos: solo eliminación de archivos y actualización de imports.
- No se afectan rutas protegidas ni lógica de negocio.
- Los front‑ends seguirán funcionando sin cambios (el endpoint público sigue existiendo bajo la nueva ruta).
