# Daily Tracker — ABAC User Stories (Backend)

## Overview

These stories cover the implementation of Attribute-Based Access Control (ABAC) with global user roles and a `resource:action` permission system. Refer to `user-management-plan.md` for the full permission map and design.

---

## EP-12: User Roles & ABAC

### US-12.01: Add global role to User entity

**As a** system,
**I want to** assign a global role to each user,
**So that** the system can determine what actions a user is allowed to perform.

**Story Points:** 2

**Acceptance Criteria:**

- User entity has a `role` field with enum values: `admin`, `project_manager`, `team_member`
- Default role for new users is `team_member`
- Role is stored in the database and included in the JWT payload
- Existing users without a role default to `team_member`

---

### US-12.02: Create permission map and decorator

**As a** system,
**I want to** define a role-to-permission mapping and a decorator to annotate endpoints,
**So that** permissions can be declared and enforced consistently.

**Story Points:** 3

**Acceptance Criteria:**

- A `ROLE_PERMISSIONS` map defines all permissions per role using `resource:action` format
- A `@Permissions()` decorator is available to annotate controller methods with one or more required permissions
- Permissions are defined as listed in the user management plan (24 permissions across 3 roles)

---

### US-12.03: Create PermissionsGuard

**As a** system,
**I want to** enforce permission checks on every protected endpoint,
**So that** users can only access endpoints their role allows.

**Story Points:** 3

**Acceptance Criteria:**

- `PermissionsGuard` reads the `@Permissions()` metadata from the endpoint
- Guard extracts the user's role from the JWT payload
- Guard checks if the user's role has the required permission(s) in the `ROLE_PERMISSIONS` map
- Returns 403 Forbidden if the user lacks the required permission
- Endpoints without `@Permissions()` decorator are accessible to any authenticated user
- Guard runs after `JwtAuthGuard` (authentication before authorization)

---

### US-12.04: Update JWT payload and auth endpoints

**As a** system,
**I want to** include the user's role in the JWT token, simplify the login response, and enrich the profile endpoint,
**So that** the guard can check permissions from the token and the frontend can discover the user's identity and permissions from a single endpoint.

**Story Points:** 3

**Acceptance Criteria:**

- JWT payload includes `role` alongside `sub` and `username`
- `JwtStrategy` extracts `role` from the payload and attaches it to `req.user`
- `POST /auth/login` response returns token only: `{ token }`
- `GET /auth/me` response returns full identity with permissions:
  ```json
  {
    "id": "uuid",
    "username": "admin",
    "role": "admin",
    "permissions": ["user:manage", "user:search", "auth:profile", ...]
  }
  ```
- Permissions are resolved from the `ROLE_PERMISSIONS` map using the role in the JWT payload (no database query)
- The frontend calls `GET /auth/me` after login and on app relaunch to get identity and permissions

---

### US-12.05: Apply permissions to Auth and User endpoints

**As a** system,
**I want to** protect auth and user endpoints with the appropriate permissions,
**So that** only authorized roles can access them.

**Story Points:** 1

**Acceptance Criteria:**

- `POST /auth/login` remains public (no guard)
- `GET /auth/me` requires `auth:profile`
- `GET /users?search=` requires `user:search`
- All three roles can access these endpoints

---

### US-12.06: Apply permissions to Task and Time Log endpoints

**As a** system,
**I want to** protect personal task and time log endpoints with the appropriate permissions,
**So that** only project managers and team members can create tasks and track time.

**Story Points:** 2

**Acceptance Criteria:**

- `POST /tasks` requires `task:create`
- `GET /tasks` requires `task:read`
- `PATCH /tasks/:id/archive` requires `task:archive`
- `PATCH /tasks/:id/restore` requires `task:restore`
- `POST /time-logs` requires `time-log:create`
- `PATCH /time-logs/:id/pause`, `/resume`, `/stop` require `time-log:manage`
- `PATCH /time-logs/:id` (description) requires `time-log:manage`
- `GET /time-logs/active` requires `time-log:read`
- `GET /daily-summary` requires `daily-summary:read`
- Admin cannot access task, time log, or daily summary creation/management endpoints

---

### US-12.07: Apply permissions to Project endpoints

**As a** system,
**I want to** protect project endpoints with the appropriate permissions,
**So that** only project managers can create, close, and reopen projects.

