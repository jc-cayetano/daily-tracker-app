<script setup lang="ts">
import { onMounted } from 'vue'
import { useTimer } from '@/composables/useTimer'
import { useAuth } from '@/composables/useAuth'
import AppNavbar from './AppNavbar.vue'
import ActiveTimerBar from './ActiveTimerBar.vue'

const { fetchActiveTimer } = useTimer()
const { restoreSession } = useAuth()

onMounted(async () => {
  await restoreSession()
  await fetchActiveTimer()
})
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <AppNavbar />
    <ActiveTimerBar />
    <main class="mx-auto w-full max-w-3xl flex-1 px-6 py-5">
      <slot />
    </main>
  </div>
</template>
