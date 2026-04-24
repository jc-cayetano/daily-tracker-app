import { apiClient } from '@/lib/api-client'
import type { ProjectTask, CreateProjectTaskPayload } from '@/types/project.types'

export const projectTaskService = {
  list: (projectId: string) =>
    apiClient.get<ProjectTask[]>(`/projects/${projectId}/tasks`),

  create: (projectId: string, payload: CreateProjectTaskPayload) =>
    apiClient.post<ProjectTask>(`/projects/${projectId}/tasks`, payload),

  assign: (projectId: string, taskId: string, assigneeId: string) =>
    apiClient.patch<{ id: string; assigneeId: string }>(`/projects/${projectId}/tasks/${taskId}/assign`, { assigneeId }),

  archive: (projectId: string, taskId: string) =>
    apiClient.patch<{ id: string; status: string }>(`/projects/${projectId}/tasks/${taskId}/archive`),
}
