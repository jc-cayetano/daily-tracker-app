import { fetch as tauriFetch } from '@tauri-apps/plugin-http'
import { tokenStorage } from '@/lib/token-storage'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://daily-tracker-api-production-10f9.up.railway.app'

async function handleUnauthorized() {
  await tokenStorage.remove()
  window.location.href = '/login'
}

async function request<TResponse>(endpoint: string, options?: RequestInit): Promise<TResponse> {
  const authToken = await tokenStorage.get()

  const response = await tauriFetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(authToken && { Authorization: `Bearer ${authToken}` }),
      ...options?.headers,
    },
  })

  if (response.status === 401 && endpoint !== '/auth/login') {
    await handleUnauthorized()
    throw new Error('Session expired. Please log in again.')
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({ message: response.statusText }))
    throw new Error(errorBody.message || `Request failed (${response.status})`)
  }

  return response.json()
}

export const apiClient = {
  get: <TResponse>(endpoint: string) =>
    request<TResponse>(endpoint),

  post: <TResponse>(endpoint: string, body: unknown) =>
    request<TResponse>(endpoint, { method: 'POST', body: JSON.stringify(body) }),

  put: <TResponse>(endpoint: string, body: unknown) =>
    request<TResponse>(endpoint, { method: 'PUT', body: JSON.stringify(body) }),

  patch: <TResponse>(endpoint: string, body?: unknown) =>
    request<TResponse>(endpoint, {
      method: 'PATCH',
      ...(body !== undefined && { body: JSON.stringify(body) }),
    }),

  delete: <TResponse>(endpoint: string) =>
    request<TResponse>(endpoint, { method: 'DELETE' }),
}
