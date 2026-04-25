import type { Router } from 'vue-router'
import { authStorage } from '@/lib/auth-storage'
import { Permission } from '@/types/auth.types'

const PUBLIC_PATHS = ['/login', '/timer-overlay']

const PERMISSION_PROTECTED_ROUTES: { path: string; permission: Permission }[] = [
  { path: '/users', permission: Permission.USER_MANAGE },
]

export function registerAuthGuard(router: Router) {
  router.beforeEach(async (to) => {
    const authToken = await authStorage.getToken()
    const isAuthenticated = !!authToken

    if (!isAuthenticated && !PUBLIC_PATHS.includes(to.path)) {
      return '/login'
    }

    if (isAuthenticated && to.path === '/login') {
      return '/'
    }

    if (isAuthenticated) {
      const protectedRoute = PERMISSION_PROTECTED_ROUTES.find(
        (route) => to.path === route.path || to.path.startsWith(route.path + '/'),
      )
      if (protectedRoute) {
        const user = await authStorage.getUser()
        if (!user?.permissions.includes(protectedRoute.permission)) {
          return '/'
        }
      }
    }
  })
}
