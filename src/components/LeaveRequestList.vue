<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { toast } from 'vue-sonner'
import { Check, X, Loader2 } from 'lucide-vue-next'
import { teamService } from '@/services/team.service'
import type { LeaveRequest } from '@/types/project.types'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

const props = defineProps<{
  projectId: string
}>()

const emit = defineEmits<{
  (event: 'updated'): void
}>()

const leaveRequests = ref<LeaveRequest[]>([])
const isLoading = ref(false)
const processingRequestId = ref<string | null>(null)

async function fetchLeaveRequests() {
  isLoading.value = true
  try {
    leaveRequests.value = await teamService.listLeaveRequests(props.projectId)
  } finally {
    isLoading.value = false
  }
}

async function handleLeaveRequest(requestId: string, status: 'approved' | 'rejected') {
  processingRequestId.value = requestId
  try {
    await teamService.handleLeaveRequest(props.projectId, requestId, status)
    leaveRequests.value = leaveRequests.value.filter((request) => request.id !== requestId)
    toast.success(`Leave request ${status}`)
    if (status === 'approved') emit('updated')
  } catch (handleError) {
    toast.error(handleError instanceof Error ? handleError.message : 'Failed to process request')
  } finally {
    processingRequestId.value = null
  }
}

onMounted(fetchLeaveRequests)
</script>

<template>
  <div v-if="leaveRequests.length" class="space-y-1.5">
    <h2 class="text-xs font-medium uppercase tracking-wide text-muted-foreground">
      Leave Requests ({{ leaveRequests.length }})
    </h2>
    <Card>
      <CardContent class="px-4 py-3">
        <div class="space-y-2">
          <div
            v-for="request in leaveRequests"
            :key="request.id"
            class="flex items-center justify-between text-sm"
          >
            <div>
              <span class="font-medium">{{ request.username }}</span>
              <span class="text-xs text-muted-foreground"> wants to leave</span>
            </div>
            <div class="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                :disabled="processingRequestId === request.id"
                @click="handleLeaveRequest(request.id, 'approved')"
              >
                <Loader2 v-if="processingRequestId === request.id" class="animate-spin" />
                <Check v-else class="text-green-600" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                :disabled="processingRequestId === request.id"
                @click="handleLeaveRequest(request.id, 'rejected')"
              >
                <X class="text-red-600" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  </div>
</template>
