import { apiClient } from '@/lib/api-client'
import type { Task, CreateTaskPayload } from '@/types/task.types'

export const taskService = {
  list: (status?: 'active' | 'archived') => {
    const query = status ? `?status=${status}` : ''
    return apiClient.get<Task[]>(`/tasks${query}`)
  },

  create: (payload: CreateTaskPayload) =>
    apiClient.post<Task>('/tasks', payload),

  archive: (taskId: string) =>
    apiClient.patch<Task>(`/tasks/${taskId}/archive`),

  restore: (taskId: string) =>
    apiClient.patch<Task>(`/tasks/${taskId}/restore`),
}
