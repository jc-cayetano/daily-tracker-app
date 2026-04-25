export type UserRole = 'admin' | 'project_manager' | 'team_member'

export enum Permission {
  AUTH_PROFILE = 'auth:profile',
  USER_MANAGE = 'user:manage',
  USER_SEARCH = 'user:search',
  PROJECT_CREATE = 'project:create',
  PROJECT_READ = 'project:read',
  PROJECT_CLOSE = 'project:close',
  PROJECT_REOPEN = 'project:reopen',
  MEMBER_ADD = 'member:add',
  MEMBER_REMOVE = 'member:remove',
  MEMBER_LIST = 'member:list',
  LEAVE_REQUEST_CREATE = 'leave-request:create',
  LEAVE_REQUEST_LIST = 'leave-request:list',
  LEAVE_REQUEST_MANAGE = 'leave-request:manage',
  TASK_CREATE = 'task:create',
  TASK_READ = 'task:read',
  TASK_ASSIGN = 'task:assign',
  TASK_ARCHIVE = 'task:archive',
  TASK_RESTORE = 'task:restore',
  TIME_LOG_CREATE = 'time-log:create',
  TIME_LOG_MANAGE = 'time-log:manage',
  TIME_LOG_READ = 'time-log:read',
  DASHBOARD_READ = 'dashboard:read',
  DAILY_SUMMARY_READ = 'daily-summary:read',
}

export interface User {
  id: string
  username: string
  role: UserRole
  permissions: Permission[]
}

export interface LoginPayload {
  username: string
  password: string
}

export interface LoginResponse {
  token: string
}
