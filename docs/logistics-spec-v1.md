# Tiendita Logistics — Architecture & Operations v1

> **Phase 7 — Telemetry Foundation.**  
> This document captures the operational philosophy, data model, and constraints of the Tiendita logistics layer. It is *not* a technical API reference — it exists so future optimization (dispatch, ETA prediction, routing) can be designed against a documented baseline.

---

## 1. Operational Philosophy

- **Order-centric logistics.** All telemetry, metrics, and state track the *Order*, not the driver. Driver metrics are derived from their completed/cancelled orders.
- **Telemetry-first, optimization-later.** This phase captures timestamps and computes lightweight aggregates. No ML, no dispatch rewrites, no batching, no auto-dispatch, no stale-queue classification, no timeout state trees.
- **No analytics engine.** No caching, BI, materialized views, workers, cron, or queue processors. Prisma aggregations only.

---

## 2. Order State Machine

```
  [created]
      |
      v
  [pending_driver] ──(driver claims)──→ [driver_assigned]
      |                                        |
      |                                   (driver picks up)
      |                                        |
      |                                        v
      |                                   [picked_up]
      |                                        |
      |                                   (driver delivers)
      |                                        |
      |                                        v
      |                                   [delivered]
      |
      └──(any point)──→ [cancelled_driver] / [CANCELLED]
```

### Timestamps captured per transition

| Transition                | Field                  | When set |
|---------------------------|------------------------|----------|
| Driver claims order       | `claimedAt`            | `claim()` — write once |
| Driver picks up order     | `pickedUpAt`           | `update()` with `next='picked_up'` |
| Driver delivers order     | `deliveredAt`          | `confirmDelivery()` |
| Order cancelled           | `cancelledAt`          | `update()` with `next='cancelled_driver'` or `cancelDriverAssignment()` |

All timestamps are guarded by the `??` operator — `order.field ?? new Date()`. This ensures historical telemetry is never overwritten on retries or reprocessing.

---

## 3. Duration Fields

| Field                         | Type  | Source |
|-------------------------------|-------|--------|
| `estimatedDeliveryMinutes`    | Int?  | Reserved for future ETA predictions. Must be set externally — no heuristic yet. |
| `actualDeliveryMinutes`       | Int?  | Computed in `confirmDelivery()` as `Math.round((now - order.createdAt) / 60000)`. |

`actualDeliveryMinutes` measures **total end-to-end time** (created → delivered), not just driving time.

---

## 4. Vehicle Profiles

Drivers have an optional `vehicle` field (string). Current known values (convention, not enforced):

| Value        | Meaning             |
|--------------|---------------------|
| `bicycle`    | Bicycle courier     |
| `motorcycle` | Motorcycle scooter  |
| `car`        | Car                 |
| `truck`      | Large vehicle       |
| `foot`       | Walking courier     |

Vehicle is used only for display and future compatibility. No routing, capacity, or speed modelling exists yet.

---

## 5. Weight Policy

- Orders with total weight exceeding 30 kg cannot be claimed by bicycle or foot drivers. This is enforced at claim time via `claim()` validation.
- Drivers who cancel due to overweight are recorded with `driverCancelReason: 'overweight'` and tracked in metrics (`overweightCancels`).
- The `overweightCancels` counter on a driver is a red flag for vehicle-type mismatch or systemic misassignment.

---

## 6. Fairness Compensation Rules

- When a driver's assignment is cancelled by the client or admin, the driver receives a full-price compensation order (`fairness compensation`) with `status: 'delivered'`.
- Compensation objects are stored in the `Compensation` table (or equivalent) and are independent of the original order.
- Compensation does not affect telemetry fields — no `cancelledAt` is set on the compensation order.

---

## 7. ETA Philosophy

- No ETA is computed server-side in this phase.
- The `estimatedDeliveryMinutes` field exists in the schema for future use but is never written by the backend.
- Any future ETA system should consider: store prep time, driver travel distance, vehicle type, traffic (if available), and multi-order batching.
- For now, the frontend displays no ETA to end users.

---

## 8. Metrics — Output Schema

### `getStoreMetrics(storeId)` — augmented in Phase 7

| Field                 | Type  | Source |
|-----------------------|-------|--------|
| today.total           | int   | Orders created today |
| today.delivered       | int   | Status `delivered` today |
| today.cancelled       | int   | Status `CANCELLED` or `cancelled_driver` today |
| today.pending         | int   | Status `pending_driver` or `driver_assigned` today |
| deliveryFeesTotal     | float | Sum of all-time delivery fees |
| revenueTotal          | float | Sum of all-time order totals |
| ordersCount           | int   | All-time order count |
| avgDeliveryMinutes    | float?| Mean of `deliveredAt - claimedAt` across all delivered orders |
| avgClaimMinutes       | float?| Mean of `claimedAt - createdAt` across all delivered orders |
| cancellationRate      | float?| (`cancelled` / total) × 100 |
| activeDrivers         | int   | Count of distinct driverIds across all non-terminal orders |
| activeOrders          | int   | Count of non-terminal orders |

### `getDriverMetrics(driverId)` — new in Phase 7

| Field                 | Type  | Source |
|-----------------------|-------|--------|
| totalCompleted        | int   | Orders with status `delivered` |
| totalCancelled        | int   | Orders with status `cancelled_driver` or `CANCELLED` |
| avgClaimMinutes       | float?| Mean of `claimedAt - createdAt` across completed orders |
| avgDeliveryMinutes    | float?| Mean of `deliveredAt - claimedAt` across completed orders |
| overweightCancels     | int   | Count of orders with `driverCancelReason === 'overweight'` |
| activeOrders          | int   | Count of non-terminal orders |
| completionRate        | float?| (`completed` / total orders) × 100 |

