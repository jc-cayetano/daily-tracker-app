# Daily Tracker — Frontend Integration Guide

## Overview

This document outlines what the frontend needs to implement and anticipate based on the backend's ABAC system, authentication flow, and API structure.

---

## Authentication Flow

### Login

1. Call `POST /auth/login` with `{ username, password }`
2. Receive `{ token }` — store it securely (e.g., Tauri store, localStorage)
3. Immediately call `GET /auth/me` with the token to get user identity and permissions
4. Store the identity response in app state

### Session Restore (App Relaunch)

1. Check if a stored token exists
2. Call `GET /auth/me` with the stored token
3. If successful — restore session with the returned identity and permissions
4. If 401 — token expired, redirect to login

### Logout

1. Clear the stored token and app state
2. Redirect to `/login`

---

## User Identity Response

`GET /auth/me` returns everything the frontend needs:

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

- `role` — Display purposes (e.g., role badge, sidebar label)
- `permissions` — Use for conditional rendering of UI elements

---

## Permission-Based UI Rendering

Use the `permissions` array from `/auth/me` to show/hide UI elements. Never hardcode role checks — always check permissions.

```typescript
const canCreateProject = permissions.includes('project:create');
const canManageUsers = permissions.includes('user:manage');
const canCreateTask = permissions.includes('task:create');
```

### Navigation / Sidebar

| Item | Show When |
| --- | --- |
| Dashboard (`/`) | Always (all authenticated users) |
| Projects (`/projects`) | `project:read` |
| User Management (`/users`) | `user:manage` |
| Logout | Always |

### Project List Page (`/projects`)

| Element | Show When |
| --- | --- |
| "Create Project" button | `project:create` |
| Project cards/rows | Always (API returns only accessible projects) |

### Project Detail Page (`/projects/:id`)

| Element | Show When |
| --- | --- |
| "Close Project" button | `project:close` AND user is PM of this project (check `role` from `GET /projects` response) |
| "Reopen Project" button | `project:reopen` AND user is PM of this project |
| "Add Member" button | `member:add` |
| "Remove Member" action | `member:remove` |
| "Request to Leave" button | `leave-request:create` |
| Leave requests section | `leave-request:list` |
| "Dashboard" tab/link | `dashboard:read` |
| "Create Task" form | `task:create` |
| "Assign Task" action | `task:assign` |
| "Archive Task" action | `task:archive` |

### Task Creation

| Behavior | Condition |
| --- | --- |
| Show assignee dropdown (any member) | `task:assign` (project_manager) |
| Auto-assign to self, no dropdown | No `task:assign` (team_member) |

### Timer Controls

| Element | Show When |
| --- | --- |
| Start timer button | `time-log:create` |
| Pause/Resume/Stop buttons | `time-log:manage` |
| Active timer display | `time-log:read` |

### Daily Summary

| Element | Show When |
| --- | --- |
| Dashboard page content | `daily-summary:read` |

### User Management (`/users`)

| Element | Show When |
| --- | --- |
| Entire page | `user:manage` |
| Create user form | `user:manage` |
| Edit user action | `user:manage` |
| Delete user action | `user:manage` |

---

## Handling 403 Responses

Any endpoint can return `403 Forbidden` if the user lacks the required permission:

```json
{
  "statusCode": 403,
  "message": "Insufficient permissions",
  "error": "Forbidden"
}
```

The frontend should:

1. Show an error toast: "You don't have permission to perform this action"
2. Do NOT redirect to login (403 ≠ 401)
3. Optionally hide the UI element that triggered the action (defensive, since it should already be hidden via permissions)

### 403 vs 401

| Status | Meaning | Frontend Action |
| --- | --- | --- |
| 401 | Token missing/expired | Redirect to login |
| 403 | Valid token, insufficient permissions | Show error toast, stay on page |

---

## Project-Level Role Context

The `GET /projects` response includes the user's role per project:

```json
[
  {
    "id": "uuid",
    "name": "Daily Tracker",
    "status": "open",
    "role": "pm",
    "memberCount": 3
  }
]
```

Use this `role` field for project-scoped UI decisions:

- `role: "pm"` — Show PM-only controls (close, reopen, manage members, assign tasks, approve leave requests)
- `role: "member"` — Show member controls (request to leave, create self-assigned tasks)

This is separate from the global `permissions` array. A user might have `project:close` permission globally (they're a project_manager) but can only close projects where they are the PM.

---

## Closed Project Behavior

When a project has `status: "closed"`:

- Show a "Closed" banner/badge
- Disable all write actions: task creation, timer start, member management
- All data remains visible in read-only mode
- Only the PM sees the "Reopen" button

---

## Daily Summary Structure

The daily summary groups tasks by project:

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
      "tasks": [...]
    },
    {
      "id": null,
      "name": null,
      "totalHours": 1.5,
      "tasks": [...]
    }
  ]
}
```

- Projects with `id: null` and `name: null` are personal tasks (not tied to any project)
- Display personal tasks under a "Personal" or "No Project" heading
- Each task is expandable to show individual sessions

---

## Timer Overlay (Tauri)

The timer overlay window should:

1. On app launch — call `GET /time-logs/active` to check for a running/paused session
2. If active session exists — show the overlay with pause/done controls
3. Keep overlay and main window in sync via Tauri events
4. After stopping — show the session reflection dialog (description prompt)

---

## Error Response Format

All API errors follow this format:

```json
{
  "statusCode": 400,
  "message": "Description of the error",
  "error": "Bad Request"
}
```

Common status codes to handle:

| Status | Meaning | Example |
| --- | --- | --- |
| 400 | Bad request / validation error | "Project is closed", "Only a running session can be paused" |
| 401 | Unauthorized | Token missing or expired |
| 403 | Forbidden | Insufficient permissions |
| 404 | Not found | Resource doesn't exist or user lacks access |
| 409 | Conflict | Duplicate name, active session exists |

---

## Seed Users for Testing

| Username | Password | Role | Permissions |
| --- | --- | --- | --- |
| admin | password123 | `admin` | User management, read-only project/dashboard access |
| john | password123 | `project_manager` | Full project/task/timer operations |
| jane | password123 | `team_member` | Join projects, self-assigned tasks, timer operations |

---

## API Base URL

- Local: `http://localhost:3000`
- Production: Your Railway deployment URL
- Swagger docs: `{base_url}/api`
