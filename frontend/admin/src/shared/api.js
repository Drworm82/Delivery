import { loadRuntimeConfig, getApiUrl } from '../../../shared/runtime-config.js'

await loadRuntimeConfig()

export const API_URL = getApiUrl()

export async function api(path, options = {}) {

  const response = await fetch(
    `${API_URL}${path}`,
    {

      headers: {
        'Content-Type': 'application/json',
      },

      ...options,
    }
  )

  if (!response.ok) {

    const error =
      await response.json()

    throw new Error(
      error.message || 'API Error'
    )
  }

  return response.json()
}
