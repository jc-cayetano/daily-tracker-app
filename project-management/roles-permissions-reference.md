# Daily Tracker — Roles & Permissions Reference

This document serves as the source of truth for roles and permissions. The frontend should use this to hardcode permission constants and role-permission mappings.

---

## Roles

```typescript
enum UserRole {
  ADMIN = 'admin',
  PROJECT_MANAGER = 'project_manager',
  TEAM_MEMBER = 'team_member',
}
```

---

## Permissions

```typescript
enum Permission {
  // Auth
  AUTH_PROFILE = 'auth:profile',

  // Users
  USER_MANAGE = 'user:manage',
  USER_SEARCH = 'user:search',

  // Projects
  PROJECT_CREATE = 'project:create',
  PROJECT_READ = 'project:read',
  PROJECT_CLOSE = 'project:close',
  PROJECT_REOPEN = 'project:reopen',

  // Members
  MEMBER_ADD = 'member:add',
  MEMBER_REMOVE = 'member:remove',
  MEMBER_LIST = 'member:list',

  // Leave Requests
  LEAVE_REQUEST_CREATE = 'leave-request:create',
  LEAVE_REQUEST_LIST = 'leave-request:list',
  LEAVE_REQUEST_MANAGE = 'leave-request:manage',

  // Tasks
  TASK_CREATE = 'task:create',
  TASK_READ = 'task:read',
  TASK_ASSIGN = 'task:assign',
  TASK_ARCHIVE = 'task:archive',
  TASK_RESTORE = 'task:restore',

  // Time Logs
  TIME_LOG_CREATE = 'time-log:create',
  TIME_LOG_MANAGE = 'time-log:manage',
  TIME_LOG_READ = 'time-log:read',

  // Dashboard
  DASHBOARD_READ = 'dashboard:read',

  // Daily Summary
  DAILY_SUMMARY_READ = 'daily-summary:read',
}
```

---

## Role-Permission Map

```typescript
const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  admin: [
    'user:manage',
    'user:search',
    'auth:profile',
    'project:read',
    'task:read',
    'member:list',
    'dashboard:read',
  ],
  project_manager: [
    'user:search',
    'auth:profile',
    'project:create',
    'project:read',
    'project:close',
    'project:reopen',
    'member:add',
    'member:remove',
    'member:list',
    'leave-request:list',
    'leave-request:manage',
    'task:create',
    'task:read',
    'task:assign',
    'task:archive',
    'task:restore',
    'time-log:create',
    'time-log:manage',
    'time-log:read',
    'dashboard:read',
    'daily-summary:read',
  ],
  team_member: [
    'user:search',
    'auth:profile',
    'project:read',
    'member:list',
    'leave-request:create',
    'task:create',
    'task:read',
    'task:archive',
    'task:restore',
    'time-log:create',
    'time-log:manage',
    'time-log:read',
    'dashboard:read',
    'daily-summary:read',
  ],
};
```

---

## Permission Matrix

| Permission | `admin` | `project_manager` | `team_member` |
| --- | :---: | :---: | :---: |
| `auth:profile` | ✅ | ✅ | ✅ |
| `user:manage` | ✅ | ❌ | ❌ |
| `user:search` | ✅ | ✅ | ✅ |
| `project:create` | ❌ | ✅ | ❌ |
| `project:read` | ✅ | ✅ | ✅ |
| `project:close` | ❌ | ✅ | ❌ |
| `project:reopen` | ❌ | ✅ | ❌ |
| `member:add` | ❌ | ✅ | ❌ |
| `member:remove` | ❌ | ✅ | ❌ |
| `member:list` | ✅ | ✅ | ✅ |
| `leave-request:create` | ❌ | ❌ | ✅ |
| `leave-request:list` | ❌ | ✅ | ❌ |
| `leave-request:manage` | ❌ | ✅ | ❌ |
| `task:create` | ❌ | ✅ | ✅ |
| `task:read` | ✅ | ✅ | ✅ |
| `task:assign` | ❌ | ✅ | ❌ |
| `task:archive` | ❌ | ✅ | ✅ |
| `task:restore` | ❌ | ✅ | ✅ |
| `time-log:create` | ❌ | ✅ | ✅ |
| `time-log:manage` | ❌ | ✅ | ✅ |
| `time-log:read` | ❌ | ✅ | ✅ |
| `dashboard:read` | ✅ | ✅ | ✅ |
| `daily-summary:read` | ❌ | ✅ | ✅ |

**Total: 23 permissions** — Admin: 7, Project Manager: 21, Team Member: 14

---

## Frontend Usage Example

```typescript
// Store permissions from GET /auth/me response
const { permissions } = authState;

// Helper function
function hasPermission(permission: Permission): boolean {
  return permissions.includes(permission);
}

// Conditional rendering
if (hasPermission('project:create')) {
  showCreateProjectButton();
}

if (hasPermission('task:assign')) {
  showAssigneeDropdown();
} else {
  autoAssignToSelf();
}

if (hasPermission('user:manage')) {
  showUserManagementNav();
}
```

---

## Important Notes

1. **Always use the `permissions` array from `GET /auth/me`** — don't derive permissions from the role on the frontend. The backend is the source of truth.

2. **The permission check is additive** — if the backend adds a new permission to a role, the frontend will receive it automatically via `/auth/me`.

3. **Project-level role (`pm` / `member`) is separate** — it comes from `GET /projects` response and is used for contextual checks within a specific project (e.g., only the PM of *that* project can close it).

4. **If permissions change for a role**, existing tokens will still carry the old role. The `/auth/me` endpoint resolves permissions server-side from the role in the token, so permissions are always current. However, if a user's role itself changes, they need to re-login to get a new token.
