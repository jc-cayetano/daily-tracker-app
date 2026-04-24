import { apiClient } from '@/lib/api-client'
import type { ProjectDashboard } from '@/types/project.types'

export const projectDashboardService = {
  get: (projectId: string, from?: string, to?: string) => {
    const params = new URLSearchParams()
    if (from) params.set('from', from)
    if (to) params.set('to', to)
    const query = params.toString() ? `?${params.toString()}` : ''
    return apiClient.get<ProjectDashboard>(`/projects/${projectId}/dashboard${query}`)
  },
}
