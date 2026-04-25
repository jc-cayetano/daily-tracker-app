import { fetch as tauriFetch } from '@tauri-apps/plugin-http'
import { authStorage } from '@/lib/auth-storage'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://daily-tracker-api-production-10f9.up.railway.app'

interface ApiErrorBody {
  message?: string
  statusCode?: number
  error?: string
}

async function handleUnauthorized() {
  await authStorage.clear()
  window.location.href = '/login'
}

async function request<TResponse>(endpoint: string, options?: RequestInit): Promise<TResponse> {
  const authToken = await authStorage.getToken()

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

  if (response.status === 403) {
    const errorBody: ApiErrorBody = await response.json().catch(() => ({ message: 'Insufficient permissions' }))
    throw new Error(errorBody.message || 'You don\'t have permission to perform this action')
  }

  if (!response.ok) {
    const errorBody: ApiErrorBody = await response.json().catch(() => ({ message: response.statusText }))
    throw new Error(errorBody.message || `Request failed (${response.status})`)
  }

  return response.json()
}

export const apiClient = {
  get: <TResponse>(endpoint: string) =>
    request<TResponse>(endpoint),

  post: <TResponse, TBody extends Record<string, unknown> = Record<string, unknown>>(endpoint: string, body: TBody) =>
    request<TResponse>(endpoint, { method: 'POST', body: JSON.stringify(body) }),

  put: <TResponse, TBody extends Record<string, unknown> = Record<string, unknown>>(endpoint: string, body: TBody) =>
    request<TResponse>(endpoint, { method: 'PUT', body: JSON.stringify(body) }),

  patch: <TResponse, TBody extends Record<string, unknown> = Record<string, unknown>>(endpoint: string, body?: TBody) =>
    request<TResponse>(endpoint, {
      method: 'PATCH',
      ...(body !== undefined && { body: JSON.stringify(body) }),
    }),

  delete: <TResponse>(endpoint: string) =>
    request<TResponse>(endpoint, { method: 'DELETE' }),
}
