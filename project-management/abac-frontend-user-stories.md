# Daily Tracker — Frontend ABAC & User Management User Stories

## Overview

These stories cover the frontend integration of the ABAC permission system and the admin User Management module. Refer to `frontend-integration-guide.md` for the full integration spec.

---

## EP-12: Frontend ABAC Integration

### US-12.F01: Update auth types and login flow

**As a** user,
**I want** the login flow to fetch my identity and permissions after authentication,
**So that** the app knows what I can access.

**Story Points:** 3

**Acceptance Criteria:**

- `LoginResponse` type updated to `{ token }` (user object removed)
- After login, `GET /auth/me` is called to fetch `{ id, username, role, permissions[] }`
- `User` type updated to include `role` and `permissions`
- Token and user identity (with permissions) are stored in `authStorage`
- `useAuth` composable exposes the full user identity including permissions

---

### US-12.F02: Create permission constants and composable

**As a** developer,
**I want** typed permission constants and a `usePermissions` composable,
**So that** components can check permissions with type safety and without hardcoding strings.

**Story Points:** 2

**Acceptance Criteria:**

- A `Permission` enum is defined in the frontend matching the backend's 23 permissions from `roles-permissions-reference.md`
- `usePermissions()` returns a `hasPermission(permission: Permission)` function
- `hasPermission` checks against the `permissions` array from the current user
- Returns `false` if no user is authenticated
- Does not hardcode role checks — always uses the permissions array from `GET /auth/me`

---

### US-12.F03: Permission-based navigation

**As a** user,
**I want** the navigation menu to only show items I have access to,
**So that** I don't see links to pages I can't use.

**Story Points:** 2

**Acceptance Criteria:**

- Dashboard link is always visible (all authenticated users)
- Tasks link is visible when user has `task:read` (hides for admin since admin lacks `task:create`, but `task:read` is available — show it)
- Projects link is visible when user has `project:read`
- User Management link is visible when user has `user:manage`
- Logout is always visible
- Navigation items use the `Permission` enum for checks

---

### US-12.F04: Permission-based project controls

**As a** user,
**I want** project actions to be shown or hidden based on my permissions,
**So that** I only see controls I'm authorized to use.

**Story Points:** 3

**Acceptance Criteria:**

- "Create Project" button visible only with `project:create`
- "Close Project" button visible only with `project:close` AND user is PM of that project
- "Reopen Project" button visible only with `project:reopen` AND user is PM of that project
- "Add Member" button visible only with `member:add`
- "Remove Member" action visible only with `member:remove`
- "Request to Leave" button visible only with `leave-request:create`
- Leave requests section visible only with `leave-request:list`
- "Dashboard" link visible only with `dashboard:read`

---

### US-12.F05: Permission-based task controls

**As a** user,
**I want** task actions to be shown or hidden based on my permissions,
**So that** I only see task controls I'm authorized to use.

**Story Points:** 2

**Acceptance Criteria:**

- "Create Task" button visible only with `task:create`
- Assignee dropdown visible only with `task:assign` (PM sees dropdown, member auto-assigns to self)
- "Archive Task" action visible only with `task:archive`
- "Restore Task" action visible only with `task:restore`
- "Start Timer" button visible only with `time-log:create`
- Pause/Resume/Stop buttons visible only with `time-log:manage`

---

### US-12.F06: Permission-based daily summary

**As a** user,
**I want** the dashboard to only show when I have the daily summary permission,
**So that** admin users see an appropriate landing page.

**Story Points:** 1

**Acceptance Criteria:**

- Dashboard page content visible only with `daily-summary:read`
- Users without `daily-summary:read` (admin) see a different landing page or redirect

---

### US-12.F07: Handle 403 Forbidden responses

**As a** user,
**I want** to see a clear error message when I lack permission for an action,
**So that** I understand why the action failed without being logged out.

**Story Points:** 2

**Acceptance Criteria:**

- 403 responses show an error toast: "You don't have permission to perform this action"
- 403 does NOT redirect to login (only 401 does)
- The user stays on the current page
- The API client distinguishes between 401 and 403

---

### US-12.F08: Display user role in navbar

**As a** user,
**I want** to see my role displayed alongside my username in the navbar,
**So that** I know what role I'm operating under.

**Story Points:** 1

**Acceptance Criteria:**

- Navbar shows username and role badge (e.g., "admin", "PM", "Member")
- Role is read from the `useAuth` composable

---

## EP-13: User Management (Admin Frontend)

### US-13.F01: User management page

**As an** admin,
**I want** a dedicated page to view all users in the system,
**So that** I can manage user accounts.

**Story Points:** 3

**Acceptance Criteria:**

- `/users` page is accessible only to users with `user:manage` permission
- Page shows a list of all users with username, role, and created date
- Users are fetched from `GET /users` (without search param, admin gets full list)
- Route is protected — users without `user:manage` are redirected

---

### US-13.F02: Create user

**As an** admin,
**I want** to create new user accounts with a username, password, and role,
**So that** I can onboard new team members.

**Story Points:** 3

**Acceptance Criteria:**

- A "Create User" button opens an inline form or dialog
- Form collects: username (required), password (required, min 6 chars), role (required, dropdown)
- Role options: Admin, Project Manager, Team Member
- Submitting calls `POST /users`
- Success toast on creation, error toast on duplicate username (409)
- New user appears in the list

---

### US-13.F03: Edit user

**As an** admin,
**I want** to edit a user's username, password, or role,
**So that** I can update user accounts as needed.

**Story Points:** 3

**Acceptance Criteria:**

- Each user row has an edit action
- Clicking edit opens a form pre-filled with the user's current username and role
- Password field is optional (only updated if filled)
- Submitting calls `PATCH /users/:id`
- Success toast on update, error toast on duplicate username (409)
- User list updates with the new values

---

### US-13.F04: Delete user

**As an** admin,
**I want** to delete a user account,
**So that** I can remove users who no longer need access.

**Story Points:** 2

**Acceptance Criteria:**

- Each user row has a delete action (except the current admin's own row)
- A confirmation dialog appears before deleting
- Submitting calls `DELETE /users/:id`
- Success toast on deletion
- User is removed from the list
- Admin cannot delete their own account (button hidden or disabled)

---

### US-13.F05: User management types and service

**As a** developer,
**I want** typed interfaces and a service for user management API calls,
**So that** the user management page has proper type safety.

**Story Points:** 2

**Acceptance Criteria:**

- `UserDetail` type: `{ id, username, role, createdAt }`
- `CreateUserPayload` type: `{ username, password, role }`
- `UpdateUserPayload` type: `{ username?, password?, role? }`
- `userManagementService` with: list, getById, create, update, delete methods
- All methods use proper generic types (no `unknown` or `any`)

---

## Frontend ABAC & User Management Summary

| Epic                          | Story Count | Total Points |
| ----------------------------- | ----------- | ------------ |
| EP-12: Frontend ABAC          | 8           | 16           |
| EP-13: User Management (Admin) | 5          | 13           |
| **Total**                     | **13**      | **29**       |
