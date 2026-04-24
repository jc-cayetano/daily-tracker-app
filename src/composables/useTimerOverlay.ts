import { WebviewWindow } from '@tauri-apps/api/webviewWindow'
import { emit, listen } from '@tauri-apps/api/event'

const OVERLAY_LABEL = 'timer-overlay'

export type TimerEventPayload = {
  action: 'pause' | 'resume' | 'stop'
} | {
  action: 'sync'
  taskName: string
  elapsed: string
  status: 'running' | 'paused'
} | {
  action: 'closed'
}

export function useTimerOverlay() {
  async function openOverlay() {
    const existing = await WebviewWindow.getByLabel(OVERLAY_LABEL)
    if (existing) {
      await existing.setFocus()
      return
    }

    new WebviewWindow(OVERLAY_LABEL, {
      url: '/timer-overlay',
      title: 'Timer',
      width: 300,
      height: 64,
      alwaysOnTop: true,
      decorations: false,
      transparent: true,
      resizable: false,
      skipTaskbar: true,
    })
  }

  async function closeOverlay() {
    const existing = await WebviewWindow.getByLabel(OVERLAY_LABEL)
    if (existing) {
      await existing.close()
    }
  }

  async function emitTimerEvent(payload: TimerEventPayload) {
    await emit('timer-event', payload)
  }

  async function onTimerEvent(handler: (payload: TimerEventPayload) => void) {
    return listen<TimerEventPayload>('timer-event', (event) => {
      handler(event.payload)
    })
  }

  return {
    openOverlay,
    closeOverlay,
    emitTimerEvent,
    onTimerEvent,
  }
}
