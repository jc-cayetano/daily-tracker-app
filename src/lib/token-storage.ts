import { load } from '@tauri-apps/plugin-store'
import type { User } from '@/types/auth.types'

const STORE_NAME = 'auth.json'
const TOKEN_KEY = 'token'
const USER_KEY = 'user'

let storeInstance: Awaited<ReturnType<typeof load>> | null = null

async function getStore() {
  if (!storeInstance) {
    storeInstance = await load(STORE_NAME, { autoSave: true })
  }
  return storeInstance
}

export const tokenStorage = {
  async get(): Promise<string | null> {
    const store = await getStore()
    return store.get<string>(TOKEN_KEY)
  },

  async set(token: string): Promise<void> {
    const store = await getStore()
    await store.set(TOKEN_KEY, token)
  },

  async remove(): Promise<void> {
    const store = await getStore()
    await store.delete(TOKEN_KEY)
    await store.delete(USER_KEY)
  },

  async getUser(): Promise<User | null> {
    const store = await getStore()
    return store.get<User>(USER_KEY)
  },

  async setUser(user: User): Promise<void> {
    const store = await getStore()
    await store.set(USER_KEY, user)
  },
}
