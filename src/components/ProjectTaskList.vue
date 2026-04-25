<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { toast } from 'vue-sonner'
import { Plus, Play, Archive, Loader2, UserCheck, Activity } from 'lucide-vue-next'
import { projectTaskService } from '@/services/project-task.service'
import { useTimer } from '@/composables/useTimer'
import { usePermissions } from '@/composables/usePermissions'
import { useAuth } from '@/composables/useAuth'
import type { ProjectTask, ProjectMember } from '@/types/project.types'
import { Permission } from '@/types/auth.types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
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
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select'

const props = defineProps<{
  projectId: string
  members: ProjectMember[]
  isClosed: boolean
}>()

const { isActive, taskName: activeTaskName, stopTimer, startTimer } = useTimer()
const { hasPermission } = usePermissions()
const { currentUser } = useAuth()

const otherMembers = computed<ProjectMember[]>(() =>
  props.members.filter((member) => member.userId !== currentUser.value?.id),
)

function isOwnTask(task: ProjectTask): boolean {
  return task.assignee?.id === currentUser.value?.id
}

function canActOnTask(task: ProjectTask): boolean {
  return hasPermission(Permission.TASK_ASSIGN) || isOwnTask(task)
}

const tasks = ref<ProjectTask[]>([])
const isLoading = ref(false)
const isCreating = ref(false)
const showCreateForm = ref(false)
const newTaskName = ref('')
const newTaskAssigneeId = ref('')
const startingTaskId = ref<string | null>(null)
const pendingTask = ref<ProjectTask | null>(null)
const showConflictDialog = ref(false)
const assigningTaskId = ref<string | null>(null)

async function fetchTasks() {
  isLoading.value = true
  try {
    tasks.value = await projectTaskService.list(props.projectId)
  } finally {
    isLoading.value = false
  }
}

async function handleCreateTask() {
  const trimmedName = newTaskName.value.trim()
  if (!trimmedName) {
    toast.warning('Please enter a task name')
    return
  }

  isCreating.value = true
  try {
    const createdTask = await projectTaskService.create(props.projectId, {
      name: trimmedName,
      assigneeId: newTaskAssigneeId.value || undefined,
    })

    tasks.value.unshift(createdTask)
    newTaskName.value = ''
    newTaskAssigneeId.value = ''
    showCreateForm.value = false
    toast.success(`Task "${createdTask.name}" created`)
  } catch (createError) {
    toast.error(createError instanceof Error ? createError.message : 'Failed to create task')
  } finally {
    isCreating.value = false
  }
}

async function handleArchiveTask(task: ProjectTask) {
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
        projectTaskService.archive(props.projectId, task.id).catch(() => {
          tasks.value.splice(taskIndex, 0, task)
          toast.error('Failed to archive task')
        })
      }
    },
    onDismiss: () => {
      if (!undone) {
        projectTaskService.archive(props.projectId, task.id).catch(() => {
          tasks.value.splice(taskIndex, 0, task)
          toast.error('Failed to archive task')
        })
      }
    },
  })
}

async function handleAssignTask(task: ProjectTask, assigneeId: string) {
  assigningTaskId.value = task.id
  try {
    await projectTaskService.assign(props.projectId, task.id, assigneeId)
    const member = props.members.find((memberItem) => memberItem.userId === assigneeId)
    task.assignee = member ? { id: member.userId, username: member.username } : null
    toast.success('Task assigned')
  } catch (assignError) {
    toast.error(assignError instanceof Error ? assignError.message : 'Failed to assign task')
  } finally {
    assigningTaskId.value = null
  }
}

