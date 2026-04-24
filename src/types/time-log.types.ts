import type { Task } from './task.types'

export type TimeLogStatus = 'running' | 'paused' | 'completed'

export interface TimeLog {
  id: string
  taskId?: string
  status: TimeLogStatus
  startedAt: string
  pausedAt: string | null
  resumedAt: string | null
  stoppedAt: string | null
  duration: number | null
  description: string | null
}

export interface ActiveTimeLog extends TimeLog {
  task: Task
}

export interface StartTimeLogPayload {
  taskId: string
}

export interface UpdateDescriptionPayload {
  description: string
}
