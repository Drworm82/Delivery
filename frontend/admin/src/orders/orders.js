import { api } from '../shared/api'
import { authFetch } from '../auth'

/* =========================================
   API FUNCTIONS FOR ORDERS
========================================= */

export async function loadOrders() {
  return authFetch('/orders')
}

export async function createOrder(data) {
  return authFetch('/orders', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateOrderStatus(orderId, status) {
  return authFetch(`/orders/${orderId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export async function deleteOrder(orderId) {
  return authFetch(`/orders/${orderId}`, {
    method: 'DELETE',
  })
}
