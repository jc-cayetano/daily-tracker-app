import { ref } from 'vue'
import { authService } from '@/services/auth.service'
import { tokenStorage } from '@/lib/token-storage'
import type { User } from '@/types/auth.types'

const currentUser = ref<User | null>(null)

export function useAuth() {
  async function restoreSession() {
    const storedUser = await tokenStorage.getUser()
    if (storedUser) {
      currentUser.value = storedUser
      return
    }

    const token = await tokenStorage.get()
    if (!token) return

    try {
      const user = await authService.getMe()
      currentUser.value = user
      await tokenStorage.setUser(user)
    } catch {
      await tokenStorage.remove()
      currentUser.value = null
    }
  }

  function setUser(user: User) {
    currentUser.value = user
  }

  function clearUser() {
    currentUser.value = null
  }

  return {
    currentUser,
    restoreSession,
    setUser,
    clearUser,
  }
}