**Story Points:** 2

**Acceptance Criteria:**

- `POST /projects` requires `project:create` (project manager only)
- `GET /projects` requires `project:read` (admin sees all projects)
- `GET /projects/:id` requires `project:read` (admin can view any; others must be a member)
- `PATCH /projects/:id/close` requires `project:close`
- `PATCH /projects/:id/reopen` requires `project:reopen`
- Service layer continues to enforce contextual PM check for close/reopen

---

### US-12.08: Apply permissions to Project Member and Leave Request endpoints

**As a** system,
**I want to** protect member management and leave request endpoints with the appropriate permissions,
**So that** only PMs can manage members and only team members can request to leave.

**Story Points:** 2

**Acceptance Criteria:**

- `POST /projects/:id/members` requires `member:add`
- `DELETE /projects/:id/members/:userId` requires `member:remove`
- `GET /projects/:id/members` requires `member:list`
- `POST /projects/:id/leave-requests` requires `leave-request:create` (team member only)
- `GET /projects/:id/leave-requests` requires `leave-request:list`
- `PATCH /projects/:id/leave-requests/:requestId` requires `leave-request:manage`
- Service layer continues to enforce contextual project membership and PM checks

---

### US-12.09: Apply permissions to Project Task and Dashboard endpoints

**As a** system,
**I want to** protect project task and dashboard endpoints with the appropriate permissions,
**So that** task assignment is restricted to PMs and dashboards are accessible to all members.

**Story Points:** 2

**Acceptance Criteria:**

- `POST /projects/:id/tasks` requires `task:create` (team member: self-assigned only enforced by service)
- `GET /projects/:id/tasks` requires `task:read`
- `PATCH /projects/:id/tasks/:taskId/assign` requires `task:assign` (PM only)
- `PATCH /projects/:id/tasks/:taskId/archive` requires `task:archive`
- `GET /projects/:id/dashboard` requires `dashboard:read` (admin can view any; others must be a member)
- Service layer continues to enforce contextual membership and closed project checks

---

### US-12.10: Update seed script with roles

**As a** system,
**I want to** seed users with their assigned roles,
**So that** the ABAC system can be tested immediately.

**Story Points:** 1

**Acceptance Criteria:**

- Seed user `admin` has role `admin`
- Seed user `john` has role `project_manager`
- Seed user `jane` has role `team_member`
- Existing seed users are updated if they already exist without a role

---

## EP-13: User Management (Admin)

### US-13.01: Admin user CRUD API endpoints

**As an** admin,
**I want to** create, view, update, and delete user accounts,
**So that** I can manage who has access to the system.

**Story Points:** 5

**Acceptance Criteria:**

- `POST /users` accepts `{ username, password, role }` and creates a new user (admin only)
- `GET /users` returns all users with id, username, role, and createdAt (admin only, extends existing search endpoint)
- `GET /users/:id` returns a single user's details (admin only)
- `PATCH /users/:id` accepts `{ username?, password?, role? }` and updates the user (admin only)
- `DELETE /users/:id` soft-deletes or deactivates the user (admin only)
- Duplicate usernames return 409
- Admin cannot delete themselves
- All endpoints require `user:manage` permission

---

## Backend ABAC Summary

| Epic | Story | Points |
| --- | --- | --- |
| EP-12 | US-12.01: Add global role to User entity | 2 |
| EP-12 | US-12.02: Create permission map and decorator | 3 |
| EP-12 | US-12.03: Create PermissionsGuard | 3 |
| EP-12 | US-12.04: Update JWT payload and auth endpoints | 3 |
| EP-12 | US-12.05: Apply permissions to Auth and User endpoints | 1 |
| EP-12 | US-12.06: Apply permissions to Task and Time Log endpoints | 2 |
| EP-12 | US-12.07: Apply permissions to Project endpoints | 2 |
| EP-12 | US-12.08: Apply permissions to Member and Leave Request endpoints | 2 |
| EP-12 | US-12.09: Apply permissions to Project Task and Dashboard endpoints | 2 |
| EP-12 | US-12.10: Update seed script with roles | 1 |
| EP-13 | US-13.01: Admin user CRUD API endpoints | 5 |
| | **Total** | **26** |
