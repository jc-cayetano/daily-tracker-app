import { ref, readonly } from 'vue'
import { authService } from '@/services/auth.service'
import { authStorage } from '@/lib/auth-storage'
import { resetAppState } from '@/lib/app-reset'
import type { User, LoginPayload } from '@/types/auth.types'

const currentUser = ref<User | null>(null)

export function useAuth() {
  async function login(payload: LoginPayload): Promise<void> {
    const loginResponse = await authService.login(payload)
    await authStorage.setToken(loginResponse.token)

    const user = await authService.getMe()
    await authStorage.setUser(user)
    currentUser.value = user
  }

  async function logout(): Promise<void> {
    await authStorage.clear()
    currentUser.value = null
    resetAppState()
  }

  async function restoreSession(): Promise<boolean> {
    const storedUser = await authStorage.getUser()
    if (storedUser) {
      currentUser.value = storedUser
      return true
    }

    const token = await authStorage.getToken()
    if (!token) return false

    try {
      const user = await authService.getMe()
      currentUser.value = user
      await authStorage.setUser(user)
      return true
    } catch (restoreError) {
      console.error('Session restore failed:', restoreError)
      await authStorage.clear()
      currentUser.value = null
      return false
    }
  }

  return {
    currentUser: readonly(currentUser),
    login,
    logout,
    restoreSession,
  }
}
