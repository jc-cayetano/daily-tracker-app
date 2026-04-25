<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { toast } from 'vue-sonner'
import { Pause, Play, Square, Loader2 } from 'lucide-vue-next'
import { useTimer } from '@/composables/useTimer'
import { useTimerOverlay, type TimerEventPayload } from '@/composables/useTimerOverlay'
import { usePermissions } from '@/composables/usePermissions'
import { Permission } from '@/types/auth.types'
import { Button } from '@/components/ui/button'
import SessionReflectionDialog from '@/components/SessionReflectionDialog.vue'
import type { ActiveTimeLog } from '@/types/time-log.types'

const {
  isActive,
  isRunning,
  isPaused,
  taskName,
  formattedElapsed,
  activeTimeLog,
  pauseTimer,
  resumeTimer,
  stopTimer,
} = useTimer()

const { openOverlay, closeOverlay, emitTimerEvent, onTimerEvent } = useTimerOverlay()
const { hasPermission } = usePermissions()

const isPausingOrResuming = ref(false)
const isStopping = ref(false)
const showReflectionDialog = ref(false)
const completedTimeLog = ref<ActiveTimeLog | null>(null)

let unlistenTimerEvent: (() => void) | null = null
let syncInterval: ReturnType<typeof setInterval> | null = null

function startSyncingOverlay() {
  stopSyncingOverlay()
  syncInterval = setInterval(() => {
    if (isActive.value) {
      emitTimerEvent({
        action: 'sync',
        taskName: taskName.value,
        elapsed: formattedElapsed.value,
        status: isRunning.value ? 'running' : 'paused',
      })
    }
  }, 500)
}

function stopSyncingOverlay() {
  if (syncInterval) {
    clearInterval(syncInterval)
    syncInterval = null
  }
}

async function handlePauseResume() {
  isPausingOrResuming.value = true
  try {
    if (isRunning.value) {
      await pauseTimer()
    } else {
      await resumeTimer()
    }
  } catch (timerError) {
    toast.error(timerError instanceof Error ? timerError.message : 'Timer action failed')
  } finally {
    isPausingOrResuming.value = false
  }
}

async function handleStop() {
  isStopping.value = true
  try {
    const stoppedTimeLog = await stopTimer()
    await closeOverlay()
    stopSyncingOverlay()
    if (stoppedTimeLog) {
      completedTimeLog.value = stoppedTimeLog
      showReflectionDialog.value = true
    }
  } catch (stopError) {
    toast.error(stopError instanceof Error ? stopError.message : 'Failed to stop timer')
  } finally {
    isStopping.value = false
  }
}

function handleReflectionClose() {
  showReflectionDialog.value = false
  completedTimeLog.value = null
}

function handleOverlayEvent(payload: TimerEventPayload) {
  if (payload.action === 'pause') handlePauseResume()
  if (payload.action === 'resume') handlePauseResume()
  if (payload.action === 'stop') handleStop()
}

watch(isActive, async (active) => {
  if (active) {
    await openOverlay()
    startSyncingOverlay()
  } else {
    await closeOverlay()
    stopSyncingOverlay()
  }
})

onMounted(async () => {
  const unlisten = await onTimerEvent(handleOverlayEvent)
  unlistenTimerEvent = unlisten

  if (isActive.value) {
    await openOverlay()
    startSyncingOverlay()
  }
})

onUnmounted(() => {
  unlistenTimerEvent?.()
  stopSyncingOverlay()
})
</script>

<template>
  <div
    v-if="isActive"
    class="flex items-center justify-between border-b bg-muted/50 px-4 py-2"
  >
    <div class="flex items-center gap-3">
      <span class="relative flex size-2">
        <span
          v-if="isRunning"
          class="absolute inline-flex size-full animate-ping rounded-full bg-green-400 opacity-75"
        />
        <span
          class="relative inline-flex size-2 rounded-full"
          :class="isRunning ? 'bg-green-500' : 'bg-yellow-500'"
        />
      </span>
      <span class="text-sm font-medium">{{ taskName }}</span>
      <span class="font-mono text-sm text-muted-foreground">{{ formattedElapsed }}</span>
      <span
        v-if="isPaused"
        class="rounded bg-yellow-100 px-1.5 py-0.5 text-xs font-medium text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300"
      >
        Paused
      </span>
    </div>

    <div class="flex items-center gap-1">
      <Button
        v-if="hasPermission(Permission.TIME_LOG_MANAGE)"
        variant="ghost"
        size="icon-sm"
        :disabled="isPausingOrResuming"
        @click="handlePauseResume"
      >
        <Loader2 v-if="isPausingOrResuming" class="animate-spin" />
        <Play v-else-if="isPaused" />
        <Pause v-else />
      </Button>
      <Button
        v-if="hasPermission(Permission.TIME_LOG_MANAGE)"
        variant="ghost"
        size="icon-sm"
        :disabled="isStopping"
        @click="handleStop"
      >
        <Loader2 v-if="isStopping" class="animate-spin" />
        <Square v-else />
      </Button>
    </div>
  </div>

  <SessionReflectionDialog
    v-if="completedTimeLog"
    :open="showReflectionDialog"
    :time-log-id="completedTimeLog.id"
    :task-name="completedTimeLog.task?.name ?? ''"
    :duration="completedTimeLog.duration ?? 0"
    @close="handleReflectionClose"
  />
</template>
