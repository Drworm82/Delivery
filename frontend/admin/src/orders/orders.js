import { api } from '../shared/api'

/* =========================================
   API FUNCTIONS FOR ORDERS
========================================= */

export async function loadOrders() {
  return api('/orders')
}

export async function createOrder(data) {
  return api('/orders', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateOrderStatus(orderId, status) {
  return api(`/orders/${orderId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export async function deleteOrder(orderId) {
  return api(`/orders/${orderId}`, {
    method: 'DELETE',
  })
}
