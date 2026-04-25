# Daily Tracker — User Management & ABAC Plan

## Overview

This document defines the Attribute-Based Access Control (ABAC) system for the Daily Tracker API. The system introduces global user roles with a permission-based authorization layer using a `resource:action` format.

---

## User Roles

| Role | Description |
| --- | --- |
| `admin` | System administrator. Manages users. Read-only access to projects and dashboards. Cannot perform project, task, or timer operations. |
| `project_manager` | Creates and manages projects, invites members, creates and assigns tasks, tracks time, and monitors team activity. |
| `team_member` | Accepts project invites, creates self-assigned tasks, tracks time, adds session descriptions, and views dashboards. |

---

## Role Capabilities

### Admin

- Create, view, and manage all user accounts
- Search users
- View all projects (read-only)
- View all project member lists (read-only)
- View project dashboards (read-only)
- View own profile
- Cannot create projects, tasks, or time logs
- Cannot close/reopen projects
- Cannot manage project members or leave requests

### Project Manager

- Create new projects (becomes PM of that project)
- Close and reopen own projects
- View projects they belong to
- Add and remove members from own projects
- View and manage leave requests for own projects
- Create tasks in own projects (can assign to any member)
- Assign and reassign tasks in own projects
- Archive and restore tasks in own projects
- Start, pause, resume, and stop time logs on own tasks
- Add and edit session descriptions
- View project dashboards for own projects
- View personal daily summary
- Search users (for inviting to projects)
- View own profile

### Team Member

- View projects they belong to
- Request to leave a project
- Create tasks in projects they belong to (self-assigned only)
- Archive and restore own tasks
- Start, pause, resume, and stop time logs on assigned tasks
- Add and edit session descriptions on own sessions
- View project dashboards for projects they belong to
- View personal daily summary
- View own profile

---

## Permission Format

Permissions follow the `resource:action` pattern:

```
<resource>:<action>
```

Examples: `project:create`, `task:assign`, `time-log:manage`

---

## Permission Map

| Permission | Admin | Project Manager | Team Member | Description |
| --- | --- | --- | --- | --- |
| `user:manage` | ✅ | ❌ | ❌ | Create, update, delete user accounts |
| `user:search` | ✅ | ✅ | ✅ | Search users by username |
| `auth:profile` | ✅ | ✅ | ✅ | View own profile (GET /auth/me) |
| `project:create` | ❌ | ✅ | ❌ | Create a new project |
| `project:read` | ✅ | ✅ | ✅ | View project list and details |
| `project:close` | ❌ | ✅ | ❌ | Close a project (contextual: must be PM of that project) |
| `project:reopen` | ❌ | ✅ | ❌ | Reopen a project (contextual: must be PM of that project) |
| `member:add` | ❌ | ✅ | ❌ | Add members to a project (contextual: must be PM of that project) |
| `member:remove` | ❌ | ✅ | ❌ | Remove members from a project (contextual: must be PM of that project) |
| `member:list` | ✅ | ✅ | ✅ | View project member list |
| `leave-request:create` | ❌ | ❌ | ✅ | Request to leave a project |
| `leave-request:list` | ❌ | ✅ | ❌ | View pending leave requests (contextual: must be PM of that project) |
| `leave-request:manage` | ❌ | ✅ | ❌ | Approve or reject leave requests (contextual: must be PM of that project) |
| `task:create` | ❌ | ✅ | ✅ | Create a task (team member: self-assigned only) |
| `task:read` | ✅ | ✅ | ✅ | View task list |
| `task:assign` | ❌ | ✅ | ❌ | Assign or reassign a task to a member |
| `task:archive` | ❌ | ✅ | ✅ | Archive a task |
| `task:restore` | ❌ | ✅ | ✅ | Restore an archived task |
| `time-log:create` | ❌ | ✅ | ✅ | Start a time log session |
| `time-log:manage` | ❌ | ✅ | ✅ | Pause, resume, stop a session and update description |
| `time-log:read` | ❌ | ✅ | ✅ | View active session |
| `dashboard:read` | ✅ | ✅ | ✅ | View project monitoring dashboard |
| `daily-summary:read` | ❌ | ✅ | ✅ | View personal daily summary |

---

## Authorization Layers

The system uses two layers of authorization:

### Layer 1: Global Role Permission (ABAC Guard)

Checks if the user's global role has the required permission for the endpoint. This is handled by the `PermissionsGuard` and `@Permissions()` decorator.

Example: A `team_member` cannot access `POST /projects` because they lack `project:create`.

### Layer 2: Contextual Ownership Check (Service Layer)

For project-scoped operations, the service layer additionally verifies:

- **Project membership** — Is the user a member of this project?
- **Project role** — Is the user the PM of this project? (for PM-only actions like close, assign, manage members)
- **Resource ownership** — Is this the user's own task/session? (for team member self-assignment and description edits)

Example: A `project_manager` has `project:close` permission globally, but the service still checks they are the PM of *that specific project*.

---

## Endpoint Permission Mapping

### Auth

| Endpoint | Permission | Response |
| --- | --- | --- |
| POST /auth/login | Public (no auth required) | `{ token }` |
| GET /auth/me | `auth:profile` | `{ id, username, role, permissions[] }` |

### Users

| Endpoint | Permission |
| --- | --- |
| GET /users?search= | `user:search` |

### Personal Tasks

