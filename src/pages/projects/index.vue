<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { toast } from 'vue-sonner'
import { Plus, Users, Loader2 } from 'lucide-vue-next'
import { projectService } from '@/services/project.service'
import { usePermissions } from '@/composables/usePermissions'
import type { ProjectListItem } from '@/types/project.types'
import { Permission } from '@/types/auth.types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import ProjectStatusBadge from '@/components/ProjectStatusBadge.vue'

const { hasPermission } = usePermissions()

const projects = ref<ProjectListItem[]>([])
const isLoading = ref(false)
const isCreating = ref(false)
const showCreateForm = ref(false)
const newProjectName = ref('')
const newProjectDescription = ref('')

async function fetchProjects() {
  isLoading.value = true
  try {
    projects.value = await projectService.list()
  } finally {
    isLoading.value = false
  }
}

async function handleCreateProject() {
  const trimmedName = newProjectName.value.trim()
  if (!trimmedName) {
    toast.warning('Please enter a project name')
    return
  }

  isCreating.value = true
  try {
    const createdProject = await projectService.create({
      name: trimmedName,
      description: newProjectDescription.value.trim() || undefined,
    })

    projects.value.unshift({
      id: createdProject.id,
      name: createdProject.name,
      status: createdProject.status,
      role: 'pm',
      memberCount: 1,
      createdAt: createdProject.createdAt,
    })

    newProjectName.value = ''
    newProjectDescription.value = ''
    showCreateForm.value = false
    toast.success(`Project "${createdProject.name}" created`)
  } catch (createError) {
    toast.error(createError instanceof Error ? createError.message : 'Failed to create project')
  } finally {
    isCreating.value = false
  }
}
function handleCancelCreate() {
  showCreateForm.value = false
  newProjectName.value = ''
  newProjectDescription.value = ''
}

onMounted(fetchProjects)
</script>

<template>
  <div class="space-y-3">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <h1 class="text-lg font-semibold">Projects</h1>
      <Button v-if="!showCreateForm && hasPermission(Permission.PROJECT_CREATE)" size="sm" @click="showCreateForm = true">
        <Plus />
        Create Project
      </Button>
    </div>

    <!-- Create form -->
    <Card v-if="showCreateForm">
      <CardContent class="px-4 py-3">
        <form class="space-y-3" @submit.prevent="handleCreateProject">
          <div class="space-y-1.5">
            <Label for="project-name" class="text-xs">Name</Label>
            <Input
              id="project-name"
              v-model="newProjectName"
              placeholder="Enter project name..."
              class="h-8 text-sm"
              autofocus
            />
          </div>
          <div class="space-y-1.5">
            <Label for="project-description" class="text-xs">Description (optional)</Label>
            <Input
              id="project-description"
              v-model="newProjectDescription"
              placeholder="Brief description..."
              class="h-8 text-sm"
            />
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
    <div v-if="isLoading" class="flex justify-center py-10">
      <p class="text-sm text-muted-foreground">Loading projects...</p>
    </div>

    <!-- Empty state -->
    <div v-else-if="!projects.length" class="flex flex-col items-center gap-1.5 py-10">
      <p class="text-sm text-muted-foreground">No projects yet.</p>
      <p class="text-xs text-muted-foreground">Create a project to start organizing your team's work.</p>
    </div>

    <!-- Project list -->
    <div v-else class="space-y-1.5">
      <router-link
        v-for="project in projects"
        :key="project.id"
        :to="`/projects/${project.id}`"
        class="block"
      >
        <Card class="overflow-hidden transition-colors hover:bg-muted/50">
          <div class="flex items-center justify-between px-4 py-3">
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <p class="truncate text-sm font-medium">{{ project.name }}</p>
                <ProjectStatusBadge :status="project.status" />
              </div>
              <div class="flex items-center gap-3 text-xs text-muted-foreground">
                <span class="flex items-center gap-1">
                  <Users class="size-3" />
                  {{ project.memberCount }} member{{ project.memberCount !== 1 ? 's' : '' }}
                </span>
                <span class="capitalize">{{ project.role === 'pm' ? 'Project Manager' : 'Member' }}</span>
              </div>
            </div>
          </div>
        </Card>
      </router-link>
    </div>
  </div>
</template>
