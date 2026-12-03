# Presenta

A full-stack JavaScript starter for a presentation app.

- **Frontend** — React 19 + Vite, written in JSX, styled with Tailwind CSS v4
- **Backend** — Express 5 + Drizzle ORM on PostgreSQL, plain JavaScript (ESM)
- **Workspace** — pnpm workspace with `backend/` and `frontend/` as separate packages
- **Database** — Postgres 17 via Docker Compose

---

## Table of contents

- [How it works](#how-it-works)
- [Project structure](#project-structure)
- [Requirements](#requirements)
- [First-time setup](#first-time-setup)
- [Running the project](#running-the-project)
- [Available scripts](#available-scripts)
- [Environment variables](#environment-variables)
- [Database workflow](#database-workflow)
- [API reference](#api-reference)
- [Frontend notes](#frontend-notes)
- [Adding a new feature](#adding-a-new-feature)
- [Troubleshooting](#troubleshooting)

---

## How it works

The app has three processes in development:

```
Browser
   │
   │  http://localhost:5173
   ▼
┌─────────────────────┐        /api/*  proxied        ┌──────────────────────┐
│  Vite dev server    │ ───────────────────────────▶  │  Express API         │
│  React + JSX        │                               │  http://localhost:3000│
│  Tailwind CSS       │ ◀───────────────────────────  │                      │
└─────────────────────┘            JSON               └──────────┬───────────┘
                                                                  │ Drizzle ORM
                                                                  ▼
                                                       ┌──────────────────────┐
                                                       │  PostgreSQL          │
                                                       │  localhost:5432      │
                                                       └──────────────────────┘
```

1. **Vite** serves the React app and hot-reloads on save.
2. Requests to `/api/*` are **proxied** by Vite to the Express server, so the frontend can call
   `fetch("/api/users")` with no CORS or base-URL configuration.
3. **Express** handles the request, talks to the database through **Drizzle**, and returns JSON.
4. **Postgres** runs in Docker and stores the data.

In production, the frontend is built to static files (`frontend/dist/`) and the Express API runs
separately (or can serve those static files — see [Frontend notes](#frontend-notes)).

---

## Project structure

```
.
├── backend/
│   ├── src/
│   │   ├── index.js          # Entry point: starts the HTTP server, graceful shutdown
│   │   ├── app.js            # Express app: CORS, JSON body parser, routes, error handler
│   │   ├── env.js            # Loads and validates environment variables
│   │   ├── db/
│   │   │   ├── index.js      # Drizzle client + Postgres connection pool
│   │   │   └── schema.js     # Database schema — edit this to add tables
│   │   └── routes/
│   │       ├── health.js     # GET /api/health
│   │       └── users.js      # GET/POST /api/users
│   ├── drizzle/              # Generated SQL migrations (committed to git)
│   ├── drizzle.config.js     # Drizzle Kit configuration
│   ├── eslint.config.js
│   └── .env.example          # Template for backend/.env
│
├── frontend/
│   ├── src/
│   │   ├── main.jsx          # React entry: mounts <App /> into #root
│   │   ├── App.jsx           # Main page component (starter UI + API health check)
│   │   └── index.css         # Tailwind entry point
│   ├── index.html            # Vite HTML shell
│   ├── vite.config.js        # React + Tailwind plugins, dev proxy, port
│   ├── jsconfig.json         # Editor support for JSX
│   └── eslint.config.js
│
├── docker-compose.yml        # PostgreSQL service
├── pnpm-workspace.yaml       # Workspace packages + approved build scripts
├── package.json              # Root scripts (dev, build, lint, db:*)
└── README.md
```

**Rule of thumb:** UI and browser code live in `frontend/`; anything that touches the database,
secrets, or HTTP endpoints lives in `backend/`.

---

## Requirements

| Tool | Version | Check |
| --- | --- | --- |
| Node.js | 20 or newer | `node -v` |
| pnpm | 10 or newer | `pnpm -v` |
| Docker + Compose | any recent version | `docker compose version` |

> Using another package manager? The lockfile is pnpm — stick with pnpm to avoid dependency drift.

---

## First-time setup

Run these once, from the project root.

```bash
# 1. Install all workspace dependencies
pnpm install

# 2. Create your local environment file
cp backend/.env.example backend/.env

# 3. Start PostgreSQL in the background
docker compose up -d

# 4. Create the tables from the schema
pnpm db:migrate

# 5. Start the app
pnpm dev
```

Then open:

- **Frontend** → http://localhost:5173
- **API health** → http://localhost:3000/api/health

---

## Running the project

### Everything at once

```bash
docker compose up -d    # make sure the database is running
pnpm dev                # frontend + backend in watch mode
```

Stop the servers with `Ctrl+C`. Stop the database with:

```bash
docker compose down       # keeps data
docker compose down -v    # also deletes the database volume
```

### One side at a time

```bash
pnpm dev:backend    # Express only  → http://localhost:3000
pnpm dev:frontend   # Vite only     → http://localhost:5173
```

This is useful when you only want to touch the UI, or only want the API.

### Production build

```bash
pnpm build
```

This builds the frontend into `frontend/dist/`. Serve that folder with any static host, and deploy
the `backend/` folder with `pnpm --filter backend start`.

---

## Available scripts

All scripts are run from the project root.

| Script | What it does |
| --- | --- |
| `pnpm dev` | Runs frontend and backend together |
| `pnpm dev:frontend` | Starts only Vite |
| `pnpm dev:backend` | Starts only Express (`node --watch`, restarts on save) |
| `pnpm build` | Production build of the frontend |
| `pnpm lint` | Lints both packages |
| `pnpm db:generate` | Generates a SQL migration from `backend/src/db/schema.js` |
| `pnpm db:migrate` | Applies pending migrations to the database |
| `pnpm db:push` | Pushes the schema straight to the DB (prototyping only) |
| `pnpm db:studio` | Opens Drizzle Studio to browse/edit data |

---

## Environment variables

The backend reads `backend/.env` (created from `.env.example`).

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Port the Express server listens on |
| `NODE_ENV` | `development` | Runtime environment |
| `DATABASE_URL` | — (required) | PostgreSQL connection string |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed browser origin |

`DATABASE_URL` must match the Docker Compose credentials:

```
postgresql://postgres:postgres@localhost:5432/presenta
```

`backend/.env` is gitignored. Never commit real secrets — commit `.env.example` instead.

---

## Database workflow

The schema lives in **`backend/src/db/schema.js`** and is written with Drizzle's schema builder:

```js
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
```

### Changing the schema

```bash
# 1. Edit backend/src/db/schema.js
# 2. Generate a migration file
pnpm db:generate
# 3. Apply it
pnpm db:migrate
```

Generated migrations are stored in `backend/drizzle/` and **should be committed** so teammates and
production stay in sync.

### Quick prototyping

While iterating on a schema you can skip migration files and sync directly:

```bash
pnpm db:push
```

If you run it from a non-interactive shell (scripts, CI) the confirmation prompt cannot appear; add
`--force`:

```bash
pnpm --filter backend exec drizzle-kit push --force
```

### Browsing data

```bash
pnpm db:studio
```

Opens Drizzle Studio in the browser, connected using `DATABASE_URL`.

---

## API reference

Base URL in development: `http://localhost:3000` (or `/api` through the Vite proxy).

| Method | Route | Body | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | — | Server status; `200` if the database responds, `503` otherwise |
| `GET` | `/api/users` | — | List all users, ordered by id |
| `GET` | `/api/users/:id` | — | Get one user (`400` invalid id, `404` not found) |
| `POST` | `/api/users` | `{ "email": "...", "name": "..." }` | Create a user (`201`, `400` if fields missing) |

### Examples

```bash
curl http://localhost:3000/api/health

curl -X POST http://localhost:3000/api/users \
  -H 'Content-Type: application/json' \
  -d '{"email":"ada@example.com","name":"Ada Lovelace"}'

curl http://localhost:3000/api/users
```

Health response:

```json
{
  "status": "ok",
  "database": "up",
  "timestamp": "2026-12-03T08:12:14.981Z"
}
```

Errors are returned as JSON, e.g. `{ "error": "User not found" }`.

---

## Frontend notes

- **Tailwind CSS v4** is loaded through the `@tailwindcss/vite` plugin and a single import in
  `frontend/src/index.css`:

  ```css
  @import "tailwindcss";
  ```

  There is no `tailwind.config.js` needed. Utility classes work in any `.jsx` file.

- **API calls** should use a relative path so they go through the Vite proxy:

  ```js
  const res = await fetch("/api/users");
  const users = await res.json();
  ```

- **Adding components** — create files under `frontend/src/` (e.g. `components/UserList.jsx`) and
  import them. Vite handles JSX with the automatic React runtime, so you don't need to
  `import React` in every file.

- **Serving the built frontend from Express** (optional): after `pnpm build`, add static serving in
  `backend/src/app.js`:

  ```js
  import path from "node:path";
  app.use(express.static(path.resolve("../frontend/dist")));
  ```

---

## Adding a new feature

Example: a `presentations` resource.

1. **Define the table** in `backend/src/db/schema.js`:

   ```js
   export const presentations = pgTable("presentations", {
     id: serial("id").primaryKey(),
     title: text("title").notNull(),
     createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
   });
   ```

2. **Generate and apply the migration**:

   ```bash
   pnpm db:generate
   pnpm db:migrate
   ```

3. **Add a router** in `backend/src/routes/presentations.js`, following `users.js`.

4. **Register it** in `backend/src/app.js`:

   ```js
   app.use("/api/presentations", presentationsRouter);
   ```

5. **Consume it** from a React component in `frontend/src/` with `fetch("/api/presentations")`.

---

## Troubleshooting

**Port already in use** (`3000` or `5173`)

```bash
# find and stop the process using a port
lsof -i :3000
kill <PID>
```

Or change `PORT` in `backend/.env` and the `server.port` in `frontend/vite.config.js` (also update the
proxy target if the API port changes).

**`Missing required environment variable: DATABASE_URL`**

`backend/.env` is missing or incomplete. Recreate it:

```bash
cp backend/.env.example backend/.env
```

**API health says `"database": "down"`**

The Postgres container isn't running or the credentials don't match:

```bash
docker compose ps
docker compose up -d
docker compose logs db
```

**`ECONNREFUSED 127.0.0.1:5432`**

Nothing is listening on the Postgres port — start Docker: `docker compose up -d`.

**pnpm warns about ignored build scripts**

This repo already approves `esbuild` in `pnpm-workspace.yaml` (`allowBuilds`). If another native
dependency appears, run:

```bash
pnpm approve-builds --all
```

**`drizzle-kit` says interactive prompts require a TTY**

Non-interactive shell. Either approve automatically:

```bash
pnpm --filter backend exec drizzle-kit push --force
```

…or use migrations (`pnpm db:generate && pnpm db:migrate`), which don't prompt.

**Frontend loads but API calls fail**

Check that the backend is running on port `3000` and that `frontend/vite.config.js` proxies `/api`
to that port. Restart Vite after editing `vite.config.js`.

---

## Tips for contributors

- Run `pnpm lint` before committing.
- Commit migration files in `backend/drizzle/` whenever you change the schema.
- Keep browser-only code in `frontend/` and database/secret-touching code in `backend/`.
- Add new API routes under `backend/src/routes/` and register them in `backend/src/app.js`.
