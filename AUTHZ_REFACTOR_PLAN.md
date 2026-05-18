# Plan de centralización de autorización con RolesGuard

## 1. Verificaciones manuales encontradas

```text
src/auth/auth.controller.ts:86‑105   // updateAvailability verifica manualmente:
    if (req.user.role !== 'DRIVER') {
      throw new ForbiddenException('Only drivers can update availability');
    }
```

## 2. Métodos ya usando @Roles

- `ProductsController` – `@Roles('STORE_ADMIN','SUPER_ADMIN')`
- `StoreConfigController` – `@Roles('STORE_ADMIN')`
- `WhatsappController` – `@Roles('SUPPORT','SUPER_ADMIN')`
- `DeliveryController` – `@Roles('DRIVER','STORE_ADMIN')`
- `OrdersController` – varios métodos con `@Roles([...])`

## 3. Tabla de migración propuesta

| Archivo / Clase | Método | Verificación actual | Propuesta de decorador @Roles | Comentario |
|-----------------|--------|----------------------|------------------------------|-----------|
| `AuthController.updateAvailability` | `PATCH /auth/availability` | Manual (`req.user.role !== 'DRIVER'`) | `@Roles('DRIVER')` + `@UseGuards(JwtAuthGuard, RolesGuard)` | Elimina lógica manual. |
| (Añadir aquí cualquier otro método que todavía use manual) |  |  |  |  |

## 4. Pasos de implementación (para cuando el equipo decida aplicar)

1. **Añadir decorador** `@Roles('DRIVER')` y `@UseGuards(JwtAuthGuard, RolesGuard)` al método.  
2. **Eliminar** el bloque `if (req.user.role !== ...)` y el `throw`.  
3. **Ejecutar** pruebas unitarias (`npm test` o `yarn test`).  
4. **Verificar** que la cobertura de auth sigue al 100 %.
5. **Commit** con mensaje `chore: centralize role checks for availability endpoint`.

## 5. Beneficios esperados

- Consistencia: todas las autorizaciones se gestionan en un solo lugar (`RolesGuard`).
- Facilidad de auditoría: basta revisar los decoradores para conocer quién puede acceder.
- Menor riesgo de olvidar una verificación al añadir nuevos endpoints.
