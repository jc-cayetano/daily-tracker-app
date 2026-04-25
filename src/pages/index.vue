<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { toast } from 'vue-sonner'
import { ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Clock, FolderOpen, Pencil, Check, X } from 'lucide-vue-next'
import { dailySummaryService } from '@/services/daily-summary.service'
import { timeLogService } from '@/services/time-log.service'
import { usePermissions } from '@/composables/usePermissions'
import type { DailySummary } from '@/types/daily-summary.types'
import { Permission } from '@/types/auth.types'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

const dailySummary = ref<DailySummary | null>(null)
const isLoading = ref(false)
const selectedDate = ref(formatDate(new Date()))
const expandedTasks = ref<Set<string>>(new Set())
const editingSessionId = ref<string | null>(null)
const editingDescription = ref('')
const { hasPermission } = usePermissions()

const canViewDailySummary = computed(() => hasPermission(Permission.DAILY_SUMMARY_READ))

const isToday = computed(() => selectedDate.value === formatDate(new Date()))

const hasActivity = computed(() =>
  dailySummary.value?.projects.some((project) => project.tasks.length > 0),
)

function formatDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDisplayDate(dateString: string): string {
  return new Date(dateString + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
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

function navigateDay(direction: number) {
  const date = new Date(selectedDate.value + 'T00:00:00')
  date.setDate(date.getDate() + direction)
  selectedDate.value = formatDate(date)
}

function toggleTask(taskId: string) {
  if (expandedTasks.value.has(taskId)) {
    expandedTasks.value.delete(taskId)
  } else {
    expandedTasks.value.add(taskId)
  }
}

function startEditingDescription(sessionId: string, currentDescription: string | null) {
  editingSessionId.value = sessionId
  editingDescription.value = currentDescription ?? ''
}

function cancelEditingDescription() {
  editingSessionId.value = null
  editingDescription.value = ''
}

async function saveDescription(sessionId: string) {
  const trimmedDescription = editingDescription.value.trim()
  if (!trimmedDescription) {
    toast.warning('Please enter a description')
    return
  }

  try {
    await timeLogService.updateDescription(sessionId, { description: trimmedDescription })

    if (dailySummary.value) {
      for (const project of dailySummary.value.projects) {
        for (const task of project.tasks) {
          const session = task.sessions.find((sessionItem) => sessionItem.id === sessionId)
          if (session) {
            session.description = trimmedDescription
            break
          }
        }
      }
    }

    toast.success('Description updated')
    editingSessionId.value = null
    editingDescription.value = ''
  } catch (saveError) {
    toast.error(saveError instanceof Error ? saveError.message : 'Failed to update description')
  }
}

async function fetchSummary() {
  isLoading.value = true
  try {
    dailySummary.value = await dailySummaryService.get(selectedDate.value)
  } finally {
    isLoading.value = false
  }
}

watch(selectedDate, fetchSummary)
onMounted(() => {
  if (canViewDailySummary.value) fetchSummary()
})
</script>

<template>
  <div class="space-y-3">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-lg font-semibold">Dashboard</h1>
        <div v-if="canViewDailySummary && dailySummary" class="flex items-center gap-3 text-sm text-muted-foreground">
          <span class="flex items-center gap-1.5">
            <Clock class="size-3.5" />
            {{ dailySummary.totalHours.toFixed(1) }} hrs
          </span>
          <span class="flex items-center gap-1.5">
            <FolderOpen class="size-3.5" />
            {{ dailySummary.projectCount }} project{{ dailySummary.projectCount !== 1 ? 's' : '' }}
          </span>
        </div>
      </div>
      <div v-if="canViewDailySummary" class="flex items-center gap-1.5">
        <Button variant="outline" size="icon-sm" @click="navigateDay(-1)">
          <ChevronLeft />
        </Button>
        <span class="min-w-36 text-center text-xs font-medium">
          {{ formatDisplayDate(selectedDate) }}
        </span>
        <Button variant="outline" size="icon-sm" :disabled="isToday" @click="navigateDay(1)">
          <ChevronRight />
        </Button>
      </div>
    </div>

    <!-- Admin landing -->
    <div v-if="!canViewDailySummary" class="flex flex-col items-center gap-3 py-10">
      <p class="text-sm text-muted-foreground">Welcome, Admin.</p>
      <div class="flex gap-2">
        <router-link v-if="hasPermission(Permission.USER_MANAGE)" to="/users">
          <Button variant="outline" size="sm">Manage Users</Button>
        </router-link>
        <router-link v-if="hasPermission(Permission.PROJECT_READ)" to="/projects">
          <Button variant="outline" size="sm">View Projects</Button>
        </router-link>
      </div>
    </div>

    <!-- Loading -->
    <div v-else-if="isLoading" class="flex justify-center py-10">
      <p class="text-sm text-muted-foreground">Loading...</p>
    </div>

    <!-- Empty state -->
    <div v-else-if="!hasActivity" class="flex flex-col items-center gap-1.5 py-10">
      <p class="text-sm text-muted-foreground">No tasks tracked for this day.</p>
      <router-link v-if="isToday" to="/tasks" class="text-xs text-primary underline">
        Create a task to get started
      </router-link>
    </div>

    <!-- Project groups -->
    <div v-else class="space-y-4">
      <div
        v-for="project in dailySummary!.projects"
        :key="project.id ?? 'personal'"
      >
        <template v-if="project.tasks.length">
          <!-- Project header -->
          <div class="mb-1.5 flex items-center justify-between">
            <h2 class="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {{ project.name ?? 'Personal Tasks' }}
            </h2>
            <span class="text-xs text-muted-foreground">
              {{ project.totalHours.toFixed(1) }} hrs
            </span>
          </div>

          <!-- Tasks -->
          <div class="space-y-1.5">
            <Card v-for="task in project.tasks" :key="task.id" class="overflow-hidden">
              <button
                class="flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-muted/50"
                @click="toggleTask(task.id)"
              >
                <div class="min-w-0">
                  <p class="truncate text-sm font-medium">{{ task.name }}</p>
                  <p class="text-xs text-muted-foreground">
                    {{ task.totalHours.toFixed(1) }} hrs · {{ task.sessions.length }} session{{ task.sessions.length !== 1 ? 's' : '' }}
                  </p>
                </div>
                <ChevronUp v-if="expandedTasks.has(task.id)" class="size-3.5 shrink-0 text-muted-foreground" />
                <ChevronDown v-else class="size-3.5 shrink-0 text-muted-foreground" />
              </button>

              <CardContent v-if="expandedTasks.has(task.id)" class="border-t px-4 py-3">
                <div class="space-y-1.5">
                  <div
                    v-for="session in task.sessions"
                    :key="session.id"
                    class="rounded bg-muted/40 px-3 py-2 text-xs"
                  >
                    <div class="flex items-center justify-between">
                      <span class="font-medium">
                        {{ formatTime(session.startedAt) }} — {{ formatTime(session.stoppedAt) }}
                      </span>
                      <span class="text-muted-foreground">
                        {{ formatDuration(session.duration) }}
                      </span>
                    </div>

                    <!-- Editing description -->
                    <div v-if="editingSessionId === session.id" class="mt-1.5 flex items-start gap-1.5">
                      <textarea
                        v-model="editingDescription"
                        class="border-input bg-background flex min-h-14 w-full rounded border px-2 py-1 text-xs shadow-xs focus-visible:outline-none"
                        placeholder="What did you work on?"
                      />
                      <div class="flex shrink-0 flex-col gap-0.5">
                        <Button variant="ghost" size="icon-sm" @click="saveDescription(session.id)">
                          <Check class="size-3 text-green-600" />
                        </Button>
                        <Button variant="ghost" size="icon-sm" @click="cancelEditingDescription">
                          <X class="size-3 text-red-600" />
                        </Button>
                      </div>
                    </div>

                    <!-- Display description -->
                    <div v-else class="mt-0.5 flex items-start justify-between gap-2">
                      <p v-if="session.description" class="text-muted-foreground">
                        {{ session.description }}
                      </p>
                      <p v-else class="italic text-muted-foreground">No description</p>
                      <button
                        class="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
                        @click.stop="startEditingDescription(session.id, session.description)"
                      >
                        <Pencil class="size-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
