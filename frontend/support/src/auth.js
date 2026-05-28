import { loadRuntimeConfig, getApiUrl } from '../../shared/runtime-config.js'

await loadRuntimeConfig()

export const API_URL = getApiUrl()

const TOKEN_KEY = 'tiendita_support_token'
const USER_KEY  = 'tiendita_support_user'

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export function isAuthenticated() {
  return !!getToken()
}

export function getCurrentUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function setCurrentUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export async function authFetch(path, options = {}) {

  if (!navigator.onLine) {
    throw new Error('Sin conexión a internet')
  }

  const token = getToken()

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const controller = new AbortController()

  const timeoutId =
    setTimeout(() => controller.abort(), 15000)

  const res = await fetch(
    `${API_URL}${path}`,
    {
      ...options,
      headers,
      signal: controller.signal
    }
  )

  clearTimeout(timeoutId)

  if (res.status === 401) {
    clearToken()
    window.location.reload()
    throw new Error('Sesión expirada')
  }

  if (!res.ok) {

    const err =
      await res.json().catch(() => ({
        message: res.statusText
      }))

    throw new Error(
      err.message || 'Error en la solicitud'
    )
  }

  localStorage.setItem(
    'tiendita_support_lastSync',
    Date.now().toString()
  )

  return res.json()
}
