# Auction Service

REST API for a single-owner auction system: users create **collections** (lots), other users place **bids**; the owner can accept one bid (closing the auction) or the auction ends by time (latest pending bid wins). Built with **NestJS**, **TypeORM**, **PostgreSQL**, and **JWT** auth.

---

## Table of contents

- [Tech stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Quick start (Docker)](#quick-start-docker)
- [Local development](#local-development)
- [Environment variables](#environment-variables)
- [Folder structure](#folder-structure)
- [Running the application](#running-the-application)
- [Testing](#testing)
- [Database: migrations & seed](#database-migrations--seed)
- [API & Swagger](#api--swagger)
- [Architecture](#architecture)
- [Docker details](#docker-details)
- [Scripts reference](#scripts-reference)
- [Design decisions](#design-decisions)

---

## Tech stack

| Layer      | Technology                         |
| ---------- | ---------------------------------- |
| Runtime    | Node.js (LTS)                      |
| Framework  | NestJS 11                          |
| API        | REST, JSON, OpenAPI (Swagger)      |
| Database   | PostgreSQL 16, TypeORM             |
| Auth       | JWT (Bearer), Passport, bcrypt     |
| Validation | class-validator, class-transformer |
| Scheduling | @nestjs/schedule (cron)            |
| Events     | @nestjs/event-emitter              |
| Logging    | Winston                            |
| Tests      | Jest, Supertest (e2e)              |

---

## Prerequisites

- **Node.js** 20+ (LTS)
- **npm** or **yarn**
- **PostgreSQL** 16+ (for local run; optional if using Docker only)
- **Docker** & **Docker Compose** (for containerized run)

---

## Quick start (Docker)

One command to run app + PostgreSQL; migrations and seed run automatically on app startup.

```bash
# Build and start (app + postgres). Migrations and seed run inside the app container.
docker compose up -d --build

# App: http://localhost:3000
# Swagger: http://localhost:3000/api/docs
# Health:  http://localhost:3000/health
```

**Connect to the DB from the host** (e.g. IDE or `psql`):

- Host: `localhost` · Port: **5433** · Database: `auction-service` · User: `postgres` · Password: `root` (or `DB_PASSWORD`)

To disable seeding on startup (e.g. production): set `SEED_ON_STARTUP=false` in the app environment or in `.env`.

---

## Local development

```bash
# Install dependencies
npm ci

# Copy env (adjust DB_* if needed)
cp .env.example .env

# Run migrations (requires running PostgreSQL)
npm run build && npm run migration:run

# Optional: seed the database
npm run seed

# Start the app (watch mode)
npm run start:dev
```

App: `http://localhost:3000` · Swagger: `http://localhost:3000/api/docs`.

---

## Environment variables

| Variable             | Default            | Description                                                         |
| -------------------- | ------------------ | ------------------------------------------------------------------- |
| `NODE_ENV`           | —                  | `production` in Docker; set for local                               |
| `PORT`               | `3000`             | HTTP port                                                           |
| `DB_HOST`            | `localhost`        | PostgreSQL host (`postgres` in Docker)                              |
| `DB_PORT`            | `5432`             | PostgreSQL port (inside Docker network)                             |
| `DB_USERNAME`        | `postgres`         | DB user                                                             |
| `DB_PASSWORD`        | `root`             | DB password                                                         |
| `DB_DATABASE`        | `auction-service`  | DB name                                                             |
| `DB_LOGGING`         | —                  | Set to `true` to log SQL                                            |
| `JWT_SECRET`         | (dev default)      | Secret for signing JWTs                                             |
| `JWT_EXPIRES_IN`     | `7d`               | JWT expiry                                                          |
| `BASE_URL`           | `http://localhost` | Used in startup log                                                 |
| `SEED_ON_STARTUP`    | `true` (Docker)    | If not `false`, run seed after migrations in Docker entrypoint      |
| `POSTGRES_HOST_PORT` | `5433`             | Host port for Postgres in Compose (avoids conflict with local 5432) |

Use a `.env` file at the project root; `dotenv` is loaded in `main.ts` and in CLI scripts.

---

## Folder structure

```
auction-service/
├── src/
│   ├── main.ts                    # Bootstrap: NestFactory, ValidationPipe, CORS, Swagger
│   ├── app.module.ts              # Root module: imports all feature modules + TypeORM, Schedule, EventEmitter
│   ├── app.controller.ts          # GET / (service info + links)
│   ├── app.service.ts             # getRoot()
│   │
│   ├── config/
│   │   ├── typeorm.config.ts      # DataSource options (env-based), used by app and CLI
│   │   └── logger.config.ts       # Winston config
│   │
│   ├── constants/
│   │   ├── events.constants.ts    # COLLECTION_ENDED_EVENT, COLLECTION_REMOVED_EVENT
│   │   └── console.constants.ts   # Colors for startup log
│   │
│   ├── common/
│   │   ├── entities/
│   │   │   └── base.entity.ts     # id (uuid), createdAt, updatedAt, deletedAt (soft delete)
│   │   └── database/
│   │       └── query-filter.helper.ts  # applyQueryFilters(qb, query, filterSpecs)
│   │
│   ├── health/
│   │   ├── health.module.ts
│   │   ├── health.controller.ts   # GET /health (readiness), GET /health/live (liveness)
│   │   └── health.service.ts      # DB ping, uptime, status payload
│   │
│   ├── auth/
│   │   ├── auth.module.ts
│   │   ├── auth.controller.ts     # register, login, getMe, updateMe
│   │   ├── auth.service.ts        # validateUser, login, register, getProfile, update, JWT sign
│   │   ├── types/
│   │   │   └── auth.types.ts      # JwtPayload, AuthResult
│   │   ├── dto/                   # register, login, update-profile, auth-response
│   │   ├── guards/
│   │   │   └── jwt-auth.guard.ts
│   │   ├── strategies/
│   │   │   └── jwt.strategy.ts    # validate(payload) → user from DB
│   │   └── decorators/
│   │       └── current-user.decorator.ts  # @CurrentUser() / @CurrentUser('id')
│   │
│   ├── users/
│   │   ├── users.module.ts
│   │   ├── users.service.ts       # create, update, findAll, findOne, validatePassword
│   │   ├── entities/
│   │   │   └── user.entity.ts
│   │   ├── dto/                   # create-user, update-user, user-query, user-response
│   │   └── filters/
│   │       └── user-query.filters.ts
│   │
│   ├── collections/
│   │   ├── collections.module.ts
│   │   ├── collections.controller.ts  # CRUD + acceptBid, rejectBid
│   │   ├── collections.service.ts     # create, findOne, update, remove, endExpiredCollections
│   │   ├── entities/
│   │   │   ├── collection.entity.ts
│   │   │   └── collection-status.enum.ts  # ACTIVE, ENDED, CLOSED, CANCELLED
│   │   ├── dto/                    # create, update, query, response
│   │   ├── filters/
│   │   │   └── collection-query.filters.ts
│   │   ├── helpers/
│   │   │   └── assert-collection-owner.helper.ts
│   │   ├── events/
│   │   │   └── collection.events.ts  # payload types
│   │   ├── listeners/
│   │   │   ├── collection-ended.listener.ts   # On collection.ended: accept latest pending bid
│   │   │   └── collection-removed.listener.ts # On collection.removed: soft-delete bids
│   │   └── schedulers/
│   │       └── collections.scheduler.ts  # Cron every 1s → endExpiredCollections()
│   │
│   ├── bids/
│   │   ├── bids.module.ts
│   │   ├── bids.controller.ts     # CRUD
│   │   ├── bids.service.ts        # create (transaction + lock), acceptBid, rejectBid, findAll, findOne, update, remove
│   │   ├── entities/
│   │   │   ├── bid.entity.ts
│   │   │   └── bid-status.enum.ts # PENDING, ACCEPTED, REJECTED
│   │   ├── dto/                   # create, update, query, response
│   │   ├── filters/
│   │   │   └── bid-query.filters.ts
│   │   ├── helpers/
│   │   │   └── validate-bid-creation.helper.ts  # collection active, not ended, price > min, not owner
│   │   ├── types/
│   │   │   └── bid-event-payload.ts
│   │   └── listeners/
│   │       ├── logging.listener.ts   # bid.created, bid.accepted → logger
│   │       └── metrics.listener.ts  # bid.created → metrics (e.g. per-collection count)
│   │
│   ├── seed/
│   │   └── seed.ts                # Clear bids → collections → users; seed users, collections, bids (transaction)
│   │
│   └── migrations/
│       └── 1730500000000-InitialSchema.ts  # Single migration: enums, user, collection, bid, indexes
│
├── test/
│   ├── jest-e2e.json              # E2E Jest config (rootDir .., testMatch, setupFiles)
│   ├── jest-e2e-setup.ts          # globalThis.crypto polyfill for @nestjs/schedule
│   ├── e2e-app.ts                 # createE2eApp(module): ValidationPipe + CORS
│   ├── app.e2e-spec.ts            # GET /, GET /health, GET /health/live
│   ├── auth.e2e-spec.ts           # register, login, getMe, updateMe
│   ├── collections.e2e-spec.ts   # CRUD collections (auth)
│   └── bids.e2e-spec.ts           # create bid, list, getOne
│
├── docs/
│   └── ASSUMPTIONS.md             # Domain, tech, and out-of-scope assumptions (for interviews/onboarding)
│
├── Dockerfile                     # Multi-stage: builder (npm ci, nest build), production (node dist/main)
├── docker-entrypoint.sh           # migrations → seed (if SEED_ON_STARTUP≠false) → node dist/main.js
├── docker-compose.yml             # app + postgres; app runs migrations + seed on start
├── .dockerignore
├── package.json
├── tsconfig.json
├── tsconfig.build.json
├── nest-cli.json
└── README.md
```

**Conventions**

- **Specs**: Unit tests live next to source (`*.spec.ts`). E2E tests live under `test/` (`*.e2e-spec.ts`).
- **DTOs**: Request/response DTOs and query DTOs per domain; validation via class-validator.
- **Filters**: Query param → SQL via `applyQueryFilters` + filter spec arrays (e.g. `COLLECTION_QUERY_FILTERS`).
- **Events**: Domain events emitted by services; listeners handle side effects (e.g. accept winning bid, soft-delete bids).

---

## Running the application

| Command               | Description                                          |
| --------------------- | ---------------------------------------------------- |
| `npm run start`       | One-off start (no watch)                             |
| `npm run start:dev`   | Watch mode (recommended for local)                   |
| `npm run start:debug` | Watch + debug (inspect)                              |
| `npm run start:prod`  | Production: `node dist/main` (after `npm run build`) |

Ensure PostgreSQL is running and migrations are applied (see [Database](#database-migrations--seed)). Env is loaded from `.env` via `dotenv/config` in `main.ts`.

---

## Testing

### Unit tests (Jest)

```bash
# Run all unit tests
npm test

# Watch mode
npm run test:watch

# Coverage
npm run test:cov

# Debug (Node inspect)
npm run test:debug
```

- **Config**: `package.json` → `jest` (rootDir `src`, testRegex `.*\\.spec\\.ts$`).
- **Scope**: Services, controllers, guards, strategies, helpers, listeners, filters, DTOs. DB and external deps are mocked.

### E2E tests

```bash
# Run E2E (requires DB: migrations applied, e.g. local or Docker postgres)
npm run test:e2e
```

- **Config**: `test/jest-e2e.json` (rootDir `..`, testMatch `test/**/*.e2e-spec.ts`, setupFiles for `crypto` polyfill, runInBand + forceExit in script).
- **Scope**: App + Auth + Collections + Bids + health; real HTTP via Supertest; shared DB (run sequentially to avoid flakiness).
- **Note**: E2E starts a full Nest app (with TypeORM); ensure `DB_*` point to a running Postgres (e.g. local or `docker compose up postgres`).

### Running a subset of tests

```bash
# Single file
npm test -- src/auth/auth.service.spec.ts

# E2E single file
npm run test:e2e -- test/app.e2e-spec.ts
```

---

## Database: migrations & seed

### Migrations (TypeORM)

- **Location**: `src/migrations/*.ts`. Compiled to `dist/migrations/*.js` on build.
- **DataSource**: `src/config/typeorm.config.ts` (and `dist/config/typeorm.config.js` for CLI).

| Command                                                    | Description                                       |
| ---------------------------------------------------------- | ------------------------------------------------- |
| `npm run build && npm run migration:run`                   | Apply pending migrations                          |
| `npm run migration:revert`                                 | Revert last migration                             |
| `npm run migration:generate -- src/migrations/MyMigration` | Generate migration from entity diff (requires DB) |
| `npm run migration:create -- src/migrations/MyMigration`   | Create empty migration file                       |

**Docker**: Migrations run automatically in the app container entrypoint before the app starts.

### Seed

- **Local**: `npm run seed` (ts-node; requires built entities and DB). Clears bids → collections → users, then seeds users, collections, and bids.
- **Production build**: `npm run seed:prod` (runs `dist/seed/seed.js`).
- **Docker**: Seed runs in the app entrypoint after migrations when `SEED_ON_STARTUP` is not `false`. Set `SEED_ON_STARTUP=false` in production to avoid re-seeding on every deploy.

---

## API & Swagger

- **Base URL**: `http://localhost:3000` (or your `PORT`).
- **OpenAPI UI**: **GET** `/api/docs` (Swagger).
- **Root**: **GET** `/` → service name, version, links (docs, health).
- **Health**: **GET** `/health` (readiness; includes DB check), **GET** `/health/live` (liveness).

### Main routes

| Method | Path                                            | Auth | Description                                          |
| ------ | ----------------------------------------------- | ---- | ---------------------------------------------------- |
| POST   | `/auth/register`                                | No   | Register (name, email, password, optional avatarUrl) |
| POST   | `/auth/login`                                   | No   | Login → `{ access_token, user }`                     |
| GET    | `/auth/me`                                      | JWT  | Current user profile                                 |
| PATCH  | `/auth/me`                                      | JWT  | Update profile                                       |
| POST   | `/collections`                                  | JWT  | Create collection                                    |
| GET    | `/collections`                                  | No   | List (query: status, minPrice, maxPrice)             |
| GET    | `/collections/:id`                              | No   | Get one                                              |
| PATCH  | `/collections/:id`                              | JWT  | Update (owner)                                       |
| DELETE | `/collections/:id`                              | JWT  | Soft-delete (owner)                                  |
| POST   | `/collections/:collectionId/bids/:bidId/accept` | JWT  | Accept bid (owner)                                   |
| POST   | `/collections/:collectionId/bids/:bidId/reject` | JWT  | Reject bid (owner)                                   |
| POST   | `/bids`                                         | JWT  | Create bid                                           |
| GET    | `/bids`                                         | No   | List (query: collectionId)                           |
| GET    | `/bids/:id`                                     | No   | Get one                                              |
| PATCH  | `/bids/:id`                                     | JWT  | Update bid (owner, pending only)                     |
| DELETE | `/bids/:id`                                     | JWT  | Soft-delete bid (owner, pending only)                |

Auth: **Authorization: Bearer &lt;access_token&gt;**.

---

## Architecture

- **Modules**: Auth, Users, Collections, Bids, Health, Logging; each encapsulates controller, service, and related code.
- **Events**: `collection.ended`, `collection.removed`, `bid.created`, `bid.accepted` drive listeners (e.g. accept winning bid when auction ends by time, soft-delete bids when collection is removed).
- **Scheduler**: Cron every 1s calls `CollectionsService.endExpiredCollections()` to set ACTIVE collections with `endsAt` in the past to ENDED and emit `collection.ended`.
- **Persistence**: TypeORM repositories, soft delete on collections and bids, UUIDs, decimals as strings. Critical paths (bid create, accept) use transactions and pessimistic locking where needed.
- **Auth**: JWT issued at login/register; `JwtAuthGuard` + `JwtStrategy` (load user from DB by `payload.sub`); `@CurrentUser()` for controller injection.

---

## Docker details

- **Dockerfile**: Multi-stage; builder runs `npm ci` and `nest build`; production stage runs `npm ci --omit=dev`, copies `dist/`, runs as non-root; **ENTRYPOINT** is `docker-entrypoint.sh`.
- **Entrypoint**: Runs migrations, then (if `SEED_ON_STARTUP` ≠ `false`) runs `dist/seed/seed.js`, then `exec node dist/main.js`.
- **Compose**: `app` (build ., env from above) and `postgres` (image postgres:16-alpine, volume, healthcheck). Postgres exposed on host as `POSTGRES_HOST_PORT` (default 5433). App depends on postgres healthcheck.
- **Build**: `docker compose build` or `docker build -t auction-service .`. Run: `docker compose up -d`.

---

## Scripts reference

| Script                       | Description                  |
| ---------------------------- | ---------------------------- |
| `npm run build`              | Compile to `dist/`           |
| `npm run start`              | Start once                   |
| `npm run start:dev`          | Start with watch             |
| `npm run start:prod`         | Run `node dist/main`         |
| `npm test`                   | Unit tests                   |
| `npm run test:e2e`           | E2E tests                    |
| `npm run test:cov`           | Unit tests with coverage     |
| `npm run seed`               | Seed DB (ts-node)            |
| `npm run seed:prod`          | Seed DB (compiled)           |
| `npm run migration:run`      | Apply migrations             |
| `npm run migration:revert`   | Revert last migration        |
| `npm run migration:generate` | Generate migration from diff |
| `npm run lint`               | ESLint with fix              |
| `npm run format`             | Prettier                     |

---

## Design decisions

Summary: single-owner auction model; one accepted bid per collection; JWT-only auth; soft delete; event-driven side effects; migrations in Docker entrypoint; optional seed on startup via `SEED_ON_STARTUP`.

---

## License

UNLICENSED (private).
