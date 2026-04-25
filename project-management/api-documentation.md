# Daily Tracker API Documentation

Base URL: `http://localhost:3000`

All endpoints except `POST /auth/login` require a Bearer token in the `Authorization` header:

```
Authorization: Bearer <token>
```

## Authorization

The API uses Attribute-Based Access Control (ABAC) with three global roles:

| Role | Description |
| --- | --- |
| `admin` | System administrator. Manages users. Read-only access to projects and dashboards. |
| `project_manager` | Creates/manages projects, invites members, creates/assigns tasks, tracks time. |
| `team_member` | Joins projects, creates self-assigned tasks, tracks time, views dashboards. |

Each endpoint requires specific permissions in `resource:action` format. Requests without the required permission return `403 Forbidden`:

```json
{
  "statusCode": 403,
  "message": "Insufficient permissions",
  "error": "Forbidden"
}
```

---

## Auth

### POST /auth/login

Authenticate user and return a JWT token.

**Permission:** Public (no auth required)

**Request Body:**

```json
{
  "username": "string",
  "password": "string"
}
```

**Responses:**

| Status | Description         |
| ------ | ------------------- |
| 200    | Login successful    |
| 401    | Invalid credentials |

**200 Response:**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
}
```

**401 Response:**

```json
{
  "statusCode": 401,
  "message": "Invalid credentials",
  "error": "Unauthorized"
}
```

---

### GET /auth/me

Get current user identity and permissions. Used after login and on app relaunch to restore session.

**Permission:** `auth:profile` (all roles)

**Responses:**

| Status | Description                    |
| ------ | ------------------------------ |
| 200    | User identity with permissions |

**200 Response:**

```json
{
  "id": "uuid",
  "username": "admin",
  "role": "admin",
  "permissions": [
    "user:manage",
    "user:search",
    "auth:profile",
    "project:read",
    "task:read",
    "member:list",
    "dashboard:read"
  ]
}
```

---

## Users

### POST /users

Create a new user account.

**Permission:** `user:manage` (admin only)

**Request Body:**

```json
{
  "username": "string",
  "password": "string (min 6 chars)",
  "role": "admin | project_manager | team_member"
}
```

**Responses:**

| Status | Description            |
| ------ | ---------------------- |
| 201    | User created           |
| 409    | Username already exists |

**201 Response:**

```json
{
  "id": "uuid",
  "username": "newuser",
  "role": "team_member",
  "createdAt": "2026-04-24T00:00:00.000Z"
}
```

---

### GET /users

Search users by username, or list all users (admin).

**Permission:** `user:search` (all roles)

**Query Parameters:**

| Name   | Type   | Required | Description           |
| ------ | ------ | -------- | --------------------- |
| search | string | No       | Username search query |

**Responses:**

| Status | Description    |
| ------ | -------------- |
| 200    | List of users  |

**200 Response (with search):**

```json
[
  {
    "id": "uuid",
    "username": "admin"
  }
]
```

**200 Response (without search, admin only):**

```json
[
  {
    "id": "uuid",
    "username": "admin",
    "role": "admin",
    "createdAt": "2026-04-24T00:00:00.000Z"
  }
]
```

---

### GET /users/:id

Get a single user's details.

**Permission:** `user:manage` (admin only)

**Path Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| id   | uuid | User ID     |

**Responses:**

| Status | Description    |
| ------ | -------------- |
| 200    | User details   |
| 404    | User not found |

**200 Response:**

```json
{
  "id": "uuid",
  "username": "john",
  "role": "project_manager",
  "createdAt": "2026-04-24T00:00:00.000Z"
}
```

---

### PATCH /users/:id

Update a user's username, password, or role.

**Permission:** `user:manage` (admin only)

**Path Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| id   | uuid | User ID     |

**Request Body:**

```json
{
  "username": "string (optional)",
  "password": "string (optional, min 6 chars)",
  "role": "admin | project_manager | team_member (optional)"
}
```

**Responses:**

| Status | Description             |
| ------ | ----------------------- |
| 200    | User updated            |
| 404    | User not found          |
| 409    | Username already exists |

**200 Response:**

```json
{
  "id": "uuid",
  "username": "updateduser",
  "role": "project_manager",
  "createdAt": "2026-04-24T00:00:00.000Z"
}
```

---

### DELETE /users/:id

Delete a user account. Admin cannot delete themselves.

**Permission:** `user:manage` (admin only)

**Path Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| id   | uuid | User ID     |

**Responses:**

| Status | Description                  |
| ------ | ---------------------------- |
| 204    | User deleted                 |
| 403    | Cannot delete own account    |
| 404    | User not found               |

---

## Tasks

### POST /tasks

Create a new personal task. Duplicate names per user are not allowed.

**Permission:** `task:create` (project_manager, team_member)

**Request Body:**

```json
{
  "name": "string"
}
```

**Responses:**

| Status | Description    |
| ------ | -------------- |
| 201    | Task created   |
| 409    | Duplicate name |

**201 Response:**

```json
{
  "id": "uuid",
  "name": "Code Review",
  "status": "active",
  "createdAt": "2026-04-24T00:00:00.000Z"
}
```

---

### GET /tasks

List personal tasks, optionally filtered by status.

**Permission:** `task:read` (all roles)

**Query Parameters:**

| Name   | Type   | Required | Values               |
| ------ | ------ | -------- | -------------------- |
| status | string | No       | `active`, `archived` |

**Responses:**

| Status | Description   |
| ------ | ------------- |
| 200    | List of tasks |

**200 Response:**

```json
[
  {
    "id": "uuid",
    "name": "Code Review",
    "status": "active",
    "createdAt": "2026-04-24T00:00:00.000Z"
  }
]
```

---

### PATCH /tasks/:id/archive

Archive a task.

**Permission:** `task:archive` (project_manager, team_member)

**Path Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| id   | uuid | Task ID     |

**Responses:**

| Status | Description    |
| ------ | -------------- |
| 200    | Task archived  |
| 404    | Task not found |

**200 Response:**

```json
{
  "id": "uuid",
  "name": "Code Review",
  "status": "archived",
  "createdAt": "2026-04-24T00:00:00.000Z"
}
```

---

### PATCH /tasks/:id/restore

Restore an archived task.

**Permission:** `task:restore` (project_manager, team_member)

**Path Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| id   | uuid | Task ID     |

**Responses:**

| Status | Description            |
| ------ | ---------------------- |
| 200    | Task restored          |
| 400    | Task is already active |
| 404    | Task not found         |

**200 Response:**

```json
{
  "id": "uuid",
  "name": "Code Review",
  "status": "active",
  "createdAt": "2026-04-24T00:00:00.000Z"
}
```

---

## Time Logs

### POST /time-logs

Start a new time log session. Only one active session per user is allowed.

**Permission:** `time-log:create` (project_manager, team_member)

**Request Body:**

```json
{
  "taskId": "uuid"
}
```

**Responses:**

| Status | Description                   |
| ------ | ----------------------------- |
| 201    | Session started               |
| 400    | Task in a closed project      |
| 409    | Active session already exists |

**201 Response:**

```json
{
  "id": "uuid",
  "taskId": "uuid",
  "startedAt": "2026-04-24T08:00:00.000Z",
  "status": "running"
}
```

---

### PATCH /time-logs/:id/pause

Pause the active running session.

**Permission:** `time-log:manage` (project_manager, team_member)

**Path Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| id   | uuid | Time log ID |

**Responses:**

| Status | Description            |
| ------ | ---------------------- |
| 200    | Session paused         |
| 400    | Session is not running |

**200 Response:**

```json
{
  "id": "uuid",
  "status": "paused",
  "startedAt": "2026-04-24T08:00:00.000Z",
  "pausedAt": "2026-04-24T08:30:00.000Z",
  "resumedAt": null,
  "stoppedAt": null,
  "duration": null,
  "description": null
}
```

---

### PATCH /time-logs/:id/resume

Resume a paused session.

**Permission:** `time-log:manage` (project_manager, team_member)

**Path Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| id   | uuid | Time log ID |

**Responses:**

| Status | Description           |
| ------ | --------------------- |
| 200    | Session resumed       |
| 400    | Session is not paused |

**200 Response:**

```json
{
  "id": "uuid",
  "status": "running",
  "startedAt": "2026-04-24T08:00:00.000Z",
  "pausedAt": "2026-04-24T08:30:00.000Z",
  "resumedAt": "2026-04-24T08:35:00.000Z",
  "stoppedAt": null,
  "duration": null,
  "description": null
}
```

---

### PATCH /time-logs/:id/stop

Stop and finalize the session. Calculates duration in seconds.

**Permission:** `time-log:manage` (project_manager, team_member)

**Path Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| id   | uuid | Time log ID |

**Responses:**

| Status | Description                  |
| ------ | ---------------------------- |
| 200    | Session stopped              |
| 400    | Session is already completed |

**200 Response:**

```json
{
  "id": "uuid",
  "status": "completed",
  "startedAt": "2026-04-24T08:00:00.000Z",
  "pausedAt": "2026-04-24T08:30:00.000Z",
  "resumedAt": "2026-04-24T08:35:00.000Z",
  "stoppedAt": "2026-04-24T09:00:00.000Z",
  "duration": 3600,
  "description": null
}
```

---

### PATCH /time-logs/:id

Add or update a session description. Only completed sessions are allowed.

**Permission:** `time-log:manage` (project_manager, team_member)

**Path Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| id   | uuid | Time log ID |

**Request Body:**

```json
{
  "description": "string"
}
```

**Responses:**

| Status | Description              |
| ------ | ------------------------ |
| 200    | Description updated      |
| 400    | Session is not completed |

**200 Response:**

```json
{
  "id": "uuid",
  "status": "completed",
  "startedAt": "2026-04-24T08:00:00.000Z",
  "pausedAt": null,
  "resumedAt": null,
  "stoppedAt": "2026-04-24T09:00:00.000Z",
  "duration": 3600,
  "description": "Reviewed PR #42 and left comments"
}
```

---

### GET /time-logs/active

Get the current active (running or paused) session, or null if none exists.

**Permission:** `time-log:read` (project_manager, team_member)

**Responses:**

| Status | Description            |
| ------ | ---------------------- |
| 200    | Active session or null |

**200 Response (active session):**

```json
{
  "id": "uuid",
  "status": "running",
  "startedAt": "2026-04-24T08:00:00.000Z",
  "pausedAt": null,
  "resumedAt": null,
  "stoppedAt": null,
  "duration": null,
  "description": null,
  "task": {
    "id": "uuid",
    "name": "Code Review",
    "status": "active",
    "createdAt": "2026-04-24T00:00:00.000Z"
  }
}
```

**200 Response (no active session):**

```json
null
```

---

## Daily Summary

### GET /daily-summary

Get daily productivity summary for a given date, grouped by project.

**Permission:** `daily-summary:read` (project_manager, team_member)

**Query Parameters:**

| Name | Type   | Required | Description          |
| ---- | ------ | -------- | -------------------- |
| date | string | Yes      | Date in `YYYY-MM-DD` |

**Responses:**

| Status | Description            |
| ------ | ---------------------- |
| 200    | Daily summary returned |

**200 Response:**

```json
{
  "date": "2026-04-24",
  "totalHours": 3.5,
  "projectCount": 2,
  "projects": [
    {
      "id": "uuid",
      "name": "Daily Tracker",
      "totalHours": 2.0,
      "tasks": [
        {
          "id": "uuid",
          "name": "Code Review",
          "totalHours": 2.0,
          "sessions": [
            {
              "id": "uuid",
              "startedAt": "2026-04-24T08:00:00.000Z",
              "stoppedAt": "2026-04-24T10:00:00.000Z",
              "duration": 7200,
              "description": "Reviewed PR #42"
            }
          ]
        }
      ]
    },
    {
      "id": null,
      "name": null,
      "totalHours": 1.5,
      "tasks": [
        {
          "id": "uuid",
          "name": "Personal Reading",
          "totalHours": 1.5,
          "sessions": [
            {
              "id": "uuid",
              "startedAt": "2026-04-24T14:00:00.000Z",
              "stoppedAt": "2026-04-24T15:30:00.000Z",
              "duration": 5400,
              "description": "Read NestJS docs"
            }
          ]
        }
      ]
    }
  ]
}
```

**200 Response (no activity):**

```json
{
  "date": "2026-04-24",
  "totalHours": 0,
  "projectCount": 2,
  "projects": []
}
```

---

## Projects

### POST /projects

Create a new project. The authenticated user becomes the PM/owner.

**Permission:** `project:create` (project_manager)

**Request Body:**

```json
{
  "name": "string",
  "description": "string (optional)"
}
```

**Responses:**

| Status | Description     |
| ------ | --------------- |
| 201    | Project created |

**201 Response:**

```json
{
  "id": "uuid",
  "name": "Daily Tracker",
  "description": "A productivity tracking app",
  "status": "open",
  "ownerId": "uuid",
  "createdAt": "2026-04-24T00:00:00.000Z"
}
```

---

### GET /projects

List all projects the authenticated user is part of. Admin sees all projects.

**Permission:** `project:read` (all roles)

**Responses:**

| Status | Description      |
| ------ | ---------------- |
| 200    | List of projects |

**200 Response:**

```json
[
  {
    "id": "uuid",
    "name": "Daily Tracker",
    "status": "open",
    "role": "pm",
    "memberCount": 3,
    "createdAt": "2026-04-24T00:00:00.000Z"
  }
]
```

---

### GET /projects/:id

Get full project details including members. Requires project membership (admin can view any).

**Permission:** `project:read` (all roles)

**Path Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| id   | uuid | Project ID  |

**Responses:**

| Status | Description       |
| ------ | ----------------- |
| 200    | Project details   |
| 404    | Project not found |

**200 Response:**

```json
{
  "id": "uuid",
  "name": "Daily Tracker",
  "description": "A productivity tracking app",
  "status": "open",
  "ownerId": "uuid",
  "members": [
    {
      "id": "uuid",
      "userId": "uuid",
      "username": "admin",
      "role": "pm",
      "joinedAt": "2026-04-24T00:00:00.000Z"
    }
  ],
  "createdAt": "2026-04-24T00:00:00.000Z"
}
```

---

### PATCH /projects/:id/close

Close a project, making it read-only. Contextual: must be PM of that project.

**Permission:** `project:close` (project_manager)

**Path Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| id   | uuid | Project ID  |

**Responses:**

| Status | Description       |
| ------ | ----------------- |
| 200    | Project closed    |
| 403    | Not a PM          |
| 404    | Project not found |

**200 Response:**

```json
{
  "id": "uuid",
  "status": "closed"
}
```

---

### PATCH /projects/:id/reopen

Reopen a closed project. Contextual: must be PM of that project.

**Permission:** `project:reopen` (project_manager)

**Path Parameters:**

| Name | Type | Description |
| ---- | ---- | ----------- |
| id   | uuid | Project ID  |

**Responses:**

| Status | Description       |
| ------ | ----------------- |
| 200    | Project reopened  |
| 403    | Not a PM          |
| 404    | Project not found |

**200 Response:**

```json
{
  "id": "uuid",
  "status": "open"
}
```

---

## Project Members

### POST /projects/:projectId/members

Add a user as a member to the project. Contextual: must be PM of that project.

**Permission:** `member:add` (project_manager)

**Path Parameters:**

| Name      | Type | Description |
| --------- | ---- | ----------- |
| projectId | uuid | Project ID  |

**Request Body:**

```json
{
  "userId": "uuid"
}
```

**Responses:**

| Status | Description              |
| ------ | ------------------------ |
| 201    | Member added             |
| 403    | Not a PM                 |
| 409    | User is already a member |

**201 Response:**

```json
{
  "id": "uuid",
  "userId": "uuid",
  "role": "member",
  "joinedAt": "2026-04-24T00:00:00.000Z"
}
```

---

### DELETE /projects/:projectId/members/:userId

Remove a member from the project. Cannot remove the PM. Contextual: must be PM of that project.

**Permission:** `member:remove` (project_manager)

**Path Parameters:**

| Name      | Type | Description       |
| --------- | ---- | ----------------- |
| projectId | uuid | Project ID        |
| userId    | uuid | User ID to remove |

**Responses:**

| Status | Description                  |
| ------ | ---------------------------- |
| 204    | Member removed               |
| 403    | Not a PM or cannot remove PM |
| 404    | Member not found             |

---

### GET /projects/:projectId/members

List all members of a project. Requires project membership (admin can view any).

**Permission:** `member:list` (all roles)

**Path Parameters:**

| Name      | Type | Description |
| --------- | ---- | ----------- |
| projectId | uuid | Project ID  |

**Responses:**

| Status | Description     |
| ------ | --------------- |
| 200    | List of members |

**200 Response:**

```json
[
  {
    "id": "uuid",
    "userId": "uuid",
    "username": "admin",
    "role": "pm",
    "joinedAt": "2026-04-24T00:00:00.000Z"
  }
]
```

---

### POST /projects/:projectId/leave-requests

Request to leave a project. PM cannot request to leave.

**Permission:** `leave-request:create` (team_member)

**Path Parameters:**

| Name      | Type | Description |
| --------- | ---- | ----------- |
| projectId | uuid | Project ID  |

**Responses:**

| Status | Description                    |
| ------ | ------------------------------ |
| 201    | Leave request created          |
| 403    | PM cannot request to leave     |
| 409    | Pending request already exists |

**201 Response:**

```json
{
  "id": "uuid",
  "projectId": "uuid",
  "userId": "uuid",
  "status": "pending",
  "createdAt": "2026-04-24T00:00:00.000Z"
}
```

---

### GET /projects/:projectId/leave-requests

List pending leave requests. Contextual: must be PM of that project.

**Permission:** `leave-request:list` (project_manager)

**Path Parameters:**

| Name      | Type | Description |
| --------- | ---- | ----------- |
| projectId | uuid | Project ID  |

**Responses:**

| Status | Description            |
| ------ | ---------------------- |
| 200    | List of leave requests |
| 403    | Not a PM               |

**200 Response:**

```json
[
  {
    "id": "uuid",
    "userId": "uuid",
    "username": "john",
    "status": "pending",
    "createdAt": "2026-04-24T00:00:00.000Z"
  }
]
```

---

### PATCH /projects/:projectId/leave-requests/:requestId

Approve or reject a leave request. Approving removes the member's access but preserves their data. Contextual: must be PM of that project.

**Permission:** `leave-request:manage` (project_manager)

**Path Parameters:**

| Name      | Type | Description      |
| --------- | ---- | ---------------- |
| projectId | uuid | Project ID       |
| requestId | uuid | Leave request ID |

**Request Body:**

```json
{
  "status": "approved | rejected"
}
```

**Responses:**

| Status | Description             |
| ------ | ----------------------- |
| 200    | Leave request updated   |
| 403    | Not a PM                |
| 404    | Leave request not found |

**200 Response:**

```json
{
  "id": "uuid",
  "status": "approved"
}
```

---

## Project Tasks

### POST /projects/:projectId/tasks

Create a task within a project. PM can assign to any member; team members can only self-assign.

**Permission:** `task:create` (project_manager, team_member)

**Path Parameters:**

| Name      | Type | Description |
| --------- | ---- | ----------- |
| projectId | uuid | Project ID  |

**Request Body:**

```json
{
  "name": "string",
  "assigneeId": "uuid (optional, defaults to self)"
}
```

**Responses:**

| Status | Description                    |
| ------ | ------------------------------ |
| 201    | Task created                   |
| 400    | Project is closed              |
| 403    | Members can only self-assign   |
| 409    | Duplicate task name in project |

**201 Response:**

```json
{
  "id": "uuid",
  "name": "Implement login page",
  "assigneeId": "uuid",
  "status": "active",
  "projectId": "uuid",
  "createdAt": "2026-04-24T00:00:00.000Z"
}
```

---

### GET /projects/:projectId/tasks

List all tasks in a project with assignee info, status, and activity indicators.

**Permission:** `task:read` (all roles)

**Path Parameters:**

| Name      | Type | Description |
| --------- | ---- | ----------- |
| projectId | uuid | Project ID  |

**Responses:**

| Status | Description   |
| ------ | ------------- |
| 200    | List of tasks |

**200 Response:**

```json
[
  {
    "id": "uuid",
    "name": "Implement login page",
    "assignee": {
      "id": "uuid",
      "username": "john"
    },
    "status": "active",
    "isInProgress": true,
    "sessionCount": 3
  }
]
```

---

### PATCH /projects/:projectId/tasks/:taskId/assign

Assign or reassign a task to a project member. Contextual: must be PM of that project.

**Permission:** `task:assign` (project_manager)

**Path Parameters:**

| Name      | Type | Description |
| --------- | ---- | ----------- |
| projectId | uuid | Project ID  |
| taskId    | uuid | Task ID     |

**Request Body:**

```json
{
  "assigneeId": "uuid"
}
```

**Responses:**

| Status | Description       |
| ------ | ----------------- |
| 200    | Task assigned     |
| 400    | Project is closed |
| 403    | Not a PM          |
| 404    | Task not found    |

**200 Response:**

```json
{
  "id": "uuid",
  "assigneeId": "uuid"
}
```

---

### PATCH /projects/:projectId/tasks/:taskId/archive

Archive a task within a project.

**Permission:** `task:archive` (project_manager, team_member)

**Path Parameters:**

| Name      | Type | Description |
| --------- | ---- | ----------- |
| projectId | uuid | Project ID  |
| taskId    | uuid | Task ID     |

**Responses:**

| Status | Description       |
| ------ | ----------------- |
| 200    | Task archived     |
| 400    | Project is closed |
| 404    | Task not found    |

**200 Response:**

```json
{
  "id": "uuid",
  "status": "archived"
}
```

---

## Project Dashboard

### GET /projects/:projectId/dashboard

Get project monitoring dashboard with team activity. Defaults to current week if no date range provided.

**Permission:** `dashboard:read` (all roles, admin can view any project)

**Path Parameters:**

| Name      | Type | Description |
| --------- | ---- | ----------- |
| projectId | uuid | Project ID  |

**Query Parameters:**

| Name | Type   | Required | Description           |
| ---- | ------ | -------- | --------------------- |
| from | string | No       | Start date YYYY-MM-DD |
| to   | string | No       | End date YYYY-MM-DD   |

**Responses:**

| Status | Description    |
| ------ | -------------- |
| 200    | Dashboard data |
| 403    | Not a PM       |

**200 Response:**

```json
{
  "project": {
    "id": "uuid",
    "name": "Daily Tracker",
    "status": "work_in_progress"
  },
  "members": [
    {
      "id": "uuid",
      "username": "john",
      "totalHours": 5.5,
      "taskCount": 2,
      "isActive": true,
      "tasks": [
        {
          "id": "uuid",
          "name": "Implement login page",
          "isInProgress": true,
          "totalHours": 3.0,
          "sessions": [
            {
              "id": "uuid",
              "startedAt": "2026-04-24T08:00:00.000Z",
              "stoppedAt": "2026-04-24T11:00:00.000Z",
              "duration": 10800,
              "description": "Built login form and validation"
            }
          ]
        }
      ]
    }
  ]
}
```
