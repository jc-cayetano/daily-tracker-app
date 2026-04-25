<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { toast } from 'vue-sonner'
import { Plus, Pencil, Trash2, Loader2 } from 'lucide-vue-next'
import { userManagementService } from '@/services/user-management.service'
import { useAuth } from '@/composables/useAuth'
import type { UserDetail } from '@/types/user.types'
import type { UserRole } from '@/types/auth.types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select'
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

const { currentUser } = useAuth()

const users = ref<UserDetail[]>([])
const isLoading = ref<boolean>(false)

const showCreateForm = ref<boolean>(false)
const isCreating = ref<boolean>(false)
const createUsername = ref<string>('')
const createPassword = ref<string>('')
const createRole = ref<UserRole>('team_member')

const editingUserId = ref<string | null>(null)
const isUpdating = ref<boolean>(false)
const editUsername = ref<string>('')
const editPassword = ref<string>('')
const editRole = ref<UserRole>('team_member')

const showDeleteDialog = ref<boolean>(false)
const userToDelete = ref<UserDetail | null>(null)
const isDeleting = ref<boolean>(false)

const roleLabels: Record<UserRole, string> = {
  admin: 'Admin',
  project_manager: 'Project Manager',
  team_member: 'Team Member',
}

const roleOptions: { value: UserRole; label: string }[] = [
  { value: 'admin', label: 'Admin' },
  { value: 'project_manager', label: 'Project Manager' },
  { value: 'team_member', label: 'Team Member' },
]

async function fetchUsers(): Promise<void> {
  isLoading.value = true
  try {
    users.value = await userManagementService.list()
  } finally {
    isLoading.value = false
  }
}

function handleCancelCreate(): void {
  showCreateForm.value = false
  createUsername.value = ''
  createPassword.value = ''
  createRole.value = 'team_member'
}

async function handleCreateUser(): Promise<void> {
  const trimmedUsername = createUsername.value.trim()
  if (!trimmedUsername || !createPassword.value) {
    toast.warning('Please fill in all fields')
    return
  }
  if (createPassword.value.length < 6) {
    toast.warning('Password must be at least 6 characters')
    return
  }

  isCreating.value = true
  try {
    const createdUser = await userManagementService.create({
      username: trimmedUsername,
      password: createPassword.value,
      role: createRole.value,
    })
    users.value.unshift(createdUser)
    handleCancelCreate()
    toast.success(`User "${createdUser.username}" created`)
  } catch (createError) {
    toast.error(createError instanceof Error ? createError.message : 'Failed to create user')
  } finally {
    isCreating.value = false
  }
}

function startEditing(user: UserDetail): void {
  editingUserId.value = user.id
  editUsername.value = user.username
  editPassword.value = ''
  editRole.value = user.role
}

function cancelEditing(): void {
  editingUserId.value = null
  editUsername.value = ''
  editPassword.value = ''
  editRole.value = 'team_member'
}

async function handleUpdateUser(): Promise<void> {
  if (!editingUserId.value) return

  const trimmedUsername = editUsername.value.trim()
  if (!trimmedUsername) {
    toast.warning('Username is required')
    return
  }
  if (editPassword.value && editPassword.value.length < 6) {
    toast.warning('Password must be at least 6 characters')
    return
  }

  isUpdating.value = true
  try {
    const payload: Record<string, unknown> = {
      username: trimmedUsername,
      role: editRole.value,
    }
    if (editPassword.value) {
      payload.password = editPassword.value
    }

    const updatedUser = await userManagementService.update(editingUserId.value, payload as { username: string; role: UserRole; password?: string })
    const userIndex = users.value.findIndex((user) => user.id === editingUserId.value)
    if (userIndex !== -1) {
      users.value[userIndex] = updatedUser
    }
    cancelEditing()
    toast.success(`User "${updatedUser.username}" updated`)
  } catch (updateError) {
    toast.error(updateError instanceof Error ? updateError.message : 'Failed to update user')
  } finally {
    isUpdating.value = false
  }
}

function confirmDelete(user: UserDetail): void {
  userToDelete.value = user
  showDeleteDialog.value = true
}

async function handleDeleteUser(): Promise<void> {
  if (!userToDelete.value) return
  showDeleteDialog.value = false
  isDeleting.value = true

  const deletingUser = userToDelete.value
  try {
    await userManagementService.delete(deletingUser.id)
    users.value = users.value.filter((user) => user.id !== deletingUser.id)
    toast.success(`User "${deletingUser.username}" deleted`)
  } catch (deleteError) {
    toast.error(deleteError instanceof Error ? deleteError.message : 'Failed to delete user')
  } finally {
    isDeleting.value = false
    userToDelete.value = null
  }
}

