<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { toast } from 'vue-sonner'
import { Plus, Play, Archive, ArchiveRestore, Loader2, ChevronDown, ChevronUp } from 'lucide-vue-next'
import { taskService } from '@/services/task.service'
import { dailySummaryService } from '@/services/daily-summary.service'
import { useTimer } from '@/composables/useTimer'
import { usePermissions } from '@/composables/usePermissions'
import type { Task } from '@/types/task.types'
import type { DailySummarySession } from '@/types/daily-summary.types'
import { Permission } from '@/types/auth.types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

const { isActive, taskName: activeTaskName, stopTimer, startTimer } = useTimer()
const { hasPermission } = usePermissions()

const tasks = ref<Task[]>([])
const taskSessions = ref<Record<string, DailySummarySession[]>>({})
const expandedTasks = ref<Set<string>>(new Set())
const isLoading = ref(false)
const isCreating = ref(false)
const showCreateForm = ref(false)
const newTaskName = ref('')
const startingTaskId = ref<string | null>(null)
const pendingTask = ref<Task | null>(null)
const showConflictDialog = ref(false)
const viewMode = ref<'active' | 'archived'>('active')
const restoringTaskId = ref<string | null>(null)

const isActiveView = computed(() => viewMode.value === 'active')

function getTodayDate(): string {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatTime(isoString: string): string {
  return new Date(isoString).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

function toggleTask(taskId: string) {
  if (expandedTasks.value.has(taskId)) {
    expandedTasks.value.delete(taskId)
  } else {
    expandedTasks.value.add(taskId)
  }
}

async function fetchTasks() {
  isLoading.value = true
  try {
    const [taskList, todaySummary] = await Promise.all([
      taskService.list(viewMode.value),
      isActiveView.value ? dailySummaryService.get(getTodayDate()) : Promise.resolve(null),
    ])
    tasks.value = taskList

    const sessionsMap: Record<string, DailySummarySession[]> = {}
    if (todaySummary) {
      for (const project of todaySummary.projects) {
        for (const summaryTask of project.tasks) {
          sessionsMap[summaryTask.id] = summaryTask.sessions
        }
      }
    }
    taskSessions.value = sessionsMap
  } finally {
    isLoading.value = false
  }
}

async function switchView(mode: 'active' | 'archived') {
  viewMode.value = mode
  expandedTasks.value.clear()
  await fetchTasks()
}

async function handleCreateTask() {
  const trimmedName = newTaskName.value.trim()
  if (!trimmedName) {
    toast.warning('Please enter a task name')
    return
  }

  isCreating.value = true
  try {
    const createdTask = await taskService.create({ name: trimmedName })
    tasks.value.unshift(createdTask)
    newTaskName.value = ''
    showCreateForm.value = false
    toast.success(`Task "${createdTask.name}" created`)
  } catch (createError) {
    toast.error(createError instanceof Error ? createError.message : 'Failed to create task')
  } finally {
    isCreating.value = false
  }
}

async function handleArchiveTask(task: Task) {
  const taskIndex = tasks.value.findIndex((currentTask) => currentTask.id === task.id)
  tasks.value.splice(taskIndex, 1)

  let undone = false

  toast.info(`"${task.name}" archived`, {
    action: {
      label: 'Undo',
      onClick: () => {
        undone = true
        tasks.value.splice(taskIndex, 0, task)
      },
    },
    onAutoClose: () => {
      if (!undone) {
        taskService.archive(task.id).catch(() => {
          tasks.value.splice(taskIndex, 0, task)
          toast.error('Failed to archive task')
        })
      }
    },
    onDismiss: () => {
      if (!undone) {
        taskService.archive(task.id).catch(() => {
          tasks.value.splice(taskIndex, 0, task)
          toast.error('Failed to archive task')
        })
      }
    },
  })
}

async function handleRestoreTask(task: Task) {
  restoringTaskId.value = task.id
  try {
    await taskService.restore(task.id)
    tasks.value = tasks.value.filter((currentTask) => currentTask.id !== task.id)
    toast.success(`"${task.name}" restored`)
  } catch (restoreError) {
    toast.error(restoreError instanceof Error ? restoreError.message : 'Failed to restore task')
  } finally {
    restoringTaskId.value = null
  }
}

async function handleStartTimer(task: Task) {
  if (isActive.value) {
    pendingTask.value = task
    showConflictDialog.value = true
    return
  }

  await executeStartTimer(task)
}

async function handleStopAndStart() {
  showConflictDialog.value = false
  try {
    await stopTimer()
    if (pendingTask.value) {
      await executeStartTimer(pendingTask.value)
    }
  } catch (timerError) {
    toast.error(timerError instanceof Error ? timerError.message : 'Failed to switch timer')
  } finally {
    pendingTask.value = null
  }
}

function handleCancelConflict() {
  showConflictDialog.value = false
  pendingTask.value = null
}

async function executeStartTimer(task: Task) {
  startingTaskId.value = task.id
  try {
    await startTimer(task.id, task.name)
    toast.success(`Timer started for "${task.name}"`)
  } catch (startError) {
    toast.error(startError instanceof Error ? startError.message : 'Failed to start timer')
  } finally {
    startingTaskId.value = null
  }
}

onMounted(fetchTasks)
</script>

<template>
  <div class="space-y-3">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-3">
        <h1 class="text-lg font-semibold">Tasks</h1>
        <div class="flex rounded-md border text-xs">
          <button
            class="px-3 py-1 transition-colors"
            :class="isActiveView ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'"
            @click="switchView('active')"
          >
            Active
          </button>
          <button
            class="px-3 py-1 transition-colors"
            :class="!isActiveView ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'"
            @click="switchView('archived')"
          >
            Archived
          </button>
        </div>
      </div>
      <Button v-if="!showCreateForm && isActiveView && hasPermission(Permission.TASK_CREATE)" size="sm" @click="showCreateForm = true">
        <Plus />
        Create Task
      </Button>
    </div>

    <!-- Create form -->
    <Card v-if="showCreateForm">
      <CardContent class="px-4 py-3">
        <form class="flex items-center gap-2" @submit.prevent="handleCreateTask">
          <Input
            v-model="newTaskName"
            placeholder="Enter task name..."
            class="h-8 text-sm"
            autofocus
          />
          <Button type="submit" size="sm" :disabled="isCreating">
            <Loader2 v-if="isCreating" class="animate-spin" />
            {{ isCreating ? 'Creating...' : 'Create' }}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            @click="showCreateForm = false; newTaskName = ''"
          >
            Cancel
          </Button>
        </form>
      </CardContent>
    </Card>

    <!-- Loading -->
    <div v-if="isLoading" class="flex justify-center py-10">
      <p class="text-sm text-muted-foreground">Loading tasks...</p>
    </div>

    <!-- Empty state -->
    <div v-else-if="!tasks.length" class="flex flex-col items-center gap-1.5 py-10">
      <p class="text-sm text-muted-foreground">
        {{ isActiveView ? 'No tasks yet.' : 'No archived tasks.' }}
      </p>
      <p v-if="isActiveView" class="text-xs text-muted-foreground">
        Create a task to start tracking your time.
      </p>
    </div>

    <!-- Task list -->
    <div v-else class="space-y-1.5">
      <Card v-for="task in tasks" :key="task.id" class="overflow-hidden">
        <div class="flex items-center justify-between px-4 py-3">
          <div class="flex items-center gap-2 overflow-hidden">
            <button
              v-if="isActiveView && taskSessions[task.id]?.length"
              class="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
              @click="toggleTask(task.id)"
            >
              <ChevronUp v-if="expandedTasks.has(task.id)" class="size-3.5" />
              <ChevronDown v-else class="size-3.5" />
            </button>
            <div class="min-w-0">
              <p class="truncate text-sm font-medium">{{ task.name }}</p>
              <p v-if="isActiveView && taskSessions[task.id]?.length" class="text-xs text-muted-foreground">
                {{ taskSessions[task.id].length }} session{{ taskSessions[task.id].length !== 1 ? 's' : '' }} today
              </p>
            </div>
          </div>
          <div class="flex shrink-0 items-center gap-0.5">
            <!-- Active view actions -->
            <template v-if="isActiveView">
              <Button
                v-if="hasPermission(Permission.TIME_LOG_CREATE)"
                variant="ghost"
                size="icon-sm"
                :disabled="startingTaskId === task.id"
                @click="handleStartTimer(task)"
              >
                <Loader2 v-if="startingTaskId === task.id" class="animate-spin" />
                <Play v-else />
              </Button>
              <Button
                v-if="hasPermission(Permission.TASK_ARCHIVE)"
                variant="ghost"
                size="icon-sm"
                @click="handleArchiveTask(task)"
              >
                <Archive />
              </Button>
            </template>

            <!-- Archived view: restore -->
            <Button
              v-else-if="hasPermission(Permission.TASK_RESTORE)"
              variant="ghost"
              size="sm"
              :disabled="restoringTaskId === task.id"
              @click="handleRestoreTask(task)"
            >
              <Loader2 v-if="restoringTaskId === task.id" class="animate-spin" />
              <ArchiveRestore v-else />
              Restore
            </Button>
          </div>
        </div>

        <CardContent
          v-if="isActiveView && expandedTasks.has(task.id) && taskSessions[task.id]?.length"
          class="border-t px-4 py-3"
        >
          <div class="space-y-1.5">
            <div
              v-for="session in taskSessions[task.id]"
              :key="session.id"
              class="rounded bg-muted/40 px-3 py-2 text-xs"
            >
              <div class="flex items-center justify-between">
                <span class="font-medium">
                  {{ formatTime(session.startedAt) }} — {{ formatTime(session.stoppedAt) }}
                </span>
                <span class="text-muted-foreground">{{ formatDuration(session.duration) }}</span>
              </div>
              <p v-if="session.description" class="mt-0.5 text-muted-foreground">
                {{ session.description }}
              </p>
              <p v-else class="mt-0.5 italic text-muted-foreground">No description</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  </div>

  <AlertDialog :open="showConflictDialog">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Timer already running</AlertDialogTitle>
        <AlertDialogDescription>
          You have an active timer on "{{ activeTaskName }}".
          Do you want to stop it and start a new timer on "{{ pendingTask?.name }}"?
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel @click="handleCancelConflict">Cancel</AlertDialogCancel>
        <AlertDialogAction @click="handleStopAndStart">Stop &amp; Start New</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
