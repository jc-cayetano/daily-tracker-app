<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { toast } from 'vue-sonner'
import { Users, Lock, Unlock, Loader2, UserPlus, UserMinus, LogOut, BarChart3 } from 'lucide-vue-next'
import { projectService } from '@/services/project.service'
import { teamService } from '@/services/team.service'
import { usePermissions } from '@/composables/usePermissions'
import type { ProjectDetail } from '@/types/project.types'
import { Permission } from '@/types/auth.types'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import ProjectStatusBadge from '@/components/ProjectStatusBadge.vue'
import AddMemberDialog from '@/components/AddMemberDialog.vue'
import LeaveRequestList from '@/components/LeaveRequestList.vue'
import ProjectTaskList from '@/components/ProjectTaskList.vue'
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

const route = useRoute()
const projectId = route.params.id as string

const { hasPermission } = usePermissions()

const project = ref<ProjectDetail | null>(null)
const isLoading = ref(false)
const isUpdatingStatus = ref(false)
const showCloseDialog = ref(false)
const showAddMemberDialog = ref(false)
const removingMemberId = ref<string | null>(null)
const showRemoveDialog = ref(false)
const memberToRemove = ref<{ userId: string; username: string } | null>(null)
const isRequestingLeave = ref(false)
const hasRequestedLeave = ref(false)

const isClosed = computed(() => project.value?.status === 'closed')

const existingMemberIds = computed(() =>
  project.value?.members.map((member) => member.userId) ?? [],
)

async function fetchProject() {
  isLoading.value = true
  try {
    project.value = await projectService.getById(projectId)
  } catch (fetchError) {
    toast.error(fetchError instanceof Error ? fetchError.message : 'Failed to load project')
  } finally {
    isLoading.value = false
  }
}

async function handleCloseProject() {
  showCloseDialog.value = false
  isUpdatingStatus.value = true
  try {
    const result = await projectService.close(projectId)
    if (project.value) {
      project.value.status = result.status as ProjectDetail['status']
    }
    toast.success('Project closed')
  } catch (closeError) {
    toast.error(closeError instanceof Error ? closeError.message : 'Failed to close project')
  } finally {
    isUpdatingStatus.value = false
  }
}

async function handleReopenProject() {
  isUpdatingStatus.value = true
  try {
    const result = await projectService.reopen(projectId)
    if (project.value) {
      project.value.status = result.status as ProjectDetail['status']
    }
    toast.success('Project reopened')
  } catch (reopenError) {
    toast.error(reopenError instanceof Error ? reopenError.message : 'Failed to reopen project')
  } finally {
    isUpdatingStatus.value = false
  }
}

function confirmRemoveMember(userId: string, username: string) {
  memberToRemove.value = { userId, username }
  showRemoveDialog.value = true
}

async function handleRemoveMember() {
  if (!memberToRemove.value || !project.value) return
  showRemoveDialog.value = false
  removingMemberId.value = memberToRemove.value.userId
  try {
    await teamService.removeMember(projectId, memberToRemove.value.userId)
    project.value.members = project.value.members.filter(
      (member) => member.userId !== memberToRemove.value!.userId,
    )
    toast.success(`${memberToRemove.value.username} removed from project`)
  } catch (removeError) {
    toast.error(removeError instanceof Error ? removeError.message : 'Failed to remove member')
  } finally {
    removingMemberId.value = null
    memberToRemove.value = null
  }
}

async function handleRequestLeave() {
  isRequestingLeave.value = true
  try {
    await teamService.requestLeave(projectId)
    hasRequestedLeave.value = true
    toast.success('Leave request submitted')
  } catch (leaveError) {
    toast.error(leaveError instanceof Error ? leaveError.message : 'Failed to request leave')
  } finally {
    isRequestingLeave.value = false
  }
}

onMounted(fetchProject)
</script>

