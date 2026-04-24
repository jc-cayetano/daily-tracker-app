import { apiClient } from '@/lib/api-client'
import type { LoginPayload, LoginResponse, User } from '@/types/auth.types'

export const authService = {
  login: (payload: LoginPayload) =>
    apiClient.post<LoginResponse>('/auth/login', payload),

  getMe: () =>
    apiClient.get<User>('/auth/me'),
}
