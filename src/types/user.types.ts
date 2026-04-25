import type { UserRole } from '@/types/auth.types'

export interface UserDetail {
  id: string
  username: string
  role: UserRole
  createdAt: string
}

export interface CreateUserPayload {
  username: string
  password: string
  role: UserRole
}

export interface UpdateUserPayload {
  username?: string
  password?: string
  role?: UserRole
}