<template>
  <div class="space-y-4">
    <!-- Loading -->
    <div v-if="isLoading" class="flex justify-center py-10">
      <p class="text-sm text-muted-foreground">Loading project...</p>
    </div>

    <template v-else-if="project">
      <!-- Closed banner -->
      <div
        v-if="isClosed"
        class="flex items-center gap-2 rounded-md border border-muted bg-muted/50 px-4 py-2 text-sm text-muted-foreground"
      >
        <Lock class="size-3.5" />
        This project is closed. All data is read-only.
      </div>

      <!-- Header -->
      <div class="flex items-start justify-between">
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <h1 class="text-lg font-semibold">{{ project.name }}</h1>
            <ProjectStatusBadge :status="project.status" />
          </div>
          <p v-if="project.description" class="text-sm text-muted-foreground">
            {{ project.description }}
          </p>
        </div>

        <div class="flex shrink-0 items-center gap-1.5">
          <!-- Dashboard link (all roles with permission) -->
          <router-link v-if="hasPermission(Permission.DASHBOARD_READ)" :to="`/projects/${projectId}/dashboard`">
            <Button variant="outline" size="sm">
              <BarChart3 />
              Dashboard
            </Button>
          </router-link>

          <!-- Close/Reopen controls -->
          <Button
            v-if="isClosed && hasPermission(Permission.PROJECT_REOPEN)"
            variant="outline"
            size="sm"
            :disabled="isUpdatingStatus"
            @click="handleReopenProject"
          >
            <Loader2 v-if="isUpdatingStatus" class="animate-spin" />
            <Unlock v-else />
            Reopen
          </Button>
          <Button
            v-if="!isClosed && hasPermission(Permission.PROJECT_CLOSE)"
            variant="outline"
            size="sm"
            :disabled="isUpdatingStatus"
            @click="showCloseDialog = true"
          >
            <Loader2 v-if="isUpdatingStatus" class="animate-spin" />
            <Lock v-else />
            Close
          </Button>

          <!-- Request to leave -->
          <Button
            v-if="hasPermission(Permission.LEAVE_REQUEST_CREATE)"
            variant="outline"
            size="sm"
            :disabled="isRequestingLeave || hasRequestedLeave"
            @click="handleRequestLeave"
          >
            <Loader2 v-if="isRequestingLeave" class="animate-spin" />
            <LogOut v-else />
            {{ hasRequestedLeave ? 'Leave Requested' : 'Request to Leave' }}
          </Button>
        </div>
      </div>

      <!-- Leave requests -->
      <LeaveRequestList
        v-if="hasPermission(Permission.LEAVE_REQUEST_LIST)"
        :project-id="projectId"
        @updated="fetchProject"
      />

      <!-- Members -->
      <div class="space-y-1.5">
        <div class="flex items-center justify-between">
          <h2 class="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            <Users class="size-3.5" />
            Members ({{ project.members.length }})
          </h2>
          <Button
            v-if="!isClosed && hasPermission(Permission.MEMBER_ADD)"
            variant="outline"
            size="sm"
            @click="showAddMemberDialog = true"
          >
            <UserPlus />
            Add
          </Button>
        </div>
        <Card>
          <CardContent class="px-4 py-3">
            <div class="space-y-2">
              <div
                v-for="member in project.members"
                :key="member.id"
                class="flex items-center justify-between text-sm"
              >
                <div class="flex items-center gap-2">
                  <span>{{ member.username }}</span>
                  <Badge variant="outline" class="text-xs capitalize">
                    {{ member.role === 'pm' ? 'PM' : 'Member' }}
                  </Badge>
                </div>
                <Button
                  v-if="member.role !== 'pm' && hasPermission(Permission.MEMBER_REMOVE)"
                  variant="ghost"
                  size="icon-sm"
                  :disabled="removingMemberId === member.userId"
                  @click="confirmRemoveMember(member.userId, member.username)"
                >
                  <Loader2 v-if="removingMemberId === member.userId" class="animate-spin" />
                  <UserMinus v-else class="text-muted-foreground" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <!-- Project Tasks -->
      <ProjectTaskList
        :project-id="projectId"
        :members="project.members"
        :is-closed="!!isClosed"
      />
    </template>
  </div>

  <!-- Close confirmation dialog -->
  <AlertDialog :open="showCloseDialog">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Close project?</AlertDialogTitle>
        <AlertDialogDescription>
          Closing this project will make it read-only. No new tasks can be created
          and no timers can be started. You can reopen it later.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel @click="showCloseDialog = false">Cancel</AlertDialogCancel>
        <AlertDialogAction @click="handleCloseProject">Close Project</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>

  <!-- Remove member confirmation dialog -->
  <AlertDialog :open="showRemoveDialog">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Remove member?</AlertDialogTitle>
        <AlertDialogDescription>
          Remove {{ memberToRemove?.username }} from this project?
          Their time logs and tasks will be preserved.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel @click="showRemoveDialog = false; memberToRemove = null">Cancel</AlertDialogCancel>
        <AlertDialogAction @click="handleRemoveMember">Remove</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>

  <!-- Add member dialog -->
  <AddMemberDialog
    :open="showAddMemberDialog"
    :project-id="projectId"
    :existing-member-ids="existingMemberIds"
    @close="showAddMemberDialog = false"
    @added="fetchProject"
  />
</template>
