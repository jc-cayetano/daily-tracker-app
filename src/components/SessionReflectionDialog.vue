<script setup lang="ts">
import { ref } from 'vue'
import { toast } from 'vue-sonner'
import { Loader2 } from 'lucide-vue-next'
import { timeLogService } from '@/services/time-log.service'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

const props = defineProps<{
  open: boolean
  timeLogId: string
  taskName: string
  duration: number
}>()

const emit = defineEmits<{
  (event: 'close'): void
}>()

const description = ref('')
const isSubmitting = ref(false)

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

async function handleSubmit() {
  const trimmedDescription = description.value.trim()
  if (!trimmedDescription) {
    toast.warning('Please enter a description or skip')
    return
  }

  isSubmitting.value = true
  try {
    await timeLogService.updateDescription(props.timeLogId, {
      description: trimmedDescription,
    })
    toast.success('Description saved')
    description.value = ''
    emit('close')
  } catch (submitError) {
    toast.error(submitError instanceof Error ? submitError.message : 'Failed to save description')
  } finally {
    isSubmitting.value = false
  }
}

function handleSkip() {
  description.value = ''
  emit('close')
}
</script>

<template>
  <AlertDialog :open="open">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Session Complete</AlertDialogTitle>
        <AlertDialogDescription>
          You worked on <span class="font-medium text-foreground">{{ taskName }}</span>
          for <span class="font-medium text-foreground">{{ formatDuration(duration) }}</span>.
          What did you accomplish?
        </AlertDialogDescription>
      </AlertDialogHeader>

      <div class="flex flex-col gap-2">
        <Label for="session-description">Description</Label>
        <textarea
          id="session-description"
          v-model="description"
          class="border-input bg-transparent placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 flex min-h-20 w-full rounded-md border px-3 py-2 text-sm shadow-xs focus-visible:ring-[3px] focus-visible:outline-none"
          placeholder="What did you work on?"
        />
      </div>

      <AlertDialogFooter>
        <Button variant="outline" :disabled="isSubmitting" @click="handleSkip">
          Skip
        </Button>
        <Button :disabled="isSubmitting" @click="handleSubmit">
          <Loader2 v-if="isSubmitting" class="animate-spin" />
          {{ isSubmitting ? 'Saving...' : 'Save' }}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
