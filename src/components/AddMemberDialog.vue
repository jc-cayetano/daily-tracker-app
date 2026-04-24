<script setup lang="ts">
import { ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import { Search, Loader2, UserPlus } from 'lucide-vue-next'
import { teamService } from '@/services/team.service'
import type { UserSearchResult } from '@/types/project.types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

const props = defineProps<{
  open: boolean
  projectId: string
  existingMemberIds: string[]
}>()

const emit = defineEmits<{
  (event: 'close'): void
  (event: 'added'): void
}>()

const searchQuery = ref('')
const searchResults = ref<UserSearchResult[]>([])
const isSearching = ref(false)
const addingUserId = ref<string | null>(null)

let searchTimeout: ReturnType<typeof setTimeout> | null = null

watch(searchQuery, (query) => {
  if (searchTimeout) clearTimeout(searchTimeout)
  if (query.trim().length < 2) {
    searchResults.value = []
    return
  }
  searchTimeout = setTimeout(() => performSearch(query.trim()), 300)
})

async function performSearch(query: string) {
  isSearching.value = true
  try {
    const results = await teamService.searchUsers(query)
    searchResults.value = results.filter(
      (user) => !props.existingMemberIds.includes(user.id),
    )
  } finally {
    isSearching.value = false
  }
}

async function handleAddMember(user: UserSearchResult) {
  addingUserId.value = user.id
  try {
    await teamService.addMember(props.projectId, user.id)
    toast.success(`${user.username} added to the project`)
    searchResults.value = searchResults.value.filter((result) => result.id !== user.id)
    emit('added')
  } catch (addError) {
    toast.error(addError instanceof Error ? addError.message : 'Failed to add member')
  } finally {
    addingUserId.value = null
  }
}

function handleClose() {
  searchQuery.value = ''
  searchResults.value = []
  emit('close')
}
</script>

<template>
  <AlertDialog :open="open">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Add Member</AlertDialogTitle>
        <AlertDialogDescription>
          Search for a user to add to this project.
        </AlertDialogDescription>
      </AlertDialogHeader>

      <div class="space-y-3">
        <div class="relative">
          <Search class="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            v-model="searchQuery"
            placeholder="Search by username..."
            class="h-8 pl-9 text-sm"
          />
        </div>

        <div v-if="isSearching" class="flex justify-center py-4">
          <Loader2 class="size-4 animate-spin text-muted-foreground" />
        </div>

        <div v-else-if="searchResults.length" class="max-h-48 space-y-1 overflow-y-auto">
          <div
            v-for="user in searchResults"
            :key="user.id"
            class="flex items-center justify-between rounded bg-muted/40 px-3 py-2 text-sm"
          >
            <span>{{ user.username }}</span>
            <Button
              variant="ghost"
              size="icon-sm"
              :disabled="addingUserId === user.id"
              @click="handleAddMember(user)"
            >
              <Loader2 v-if="addingUserId === user.id" class="animate-spin" />
              <UserPlus v-else />
            </Button>
          </div>
        </div>

        <p
          v-else-if="searchQuery.trim().length >= 2"
          class="py-4 text-center text-xs text-muted-foreground"
        >
          No users found.
        </p>
      </div>

      <AlertDialogFooter>
        <AlertDialogCancel @click="handleClose">Done</AlertDialogCancel>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
