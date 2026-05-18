import { authFetch } from '../auth'

/* =========================================
   API FUNCTIONS
========================================= */

export async function loadProducts() {
  return authFetch('/products')
}

export async function createProduct(data) {
  return authFetch('/products', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateProduct(id, data) {
  return authFetch(`/products/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export async function deleteProduct(id) {
  return authFetch(`/products/${id}`, {
    method: 'DELETE',
  })
}
