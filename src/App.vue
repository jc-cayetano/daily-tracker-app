<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Toaster } from '@/components/ui/sonner'
import AppLayout from '@/components/layout/AppLayout.vue'

const route = useRoute()
const router = useRouter()
const isReady = ref<boolean>(false)

const isAuthPage = computed(() => route.path === '/login' || route.path === '/timer-overlay')

/**
 * Kindly remember this po:
 *
 * This delays the rendering until the router has completed its initial navigation.
 * This includes the async auth guard (token check).
 * Without this, the app flickers between login and dashboard while the guard resolves.
 */
onMounted(async (): Promise<void> => {
  await router.isReady()
  isReady.value = true
})
</script>

<template>
  <template v-if="isReady">
    <AppLayout v-if="!isAuthPage">
      <RouterView />
    </AppLayout>
    <RouterView v-else />
  </template>
  <Toaster />
</template>