onMounted(fetchUsers)
</script>

<template>
  <div class="space-y-3">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <h1 class="text-lg font-semibold">User Management</h1>
      <Button v-if="!showCreateForm" size="sm" @click="showCreateForm = true">
        <Plus />
        Create User
      </Button>
    </div>

    <!-- Create form -->
    <Card v-if="showCreateForm">
      <CardContent class="px-4 py-3">
        <form class="space-y-3" @submit.prevent="handleCreateUser">
          <div class="space-y-1.5">
            <Label for="create-username" class="text-xs">Username</Label>
            <Input
              id="create-username"
              v-model="createUsername"
              placeholder="Enter username..."
              class="h-8 text-sm"
              autofocus
            />
          </div>
          <div class="space-y-1.5">
            <Label for="create-password" class="text-xs">Password</Label>
            <Input
              id="create-password"
              v-model="createPassword"
              type="password"
              placeholder="Min 6 characters..."
              class="h-8 text-sm"
            />
          </div>
          <div class="space-y-1.5">
            <Label for="create-role" class="text-xs">Role</Label>
            <NativeSelect id="create-role" v-model="createRole" class="text-sm">
              <NativeSelectOption
                v-for="option in roleOptions"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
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
    <div v-if="isLoading" class="flex justify-center py-10">
      <p class="text-sm text-muted-foreground">Loading users...</p>
    </div>

    <!-- Empty state -->
    <div v-else-if="!users.length" class="flex flex-col items-center gap-1.5 py-10">
      <p class="text-sm text-muted-foreground">No users found.</p>
    </div>

    <!-- User list -->
    <div v-else class="space-y-1.5">
      <Card v-for="user in users" :key="user.id" class="overflow-hidden">
        <!-- Edit mode -->
        <CardContent v-if="editingUserId === user.id" class="px-4 py-3">
          <form class="space-y-3" @submit.prevent="handleUpdateUser">
            <div class="space-y-1.5">
              <Label :for="`edit-username-${user.id}`" class="text-xs">Username</Label>
              <Input
                :id="`edit-username-${user.id}`"
                v-model="editUsername"
                class="h-8 text-sm"
                autofocus
              />
            </div>
            <div class="space-y-1.5">
              <Label :for="`edit-password-${user.id}`" class="text-xs">Password (leave blank to keep)</Label>
              <Input
                :id="`edit-password-${user.id}`"
                v-model="editPassword"
                type="password"
                placeholder="New password..."
                class="h-8 text-sm"
              />
            </div>
            <div class="space-y-1.5">
              <Label :for="`edit-role-${user.id}`" class="text-xs">Role</Label>
              <NativeSelect :id="`edit-role-${user.id}`" v-model="editRole" class="text-sm">
                <NativeSelectOption
                  v-for="option in roleOptions"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </NativeSelectOption>
              </NativeSelect>
            </div>
            <div class="flex items-center gap-2">
              <Button type="submit" size="sm" :disabled="isUpdating">
                <Loader2 v-if="isUpdating" class="animate-spin" />
                {{ isUpdating ? 'Saving...' : 'Save' }}
              </Button>
              <Button type="button" variant="outline" size="sm" @click="cancelEditing">
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>

        <!-- Display mode -->
        <div v-else class="flex items-center justify-between px-4 py-3">
          <div class="min-w-0">
            <p class="truncate text-sm font-medium">{{ user.username }}</p>
            <div class="flex items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="outline" class="text-xs">{{ roleLabels[user.role] }}</Badge>
            </div>
          </div>
          <div v-if="user.id !== currentUser?.id" class="flex shrink-0 items-center gap-0.5">
            <Button variant="ghost" size="icon-sm" @click="startEditing(user)">
              <Pencil />
            </Button>
            <Button variant="ghost" size="icon-sm" @click="confirmDelete(user)">
              <Trash2 class="text-destructive" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  </div>

  <!-- Delete confirmation dialog -->
  <AlertDialog :open="showDeleteDialog">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Delete user?</AlertDialogTitle>
        <AlertDialogDescription>
          Are you sure you want to delete "{{ userToDelete?.username }}"?
          This action cannot be undone.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel @click="showDeleteDialog = false; userToDelete = null">Cancel</AlertDialogCancel>
        <AlertDialogAction @click="handleDeleteUser">Delete</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
