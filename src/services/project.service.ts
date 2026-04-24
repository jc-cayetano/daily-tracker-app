import { apiClient } from '@/lib/api-client'
import type {
  Project,
  ProjectListItem,
  ProjectDetail,
  CreateProjectPayload,
} from '@/types/project.types'

export const projectService = {
  list: () =>
    apiClient.get<ProjectListItem[]>('/projects'),

  getById: (projectId: string) =>
    apiClient.get<ProjectDetail>(`/projects/${projectId}`),

  create: (payload: CreateProjectPayload) =>
    apiClient.post<Project>('/projects', payload),

  close: (projectId: string) =>
    apiClient.patch<{ id: string; status: string }>(`/projects/${projectId}/close`),

  reopen: (projectId: string) =>
    apiClient.patch<{ id: string; status: string }>(`/projects/${projectId}/reopen`),
}
