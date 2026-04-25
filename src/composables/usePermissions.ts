import { useAuth } from '@/composables/useAuth'
import { Permission } from '@/types/auth.types'

export function usePermissions() {
  const { currentUser } = useAuth()

  function hasPermission(permission: Permission): boolean {
    if (!currentUser.value) return false
    return currentUser.value.permissions.includes(permission)
  }

  return {
    hasPermission,
    Permission,
  }
}
