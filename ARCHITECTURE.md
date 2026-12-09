# OpsFlow — Multi-Tenant White-Label SaaS Architecture

**OpsFlow** is a multi-tenant, white-label process control platform where each company operates as if it were its own dedicated application (custom branding, terminology, workflows, SLAs, and isolated data). **Print Bee** is the first pre-configured tenant.

---

## 1. Multi-Tenant Isolation Strategy

### 1.1 Data Isolation (Shared Database, Strict `tenantId` Discriminator)
- **Every tenant-scoped table** (`Membership`, `ClientLevel`, `Client`, `ProcessTemplate`, `Stage`, `Process`, `Activity`, `Message`, `Notification`, `ReportLog`) includes a mandatory, non-nullable `tenantId` foreign key referencing `Tenant.id`.
- **Composite Indexing**: Every tenant-scoped index places `tenantId` as the **leading column** (e.g., `@@index([tenantId, status])`, `@@unique([tenantId, code])`) to guarantee index-only tenant partition scans and prevent cross-tenant collisions.
- **Defense-in-Depth**:
  1. **Application Layer (Prisma Client Extension)**: A scoped `getTenantDb(tenantId)` Prisma extension automatically injects `where: { tenantId }` on reads/updates/deletes and `data.tenantId = tenantId` on creates.
  2. **Database Layer (PostgreSQL RLS)**: Optional Row-Level Security policies using `current_setting('app.current_tenant_id', true)` as a secondary guardrail against accidental unscoped queries.
  3. **Cross-Tenant Foreign Key Validation**: Service layer verifies that referenced entities (`clientId`, `templateId`, `currentStageId`, `assignedToId`) belong to the active `tenantId` before writes.

### 1.2 Tenant Resolution & Routing
- **Path-Based Routing**: `/t/[slug]/...` (e.g., `/t/print-bee/dashboard`, `/t/acme-logistics/dashboard`).
- **Subdomain-Ready**: Middleware can also resolve `{slug}.opsflow.app` and rewrite internally to `/t/[slug]`.
- **Session Context**: Authenticated JWT/session stores `userId`, `isSuperAdmin`, and `activeTenantId`. Every API route validates that the authenticated user has an `active: true` `Membership` for the requested `tenantId` (unless `isSuperAdmin === true`).

### 1.3 White-Label Branding & Terminology
Stored on `Tenant`:
- `logoUrl`: Custom brand logo rendered in sidebar, login screen, and PDF/email reports.
- `primaryColor` & `accentColor`: Injected as CSS variables (`--brand-primary`, `--brand-accent`) in the `/t/[slug]` layout.
- `timezone` & `reportSchedule`: Drives SLA calculations and automated Daily/Weekly report generation.
- `settings` (JSON): Custom terminology overrides per company (e.g., `{"processLabel": "Orden de Producción", "clientLabel": "Cliente", "stageLabel": "Etapa"}`) and feature flags.

---

## 2. RBAC Model (Per-Company)

Roles are scoped per `(tenantId, userId)` via `Membership.role`. A user can belong to multiple tenants with different roles.

| Capability | `OWNER` | `ADMIN` | `MANAGER` | `OPERATOR` | `VIEWER` |
|---|:---:|:---:|:---:|:---:|:---:|
| Tenant branding, billing & danger zone | ✅ | ❌ | ❌ | ❌ | ❌ |
| Manage team memberships & roles | ✅ | ✅ | ❌ | ❌ | ❌ |
| Manage Process Templates & Stages | ✅ | ✅ | ✅ | ❌ | ❌ |
| Manage Clients & Client Levels | ✅ | ✅ | ✅ | ❌ | ❌ |
| Create / Edit / Cancel Processes | ✅ | ✅ | ✅ | ❌ | ❌ |
| Advance Process Stage & Update Activities | ✅ | ✅ | ✅ | ✅ (assigned/dept) | ❌ |
| Post Process Messages & Direct Messages | ✅ | ✅ | ✅ | ✅ | ✅ (read/comment) |
| View Reports & Dashboards | ✅ | ✅ | ✅ | ✅ (own/dept) | ✅ (read-only) |
| Generate / Export Daily & Weekly Reports | ✅ | ✅ | ✅ | ❌ | ❌ |
