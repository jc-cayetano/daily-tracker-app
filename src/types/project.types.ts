export type ProjectStatus = 'open' | 'work_in_progress' | 'closed'
export type ProjectRole = 'pm' | 'member'

export interface Project {
  id: string
  name: string
  description: string | null
  status: ProjectStatus
  ownerId: string
  createdAt: string
}

export interface ProjectListItem {
  id: string
  name: string
  status: ProjectStatus
  role: ProjectRole
  memberCount: number
  createdAt: string
}

export interface ProjectMember {
  id: string
  userId: string
  username: string
  role: ProjectRole
  joinedAt: string
}

export interface ProjectDetail extends Project {
  members: ProjectMember[]
}

export interface CreateProjectPayload {
  name: string
  description?: string
}

export interface LeaveRequest {
  id: string
  userId: string
  username: string
  status: 'pending' | 'approved' | 'rejected'
  createdAt: string
}

export interface UserSearchResult {
  id: string
  username: string
}

export interface ProjectTask {
  id: string
  name: string
  assignee: { id: string; username: string } | null
  status: 'active' | 'archived'
  isInProgress: boolean
  sessionCount: number
}

export interface CreateProjectTaskPayload {
  name: string
  assigneeId?: string
}

export interface DashboardSession {
  id: string
  startedAt: string
  stoppedAt: string
  duration: number
  description: string | null
}

export interface DashboardTask {
  id: string
  name: string
  isInProgress: boolean
  totalHours: number
  sessions: DashboardSession[]
}

export interface DashboardMember {
  id: string
  username: string
  totalHours: number
  taskCount: number
  isActive: boolean
  tasks: DashboardTask[]
}

export interface ProjectDashboard {
  project: {
    id: string
    name: string
    status: ProjectStatus
  }
  members: DashboardMember[]
}
