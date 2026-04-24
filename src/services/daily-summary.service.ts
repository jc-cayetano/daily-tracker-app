import { apiClient } from '@/lib/api-client'
import type { DailySummary } from '@/types/daily-summary.types'

export const dailySummaryService = {
  get: (date: string) =>
    apiClient.get<DailySummary>(`/daily-summary?date=${date}`),
}
