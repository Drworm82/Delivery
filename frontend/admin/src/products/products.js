import { api } from '../shared/api'

/* =========================================
   API FUNCTIONS
========================================= */

export async function loadProducts() {
  return api('/products')
}

export async function createProduct(data) {
  return api('/products', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateProduct(id, data) {
  return api(`/products/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export async function deleteProduct(id) {
  return api(`/products/${id}`, {
    method: 'DELETE',
  })
}
