import type { Router } from 'vue-router'
import { tokenStorage } from '@/lib/token-storage'

export function registerAuthGuard(router: Router) {
  router.beforeEach(async (to) => {
    const authToken = await tokenStorage.get()
    const isAuthenticated = !!authToken

    const publicPaths = ['/login', '/timer-overlay']

    if (!isAuthenticated && !publicPaths.includes(to.path)) {
      return '/login'
    }

    if (isAuthenticated && to.path === '/login') {
      return '/'
    }
  })
}
