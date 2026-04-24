import { apiClient } from '@/lib/api-client'
import type { TimeLog, ActiveTimeLog, StartTimeLogPayload, UpdateDescriptionPayload } from '@/types/time-log.types'

export const timeLogService = {
  start: (payload: StartTimeLogPayload) =>
    apiClient.post<TimeLog>('/time-logs', payload),

  pause: (timeLogId: string) =>
    apiClient.patch<TimeLog>(`/time-logs/${timeLogId}/pause`),

  resume: (timeLogId: string) =>
    apiClient.patch<TimeLog>(`/time-logs/${timeLogId}/resume`),

  stop: (timeLogId: string) =>
    apiClient.patch<TimeLog>(`/time-logs/${timeLogId}/stop`),

  getActive: () =>
    apiClient.get<ActiveTimeLog | null>('/time-logs/active'),

  updateDescription: (timeLogId: string, payload: UpdateDescriptionPayload) =>
    apiClient.patch<TimeLog>(`/time-logs/${timeLogId}`, payload),
}
