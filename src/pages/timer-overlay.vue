<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { Pause, Play, Square } from 'lucide-vue-next'
import { useTimerOverlay, type TimerEventPayload } from '@/composables/useTimerOverlay'
import { Button } from '@/components/ui/button'

const { emitTimerEvent, onTimerEvent } = useTimerOverlay()

const taskName = ref('')
const elapsed = ref('00:00:00')
const status = ref<'running' | 'paused'>('running')

let unlistenTimerEvent: (() => void) | null = null

function handleTimerEvent(payload: TimerEventPayload) {
  if (payload.action === 'sync') {
    taskName.value = payload.taskName
    elapsed.value = payload.elapsed
    status.value = payload.status
  }
  if (payload.action === 'closed') {
    window.close()
  }
}

function handlePauseResume() {
  emitTimerEvent({ action: status.value === 'running' ? 'pause' : 'resume' })
}

function handleStop() {
  emitTimerEvent({ action: 'stop' })
}

async function handleDrag() {
  await getCurrentWindow().startDragging()
}

onMounted(async () => {
  document.documentElement.style.background = 'transparent'
  document.body.style.background = 'transparent'

  const unlisten = await onTimerEvent(handleTimerEvent)
  unlistenTimerEvent = unlisten
})

onUnmounted(() => {
  unlistenTimerEvent?.()
})
</script>

<template>
  <div class="flex h-screen select-none overflow-hidden rounded-lg border bg-background/80 shadow-lg backdrop-blur-md">
    <!-- Drag zone -->
    <div
      class="flex flex-1 cursor-grab items-center gap-3 overflow-hidden px-4 active:cursor-grabbing"
      @mousedown="handleDrag"
    >
      <!-- Drag indicator dots -->
      <div class="flex shrink-0 flex-col gap-0.5 opacity-30">
        <div class="flex gap-0.5">
          <span class="size-0.5 rounded-full bg-foreground" />
          <span class="size-0.5 rounded-full bg-foreground" />
        </div>
        <div class="flex gap-0.5">
          <span class="size-0.5 rounded-full bg-foreground" />
          <span class="size-0.5 rounded-full bg-foreground" />
        </div>
        <div class="flex gap-0.5">
          <span class="size-0.5 rounded-full bg-foreground" />
          <span class="size-0.5 rounded-full bg-foreground" />
        </div>
      </div>
      <span class="relative flex size-2 shrink-0">
        <span
          v-if="status === 'running'"
          class="absolute inline-flex size-full animate-ping rounded-full bg-green-400 opacity-75"
        />
        <span
          class="relative inline-flex size-2 rounded-full"
          :class="status === 'running' ? 'bg-green-500' : 'bg-yellow-500'"
        />
      </span>
      <div class="min-w-0">
        <p class="truncate text-xs font-medium">{{ taskName }}</p>
        <p class="font-mono text-sm leading-tight text-muted-foreground">{{ elapsed }}</p>
      </div>
    </div>

    <!-- Interactive zone -->
    <div class="flex shrink-0 items-center gap-1 border-l px-2">
      <Button variant="ghost" size="icon-sm" @click="handlePauseResume">
        <Play v-if="status === 'paused'" />
        <Pause v-else />
      </Button>
      <Button variant="ghost" size="icon-sm" @click="handleStop">
        <Square />
      </Button>
    </div>
  </div>
</template>