| Endpoint | Permission |
| --- | --- |
| POST /tasks | `task:create` |
| GET /tasks | `task:read` |
| PATCH /tasks/:id/archive | `task:archive` |
| PATCH /tasks/:id/restore | `task:restore` |

### Time Logs

| Endpoint | Permission |
| --- | --- |
| POST /time-logs | `time-log:create` |
| PATCH /time-logs/:id/pause | `time-log:manage` |
| PATCH /time-logs/:id/resume | `time-log:manage` |
| PATCH /time-logs/:id/stop | `time-log:manage` |
| PATCH /time-logs/:id | `time-log:manage` |
| GET /time-logs/active | `time-log:read` |

### Daily Summary

| Endpoint | Permission |
| --- | --- |
| GET /daily-summary | `daily-summary:read` |

### Projects

| Endpoint | Permission | Contextual Check |
| --- | --- | --- |
| POST /projects | `project:create` | — |
| GET /projects | `project:read` | Returns only user's projects (admin sees all) |
| GET /projects/:id | `project:read` | Must be a member (admin can view any) |
| PATCH /projects/:id/close | `project:close` | Must be PM of that project |
| PATCH /projects/:id/reopen | `project:reopen` | Must be PM of that project |

### Project Members

| Endpoint | Permission | Contextual Check |
| --- | --- | --- |
| POST /projects/:id/members | `member:add` | Must be PM of that project |
| DELETE /projects/:id/members/:userId | `member:remove` | Must be PM of that project |
| GET /projects/:id/members | `member:list` | Must be a member (admin can view any) |

### Leave Requests

| Endpoint | Permission | Contextual Check |
| --- | --- | --- |
| POST /projects/:id/leave-requests | `leave-request:create` | Must be a member of that project |
| GET /projects/:id/leave-requests | `leave-request:list` | Must be PM of that project |
| PATCH /projects/:id/leave-requests/:requestId | `leave-request:manage` | Must be PM of that project |

### Project Tasks

| Endpoint | Permission | Contextual Check |
| --- | --- | --- |
| POST /projects/:id/tasks | `task:create` | Must be a member; team member can only self-assign |
| GET /projects/:id/tasks | `task:read` | Must be a member (admin can view any) |
| PATCH /projects/:id/tasks/:taskId/assign | `task:assign` | Must be PM of that project |
| PATCH /projects/:id/tasks/:taskId/archive | `task:archive` | Must be a member |

### Project Dashboard

| Endpoint | Permission | Contextual Check |
| --- | --- | --- |
| GET /projects/:id/dashboard | `dashboard:read` | Must be a member (admin can view any) |

---

## Implementation Plan

### 1. Update User Entity

Add a `role` field to the User entity:

```typescript
enum UserRole {
  ADMIN = 'admin',
  PROJECT_MANAGER = 'project_manager',
  TEAM_MEMBER = 'team_member',
}
```

### 2. Create Permission Map

Create `src/auth/permissions.ts` defining the role-to-permission mapping:

```typescript
const ROLE_PERMISSIONS = {
  admin: ['user:manage', 'user:search', 'auth:profile', 'project:read', 'task:read', 'member:list', 'dashboard:read'],
  project_manager: ['user:search', 'auth:profile', 'project:create', 'project:read', 'project:close', 'project:reopen', ...],
  team_member: ['user:search', 'auth:profile', 'project:read', 'task:create', 'task:read', ...],
};
```

### 3. Create @Permissions() Decorator

Custom decorator to annotate controller methods with required permissions:

```typescript
@Permissions('project:create')
@Post()
create() { ... }
```

### 4. Create PermissionsGuard

Guard that reads the `@Permissions()` metadata and checks the user's role against the permission map. Runs after `JwtAuthGuard`.

### 5. Update JWT Payload

Include `role` in the JWT payload so the guard can check permissions without a database query:

```typescript
{ sub: user.id, username: user.username, role: user.role }
```

### 6. Update Auth Endpoints

**POST /auth/login** — Returns token only (lightweight):

```json
{ "token": "..." }
```

**GET /auth/me** — Returns full user identity with permissions (resolved from role via `ROLE_PERMISSIONS` map):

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

**Frontend flow:**

1. Login → store token
2. Call `GET /auth/me` → get user identity + permissions, store in app state
3. On app relaunch → call `GET /auth/me` with stored token to restore session
4. Use `permissions` array to show/hide UI elements dynamically

The `role` in the JWT payload is used by the `PermissionsGuard` server-side. The `permissions` array in the `/auth/me` response is for the frontend to render the UI — the frontend never needs to hardcode role-to-permission mappings.

### 7. Update Seed Script

Assign roles to seed users:

| Username | Role |
| --- | --- |
| admin | `admin` |
| john | `project_manager` |
| jane | `team_member` |

### 8. Apply to All Controllers

Replace `@UseGuards(JwtAuthGuard)` with `@UseGuards(JwtAuthGuard, PermissionsGuard)` and add `@Permissions()` to each endpoint.

---

## Seed Users

| Username | Password | Role |
| --- | --- | --- |
| admin | password123 | `admin` |
| john | password123 | `project_manager` |
| jane | password123 | `team_member` |

---

## Future Considerations

- **User management endpoints** (admin only): CRUD for user accounts
- **Role assignment**: Admin can change user roles
- **Permission overrides**: Per-project permission overrides for specific users
- **Audit logging**: Track who performed what action and when
