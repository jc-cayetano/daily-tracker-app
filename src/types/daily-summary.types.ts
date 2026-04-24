export interface DailySummarySession {
  id: string
  startedAt: string
  stoppedAt: string
  duration: number
  description: string | null
}

export interface DailySummaryTask {
  id: string
  name: string
  totalHours: number
  sessions: DailySummarySession[]
}

export interface DailySummaryProject {
  id: string | null
  name: string | null
  totalHours: number
  tasks: DailySummaryTask[]
}

export interface DailySummary {
  date: string
  totalHours: number
  projectCount: number
  projects: DailySummaryProject[]
}
