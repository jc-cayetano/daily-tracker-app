<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { toast } from 'vue-sonner'
import { ChevronDown, ChevronUp, Clock, Users, Activity, ArrowLeft } from 'lucide-vue-next'
import { projectDashboardService } from '@/services/project-dashboard.service'
import type { ProjectDashboard, DashboardMember } from '@/types/project.types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import ProjectStatusBadge from '@/components/ProjectStatusBadge.vue'

const route = useRoute()
const projectId = route.params.id as string

const dashboard = ref<ProjectDashboard | null>(null)
const isLoading = ref(false)
const expandedMembers = ref<Set<string>>(new Set())

function getDefaultDateRange() {
  const today = new Date()
  const monday = new Date(today)
  monday.setDate(today.getDate() - today.getDay() + (today.getDay() === 0 ? -6 : 1))
  return {
    from: formatDate(monday),
    to: formatDate(today),
  }
}

const dateRange = ref(getDefaultDateRange())

function formatDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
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

const totalProjectHours = computed(() =>
  dashboard.value?.members.reduce((sum, member) => sum + member.totalHours, 0) ?? 0,
)

function toggleMember(memberId: string) {
  if (expandedMembers.value.has(memberId)) {
    expandedMembers.value.delete(memberId)
  } else {
    expandedMembers.value.add(memberId)
  }
}

async function fetchDashboard() {
  isLoading.value = true
  try {
    dashboard.value = await projectDashboardService.get(
      projectId,
      dateRange.value.from,
      dateRange.value.to,
    )
  } catch (fetchError) {
    toast.error(fetchError instanceof Error ? fetchError.message : 'Failed to load dashboard')
  } finally {
    isLoading.value = false
  }
}

watch(dateRange, fetchDashboard, { deep: true })
onMounted(fetchDashboard)
</script>

<template>
  <div class="space-y-3">
    <!-- Header -->
    <div class="flex items-start justify-between">
      <div>
        <div class="flex items-center gap-2">
          <router-link :to="`/projects/${projectId}`">
            <Button variant="ghost" size="icon-sm">
              <ArrowLeft />
            </Button>
          </router-link>
          <h1 class="text-lg font-semibold">
            {{ dashboard?.project.name ?? 'Project' }} Dashboard
          </h1>
          <ProjectStatusBadge v-if="dashboard" :status="dashboard.project.status" />
        </div>
        <div v-if="dashboard" class="ml-10 flex items-center gap-3 text-sm text-muted-foreground">
          <span class="flex items-center gap-1.5">
            <Clock class="size-3.5" />
            {{ totalProjectHours.toFixed(1) }} hrs total
          </span>
          <span class="flex items-center gap-1.5">
            <Users class="size-3.5" />
            {{ dashboard.members.length }} member{{ dashboard.members.length !== 1 ? 's' : '' }}
          </span>
        </div>
      </div>

      <!-- Date range filter -->
      <div class="flex shrink-0 items-center gap-2">
        <div class="space-y-1">
          <Label class="text-xs">From</Label>
          <Input
            v-model="dateRange.from"
            type="date"
            class="h-8 w-36 text-xs"
          />
        </div>
        <div class="space-y-1">
          <Label class="text-xs">To</Label>
          <Input
            v-model="dateRange.to"
            type="date"
            class="h-8 w-36 text-xs"
          />
        </div>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="isLoading" class="flex justify-center py-10">
      <p class="text-sm text-muted-foreground">Loading dashboard...</p>
    </div>

    <!-- Empty state -->
    <div v-else-if="!dashboard?.members.length" class="flex flex-col items-center gap-1.5 py-10">
      <p class="text-sm text-muted-foreground">No activity for this period.</p>
    </div>

    <!-- Member list -->
    <div v-else class="space-y-1.5">
      <Card v-for="member in dashboard.members" :key="member.id" class="overflow-hidden">
        <button
          class="flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-muted/50"
          @click="toggleMember(member.id)"
        >
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <p class="text-sm font-medium">{{ member.username }}</p>
              <Badge
                v-if="member.isActive"
                variant="default"
                class="gap-1 text-xs"
              >
                <Activity class="size-3" />
                Active
              </Badge>
            </div>
            <p class="text-xs text-muted-foreground">
              {{ member.totalHours.toFixed(1) }} hrs · {{ member.taskCount }} task{{ member.taskCount !== 1 ? 's' : '' }}
            </p>
          </div>
          <ChevronUp v-if="expandedMembers.has(member.id)" class="size-3.5 shrink-0 text-muted-foreground" />
          <ChevronDown v-else class="size-3.5 shrink-0 text-muted-foreground" />
        </button>

        <CardContent v-if="expandedMembers.has(member.id)" class="border-t px-4 py-3">
          <div v-if="!member.tasks.length" class="py-2 text-center text-xs text-muted-foreground">
            No tasks for this period.
          </div>
          <div v-else class="space-y-3">
            <div v-for="task in member.tasks" :key="task.id">
              <div class="flex items-center justify-between text-sm">
                <div class="flex items-center gap-2">
                  <span class="font-medium">{{ task.name }}</span>
                  <Badge
                    v-if="task.isInProgress"
                    variant="default"
                    class="gap-1 text-xs"
                  >
                    <Activity class="size-3" />
                    In Progress
                  </Badge>
                </div>
                <span class="text-xs text-muted-foreground">{{ task.totalHours.toFixed(1) }} hrs</span>
              </div>

              <div v-if="task.sessions.length" class="mt-1.5 space-y-1">
                <div
                  v-for="session in task.sessions"
                  :key="session.id"
                  class="flex items-start justify-between rounded bg-muted/40 px-3 py-2 text-xs"
                >
                  <div class="min-w-0 space-y-0.5">
                    <p class="font-medium">
                      {{ formatTime(session.startedAt) }} — {{ formatTime(session.stoppedAt) }}
                    </p>
                    <p v-if="session.description" class="text-muted-foreground">
                      {{ session.description }}
                    </p>
                    <p v-else class="italic text-muted-foreground">No description</p>
                  </div>
                  <span class="shrink-0 pl-3 text-muted-foreground">
                    {{ formatDuration(session.duration) }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
