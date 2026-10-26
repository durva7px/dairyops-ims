# DairyOps IMS 🥛

A modern Inventory Management System for dairy operations covering machinery, production workflows, maintenance tracking, inventory management, and role-based access control (RBAC).

Built with a scalable monorepo architecture using **pnpm workspaces**, **React**, **Express**, **PostgreSQL**, and **TypeScript**.

---

# ✨ Features

## 📊 Dashboard

* KPI overview cards
* Purchase request analytics
* Machine status breakdown
* Recent activity feed

<img width="1917" height="911" alt="image" src="https://github.com/user-attachments/assets/2ba31a8f-3c92-4b50-bcb3-fb9d9d0e1b40" />
<img width="1917" height="907" alt="image" src="https://github.com/user-attachments/assets/8398a13e-fef1-4147-a036-8aba4db0b3df" />
<img width="1917" height="921" alt="image" src="https://github.com/user-attachments/assets/872d9451-236b-4d84-bd8d-f08ae4c86389" />


## 🏭 Machine Management

Track dairy processing machinery including:

* Pasteurizers
* Churns
* Packaging lines
* Refrigeration systems
* Cleaning systems

## 📦 Inventory Management

Manage:

* Spare parts
* Consumables
* Raw materials
* Chemicals

Includes:

* Low-stock alerts
* Reorder level tracking

## 🛒 Purchase Requests

* Engineers can raise requests
* Managers can approve/reject requests
* Approval notes & status tracking

## 🛠 Maintenance Management

Supports:

* Preventive maintenance
* Corrective maintenance
* Emergency maintenance
* Inspection tasks

## 🥛 Production Tracking

* Production batch logging
* Yield tracking
* Batch history

## 👥 User Management

Manager-only:

* User provisioning
* Role assignment
* Access management

---

# 🧱 Tech Stack

## Frontend

* React
* Vite
* TypeScript
* shadcn/ui
* Recharts
* Wouter

## Backend

* Express 5
* Node.js 24
* TypeScript

## Database

* PostgreSQL
* Drizzle ORM

## Validation & API

* Zod
* drizzle-zod
* OpenAPI
* Orval

## Build & Tooling

* pnpm workspaces
* esbuild

---

# 📁 Project Structure

```txt
dairyops-ims/
│
├── artifacts/
│   ├── api-server/          # Express backend
│   └── dairy-ims/           # React frontend
│
├── lib/
│   ├── api-spec/            # OpenAPI specification
│   ├── api-client-react/    # Generated React Query hooks
│   ├── api-zod/             # Generated Zod schemas
│   └── db/                  # Database schema & config
│
├── package.json
├── pnpm-workspace.yaml
└── tsconfig.json
```

---

# ⚙️ Prerequisites

Make sure you have installed:

* Node.js 24+
* pnpm
* PostgreSQL

## Install Node.js

[Node.js](https://nodejs.org?utm_source=chatgpt.com)

## Install pnpm

```bash id="ljphz7"
npm install -g pnpm
```

## Install PostgreSQL

[PostgreSQL](https://www.postgresql.org/download/?utm_source=chatgpt.com)

---

# 🚀 Getting Started

## 1. Clone the Repository

```bash id="eww3y4"
git clone <repository-url>
cd dairyops-ims
```

---

## 2. Install Dependencies

```bash id="4sv0k2"
pnpm install
```

---

## 3. Configure Environment Variables

Create a `.env` file in the project root:

```env id="0v9zhv"
DATABASE_URL=postgresql://postgres:password@localhost:5432/dairyops
```

---

## 4. Push Database Schema

```bash id="0jlwm8"
pnpm --filter @workspace/db run push
```

---

## 5. Run the Backend

```bash id="ybx1m6"
pnpm --filter @workspace/api-server run dev
```

Backend runs at:

```txt id="8n0ft7"
http://localhost:8080
```

---

## 6. Run the Frontend

Open a new terminal:

```bash id="c6fmdx"
pnpm --filter @workspace/dairy-ims run dev
```

Frontend runs at:

```txt id="iqng6i"
http://localhost:20203
```

---

# 🔐 Demo Credentials

## Manager

```txt id="s14cme"
Username: manager
Password: password
```

## Engineer

```txt id="r1i6y3"
Username: engineer
Password: password
```

---

# 🧪 Useful Commands

## Run API Server

```bash id="mvq9zi"
pnpm --filter @workspace/api-server run dev
```

## Run Frontend

```bash id="1n3tx7"
pnpm --filter @workspace/dairy-ims run dev
```

## Full Type Check

```bash id="l6uc7x"
pnpm run typecheck
```

## Build All Packages

```bash id="l5svbx"
pnpm run build
```

## Regenerate API Hooks & Schemas

```bash id="jlwm9k"
pnpm --filter @workspace/api-spec run codegen
```

## Push DB Changes

```bash id="wztlhy"
pnpm --filter @workspace/db run push
```

---

# 🔑 Authentication & RBAC

The system uses a lightweight token-based authentication system.

### Roles

* **Manager**

  * Full system access
  * User management
  * Approvals

* **Engineer**

  * Create purchase requests
  * Manage maintenance tasks
  * Limited administrative access

Tokens are stored in localStorage and sent using:

```txt id="xjlwm3"
Authorization: Bearer <token>
```

---

# 📌 Important Notes

## OpenAPI Codegen

Whenever `lib/api-spec/openapi.yaml` changes:

```bash id="jlwm91"
pnpm --filter @workspace/api-spec run codegen
```

---

## Numeric DB Fields

Postgres `numeric` columns are stored as strings in Drizzle.

### When inserting:

```ts id="jlwm0n"
String(value)
```

### When reading:

```ts id="jlwm7g"
parseFloat(value)
```

---

# 🛡 Future Improvements

* JWT authentication
* bcrypt password hashing
* Server-side RBAC enforcement
* Audit logs
* Docker deployment
* CI/CD pipelines
* Automated testing
* Multi-tenant support

---

# 📄 License

This project is intended for educational and internal business use.

---

# 👨‍💻 Author

Developed as a modern dairy operations and inventory management platform using a scalable TypeScript monorepo architecture.
