<script setup lang="ts">
import type { ProjectStatus } from '@/types/project.types'
import { Badge } from '@/components/ui/badge'

defineProps<{
  status: ProjectStatus
}>()

const statusConfig: Record<ProjectStatus, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  open: { label: 'Open', variant: 'outline' },
  work_in_progress: { label: 'In Progress', variant: 'default' },
  closed: { label: 'Closed', variant: 'secondary' },
}
</script>

<template>
  <Badge :variant="statusConfig[status].variant" class="text-xs">
    {{ statusConfig[status].label }}
  </Badge>
</template>