> **Note on completionRate.**  
> This metric is intentionally simplified. It does not distinguish driver fault, client fault, store fault, overweight, timeout, or fraud. A low rate is a flag for investigation, not a definitive driver-rating score.

---

## 9. Multi-Tenant Model

- Each order belongs to exactly one store via `storeId`.
- Each driver belongs to exactly one store via `storeId`.
- All metrics queries filter by `storeId` (tenant isolation).
- The `GET /users/drivers/:id/metrics` endpoint is protected with `SUPER_ADMIN` role only.

---

## 10. Operational Risks & Future Concerns

| Risk | Mitigation |
|------|------------|
| Null telemetry on legacy orders | All nullable fields; `??` guard prevents writes of `null` over existing timestamps |
| Stale `pending_driver` orders | No stale-queue classification yet. Manually cancellable via admin panel |
| Driver gaming `completionRate` by ignoring orders | Rate is based on claimed orders only — unclaimed orders don't count |
| `actualDeliveryMinutes` inflated by unassigned time | Currently measures `created → delivered`; Future: measure `claimedAt → deliveredAt` for driving performance |
| Schema drift between docs/prisma/frontend | This doc must be updated when fields change |

---

---

## 11. Stale Order Detection (Phase 7.5)

Stale orders are detected server-side via `getStaleOrders()` in OrdersService. Thresholds are hardcoded — no configuration system exists.

| Status | Threshold | Severity | Severe threshold |
|--------|-----------|----------|-----------------|
| `pending_driver` | > 15 min | warning | > 20 min |
| `driver_assigned` | > 20 min | warning | > 30 min |
| `picked_up` | > 90 min | warning | > 120 min |

**No auto-cancellation, no auto-reassignment.**  
Stale detection is observation-only. Manual intervention via admin/support panel.

---

## 12. Driver Idle Telemetry (Phase 7.5)

`User.lastActiveAt` is updated automatically on every meaningful operational action:

- Claim an order (`claimedAt`)
- Pickup (`pickedUpAt`)
- Confirm delivery (`deliveredAt`)
- Cancel driver assignment (`cancelledAt`)
- Toggle availability (`isAvailable`)

**Not updated on:** passive GET requests, dashboard polling, metrics reads.

Purpose: future density/availability analysis. Not used for any decision-making yet.

---

## 13. Audit Logs (Phase 7.5)

### Model

```
AuditLog
  id          String   (PK)
  createdAt   DateTime (auto)
  actorUserId String?
  actorRole   String?
  action      String
  entityType  String?
  entityId    String?
  metadata    Json?
```

### Logged actions

| Action | Trigger | Metadata |
|--------|---------|----------|
| `order_claimed` | `POST /orders/:id/claim` | customer, storeId |
| `order_picked_up` | `PATCH /orders/:id` with `status=picked_up` | storeId |
| `delivery_confirmed` | `POST /orders/:id/confirm-delivery` | storeId, actualMinutes |
| `driver_cancelled` | `POST /orders/:id/cancel-driver` | reason, notes, storeId |
| `availability_changed` | `PATCH /auth/availability` | isAvailable |
| `service_restarted` | `POST /restart/:service` | service |
| `deploy_backend` | `POST /deploy/backend` | — |

### Philosophy

- **Fire-and-forget, synchronous** — no queue, no retry, no batching
- **Lightweight metadata only** — IDs, status transitions, reason strings, service names, timestamps
- **NO** full request payloads, huge objects, tokens, auth payloads, order item arrays, or log dumps
- **No retention policy** — logs accumulate; cleanup out of scope

---

## 14. Support Notes (Phase 7.5)

### Model

```
SupportNote
  id           String   (PK)
  createdAt    DateTime (auto)
  orderId      String?  (optional context)
  storeId      String?  (optional context)
  authorUserId String?
  note         String
```

### Rules

- **Append-only.** No edit, delete, ticket workflows, assignment systems, or moderation pipelines
- Notes are free-text operational records for debugging/history
- Exposed via `POST /support-notes` and `GET /support-notes?orderId=xxx` (SUPER_ADMIN only)

---

## 15. Heartbeat Classification (Phase 7.5)

| State | Last seen | Color | Meaning |
|-------|-----------|-------|---------|
| `ONLINE` | < 90s | Green | Normal operation |
| `WARNING` | 90–300s | Yellow | Possible issue, monitoring |
| `OFFLINE` | > 300s | Red | Needs investigation |

Classification is purely frontend UI logic. Backend stores `lastSeen` timestamp via heartbeat POST.

**No auto-restart, no watchdog, no pager.**

---

## 16. Driver Cancel Reason Guidance (Phase 7.5)

`driverCancelReason` is stored as a free-text String. However, for telemetry value, the following canonical values are preferred:

- `overweight`
- `flat_tire`
- `accident`
- `unsafe_area`
- `customer_unreachable`
- `vehicle_failure`
- `weather`
- `personal_emergency`

An additional `driverCancelNotes` field allows optional free-text elaboration.

---

## 17. Change Log

| Date       | Change |
|------------|--------|
| 2026-05-17 | Phase 7 — Add telemetry fields, driver/store metrics, logistics spec document |
| 2026-05-17 | Phase 7.5 — Add stale detection, lastActiveAt, audit logs, support notes, heartbeat 3-state, cancel reason guidance |
