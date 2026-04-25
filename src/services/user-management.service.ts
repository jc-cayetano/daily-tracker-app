import { apiClient } from '@/lib/api-client'
import type { UserDetail, CreateUserPayload, UpdateUserPayload } from '@/types/user.types'

export const userManagementService = {
  list: () =>
    apiClient.get<UserDetail[]>('/users'),

  getById: (userId: string) =>
    apiClient.get<UserDetail>(`/users/${userId}`),

  create: (payload: CreateUserPayload) =>
    apiClient.post<UserDetail>('/users', payload),

  update: (userId: string, payload: UpdateUserPayload) =>
    apiClient.patch<UserDetail>(`/users/${userId}`, payload),

  delete: (userId: string) =>
    apiClient.delete<void>(`/users/${userId}`),
}
