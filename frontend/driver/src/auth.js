import { loadRuntimeConfig, getApiUrl } from '../../shared/runtime-config.js'

await loadRuntimeConfig()

export const API_URL = getApiUrl()

const TOKEN_KEY = 'tiendita_driver_token'
const USER_KEY  = 'tiendita_driver_user'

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
  const headers = { 'Content-Type': 'application/json', ...options.headers }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15000)

  const opts = {
    ...options,
    headers,
    signal: controller.signal
  }

  let res

  try {
    res = await fetch(`${API_URL}${path}`, opts)
  } catch (err) {

    clearTimeout(timeout)

    if (err.name === 'AbortError') {
      throw new Error('La solicitud tardó demasiado, intenta de nuevo')
    }

    throw new Error('Error de conexión: ' + err.message)
  }

  clearTimeout(timeout)

  if (res.status === 401) {
    clearToken()
    window.location.reload()
    throw new Error('Sesión expirada')
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({
      message: res.statusText
    }))

    throw new Error(err.message || 'Error en la solicitud')
  }

  return res.json()
}
// cache bust jue 28 may 2026 00:29:05 UTC
