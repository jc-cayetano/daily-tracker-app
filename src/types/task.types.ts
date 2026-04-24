export interface Task {
  id: string
  name: string
  status: 'active' | 'archived'
  createdAt: string
}

export interface CreateTaskPayload {
  name: string
}
