import { ref, computed, onUnmounted } from 'vue'
import { timeLogService } from '@/services/time-log.service'
import { onAppReset } from '@/lib/app-reset'
import type { ActiveTimeLog } from '@/types/time-log.types'

const activeTimeLog = ref<ActiveTimeLog | null>(null)
const elapsedSeconds = ref(0)
let tickInterval: ReturnType<typeof setInterval> | null = null

function startTicking() {
  stopTicking()
  tickInterval = setInterval(() => {
    if (activeTimeLog.value?.status === 'running') {
      elapsedSeconds.value++
    }
  }, 1000)
}

function stopTicking() {
  if (tickInterval) {
    clearInterval(tickInterval)
    tickInterval = null
  }
}

function calculateElapsedSeconds(timeLog: ActiveTimeLog): number {
  const startedAt = new Date(timeLog.startedAt).getTime()
  const now = Date.now()

  if (timeLog.status === 'paused' && timeLog.pausedAt) {
    const pausedAt = new Date(timeLog.pausedAt).getTime()
    return Math.floor((pausedAt - startedAt) / 1000)
  }

  let totalElapsed = now - startedAt

  if (timeLog.pausedAt && timeLog.resumedAt) {
    const pausedAt = new Date(timeLog.pausedAt).getTime()
    const resumedAt = new Date(timeLog.resumedAt).getTime()
    totalElapsed -= (resumedAt - pausedAt)
  }

  return Math.floor(totalElapsed / 1000)
}

export function useTimer() {
  const isRunning = computed(() => activeTimeLog.value?.status === 'running')
  const isPaused = computed(() => activeTimeLog.value?.status === 'paused')
  const isActive = computed(() => isRunning.value || isPaused.value)
  const taskName = computed(() => activeTimeLog.value?.task?.name ?? '')

  const formattedElapsed = computed(() => {
    const hours = Math.floor(elapsedSeconds.value / 3600)
    const minutes = Math.floor((elapsedSeconds.value % 3600) / 60)
    const seconds = elapsedSeconds.value % 60
    const pad = (value: number) => value.toString().padStart(2, '0')
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
  })

  async function fetchActiveTimer() {
    const currentTimeLog = await timeLogService.getActive()
    if (currentTimeLog) {
      activeTimeLog.value = currentTimeLog
      elapsedSeconds.value = calculateElapsedSeconds(currentTimeLog)
      startTicking()
    }
  }

  async function startTimer(taskId: string, taskNameValue: string) {
    const timeLog = await timeLogService.start({ taskId })
    activeTimeLog.value = {
      ...timeLog,
      task: { id: taskId, name: taskNameValue, status: 'active', createdAt: '' },
    }
    elapsedSeconds.value = 0
    startTicking()
  }

  async function pauseTimer() {
    if (!activeTimeLog.value) return
    const updatedTimeLog = await timeLogService.pause(activeTimeLog.value.id)
    activeTimeLog.value = { ...activeTimeLog.value, ...updatedTimeLog }
  }

  async function resumeTimer() {
    if (!activeTimeLog.value) return
    const updatedTimeLog = await timeLogService.resume(activeTimeLog.value.id)
    activeTimeLog.value = { ...activeTimeLog.value, ...updatedTimeLog }
    startTicking()
  }

  async function stopTimer(): Promise<ActiveTimeLog | null> {
    if (!activeTimeLog.value) return null
    const stoppedTimeLog = await timeLogService.stop(activeTimeLog.value.id)
    const completedTimeLog = { ...activeTimeLog.value, ...stoppedTimeLog }
    activeTimeLog.value = null
    elapsedSeconds.value = 0
    stopTicking()
    return completedTimeLog
  }

  function clearTimer(): void {
    activeTimeLog.value = null
    elapsedSeconds.value = 0
    stopTicking()
  }

  onAppReset(clearTimer)

  onUnmounted(() => {
    // Only stop the interval for cleanup, don't clear state (it's shared)
  })

  return {
    activeTimeLog,
    elapsedSeconds,
    isRunning,
    isPaused,
    isActive,
    taskName,
    formattedElapsed,
    fetchActiveTimer,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
    clearTimer,
  }
}
