import { apiClient } from '@/lib/api-client'
import type { ProjectMember, LeaveRequest, UserSearchResult } from '@/types/project.types'

export const teamService = {
  listMembers: (projectId: string) =>
    apiClient.get<ProjectMember[]>(`/projects/${projectId}/members`),

  addMember: (projectId: string, userId: string) =>
    apiClient.post<ProjectMember>(`/projects/${projectId}/members`, { userId }),

  removeMember: (projectId: string, userId: string) =>
    apiClient.delete<void>(`/projects/${projectId}/members/${userId}`),

  requestLeave: (projectId: string) =>
    apiClient.post<LeaveRequest>(`/projects/${projectId}/leave-requests`, {}),

  listLeaveRequests: (projectId: string) =>
    apiClient.get<LeaveRequest[]>(`/projects/${projectId}/leave-requests`),

  handleLeaveRequest: (projectId: string, requestId: string, status: 'approved' | 'rejected') =>
    apiClient.patch<{ id: string; status: string }>(`/projects/${projectId}/leave-requests/${requestId}`, { status }),

  searchUsers: (query: string) =>
    apiClient.get<UserSearchResult[]>(`/users?search=${encodeURIComponent(query)}`),
}
