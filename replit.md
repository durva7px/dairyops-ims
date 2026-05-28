# DairyOps IMS

Inventory Management System for a Dairy Company covering machine, production, and maintenance with RBAC (Manager/Engineer roles).

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, served at /api)
- `pnpm --filter @workspace/dairy-ims run dev` — run the frontend (port 20203, served at /)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Demo Credentials

- **Manager**: `manager` / `password`
- **Engineer**: `engineer` / `password`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + shadcn/ui + Recharts + Wouter
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/db/src/schema/` — Drizzle table definitions (users, machines, inventory, purchase_requests, maintenance, production)
- `lib/api-client-react/src/generated/` — generated React Query hooks
- `lib/api-zod/src/generated/` — generated Zod validation schemas
- `artifacts/api-server/src/routes/` — Express route handlers per domain
- `artifacts/dairy-ims/src/` — React frontend (pages/, components/)

## Architecture decisions

- Token auth: simple base64-encoded `id:username:role` token stored in localStorage; passed as `Authorization: Bearer <token>` header
- RBAC enforced on the frontend (Manager-only actions hidden for Engineers); server routes trust the token user ID for audit trail
- Numeric DB columns (quantity, cost) stored as `numeric` in Postgres, parsed to `float` in route responses
- Auth uses SHA-256 password hashing with a server-side salt (not bcrypt) — suitable for internal tools, upgrade for production
- Dashboard uses SQL aggregate queries with `FILTER (WHERE ...)` clauses for efficient single-pass stats

## Product

- **Dashboard** — KPI cards, purchase request status chart, machine status breakdown, recent activity feed
- **Machines** — register and track dairy processing machinery (pasteurizers, churns, packaging lines, refrigeration, cleaning)
- **Inventory** — spare parts, consumables, raw materials and chemicals; highlights items below reorder level
- **Purchase Requests** — Engineers raise requirements; Managers approve/reject with notes
- **Maintenance** — Work orders for preventive, corrective, emergency, and inspection tasks linked to machines
- **Production** — Log and track production batch runs with yield tracking
- **Users** — Manager-only user provisioning with role assignment

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run codegen after changing `lib/api-spec/openapi.yaml`
- DB numeric columns (quantity, cost) are stored as strings in Drizzle (`numeric` type) — always call `String(value)` when inserting and `parseFloat(value)` when reading in route handlers
- The `purchase-requests` route prefix uses a hyphen but Express path params work normally
- `SESSION_SECRET` env var is available but not currently used (no cookie sessions)

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