async function handleStartTimer(task: ProjectTask) {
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

async function executeStartTimer(task: ProjectTask) {
  startingTaskId.value = task.id
  try {
    await startTimer(task.id, task.name)
    task.isInProgress = true
    toast.success(`Timer started for "${task.name}"`)
  } catch (startError) {
    toast.error(startError instanceof Error ? startError.message : 'Failed to start timer')
  } finally {
    startingTaskId.value = null
  }
}

function handleCancelCreate() {
  showCreateForm.value = false
  newTaskName.value = ''
  newTaskAssigneeId.value = ''
}

onMounted(fetchTasks)
</script>

<template>
  <div class="space-y-1.5">
    <div class="flex items-center justify-between">
      <h2 class="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Tasks
      </h2>
      <Button
        v-if="!showCreateForm && !isClosed && hasPermission(Permission.TASK_CREATE)"
        variant="outline"
        size="sm"
        @click="showCreateForm = true"
      >
        <Plus />
        Add Task
      </Button>
    </div>

    <!-- Create form -->
    <Card v-if="showCreateForm">
      <CardContent class="px-4 py-3">
        <form class="space-y-3" @submit.prevent="handleCreateTask">
          <div class="space-y-1.5">
            <Label for="task-name" class="text-xs">Task name</Label>
            <Input
              id="task-name"
              v-model="newTaskName"
              placeholder="Enter task name..."
              class="h-8 text-sm"
              autofocus
            />
          </div>
          <div v-if="hasPermission(Permission.TASK_ASSIGN)" class="space-y-1.5">
            <Label for="task-assignee" class="text-xs">Assign to (optional)</Label>
            <NativeSelect id="task-assignee" v-model="newTaskAssigneeId" class="text-sm">
              <NativeSelectOption value="">Self</NativeSelectOption>
              <NativeSelectOption
                v-for="member in otherMembers"
                :key="member.userId"
                :value="member.userId"
              >
                {{ member.username }}
              </NativeSelectOption>
            </NativeSelect>
          </div>
          <div class="flex items-center gap-2">
            <Button type="submit" size="sm" :disabled="isCreating">
              <Loader2 v-if="isCreating" class="animate-spin" />
              {{ isCreating ? 'Creating...' : 'Create' }}
            </Button>
            <Button type="button" variant="outline" size="sm" @click="handleCancelCreate">
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>

    <!-- Loading -->
    <div v-if="isLoading" class="flex justify-center py-6">
      <p class="text-sm text-muted-foreground">Loading tasks...</p>
    </div>

    <!-- Empty state -->
    <div v-else-if="!tasks.length" class="flex flex-col items-center gap-1.5 py-6">
      <p class="text-sm text-muted-foreground">No tasks in this project yet.</p>
    </div>

    <!-- Task list -->
    <div v-else class="space-y-1.5">
      <Card v-for="task in tasks" :key="task.id" class="overflow-hidden">
        <div class="flex items-center justify-between px-4 py-3">
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <p class="truncate text-sm font-medium">{{ task.name }}</p>
              <Badge
                v-if="task.isInProgress"
                variant="default"
                class="gap-1 text-xs"
              >
                <Activity class="size-3" />
                In Progress
              </Badge>
            </div>
            <div class="flex items-center gap-2 text-xs text-muted-foreground">
              <span v-if="task.assignee" class="flex items-center gap-1">
                <UserCheck class="size-3" />
                {{ task.assignee.username }}
              </span>
              <span v-if="task.sessionCount">
                {{ task.sessionCount }} session{{ task.sessionCount !== 1 ? 's' : '' }}
              </span>
            </div>
          </div>

          <div v-if="!isClosed" class="flex shrink-0 items-center gap-0.5">
            <!-- Assign (PM only) -->
            <NativeSelect
              v-if="hasPermission(Permission.TASK_ASSIGN) && !task.isInProgress && !task.sessionCount"
              :model-value="task.assignee?.id ?? ''"
              class="w-28 text-xs"
              :disabled="assigningTaskId === task.id"
              @update:model-value="(value: string) => handleAssignTask(task, value)"
            >
              <NativeSelectOption value="" disabled>Assign...</NativeSelectOption>
              <NativeSelectOption
                v-for="member in members"
                :key="member.userId"
                :value="member.userId"
              >
                {{ member.username }}
              </NativeSelectOption>
            </NativeSelect>

            <!-- Start timer -->
            <Button
              v-if="hasPermission(Permission.TIME_LOG_CREATE) && isOwnTask(task)"
              variant="ghost"
              size="icon-sm"
              :disabled="startingTaskId === task.id"
              @click="handleStartTimer(task)"
            >
              <Loader2 v-if="startingTaskId === task.id" class="animate-spin" />
              <Play v-else />
            </Button>

            <!-- Archive -->
            <Button
              v-if="hasPermission(Permission.TASK_ARCHIVE) && canActOnTask(task)"
              variant="ghost"
              size="icon-sm"
              @click="handleArchiveTask(task)"
            >
              <Archive />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  </div>

  <!-- Timer conflict dialog -->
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
        <AlertDialogCancel @click="showConflictDialog = false; pendingTask = null">Cancel</AlertDialogCancel>
        <AlertDialogAction @click="handleStopAndStart">Stop &amp; Start New</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
