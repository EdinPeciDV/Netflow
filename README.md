# NetFlow

A real-time network traffic monitoring dashboard built over 153 days.

## What is NetFlow?

NetFlow is a full-stack application for monitoring network traffic in real time. It ingests flow data from network devices, processes it through a NestJS backend, and visualizes it on a React dashboard with live charts, alerting, and historical analysis.

## Architecture

```mermaid
graph TB
    subgraph Client
        FE[React + Vite Dashboard]
    end

    subgraph Backend [NestJS API Server]
        GW[WebSocket Gateways<br/>flows · alerts]
        API[REST Controllers<br/>auth · devices · flows · alerts · health]
        SVC[Services<br/>auth · users · devices · flows · alert-rules · alert-events]
        MID[Middleware & Filters<br/>request logger · exception filter · envelope interceptor]
        LOG[Structured Logger<br/>JSON lines · request IDs]
    end

    subgraph Data
        PG[(PostgreSQL<br/>users · devices · flows · alerts)]
        RD[(Redis<br/>cache · alert cooldowns)]
    end

    FE -->|HTTP / WS| API
    FE -->|Socket.IO| GW
    API --> MID --> SVC
    GW --> SVC
    SVC --> PG
    SVC --> RD
```

## Stack

| Layer | Technology |
|-------|-----------|
| Backend | NestJS (Node.js + TypeScript) |
| Frontend | React + TypeScript + Vite |
| Real-time | Socket.IO WebSockets |
| Database | PostgreSQL + TypeORM |
| Cache | Redis (via cache-manager-ioredis-yet) |
| Auth | JWT + bcrypt, RBAC guards |
| Docs | Swagger / OpenAPI |
| CI | GitHub Actions |
| Containers | Docker + docker-compose |

## Features

- Device registration and management (CRUD)
- Real-time traffic ingestion via REST + WebSocket broadcast
- Live bandwidth and packet-rate charts
- Configurable alert rules with cooldown / deduplication (Redis-backed)
- Alert acknowledgement via WebSocket with persistence
- Historical flow queries with date-range, protocol, and device filtering
- Time-bucketed flow aggregation (minute / hour / day)
- Top talkers analysis (source + destination IPs by bytes)
- Role-based access control (admin / user)
- JWT-authenticated WebSocket gateways (`/flows`, `/alerts`)
- Per-device Socket.IO room subscriptions (rate-limited)
- Server-side heartbeat: `gateway:ping` every 30s, auto-disconnect on timeout
- Structured JSON logging (ELK / CloudWatch ready)
- Global exception filter with request IDs
- Standardized API response envelope (`{ data, meta }`)
- Component-level health checks (database + Redis)
- Startup configuration validation
- Swagger / OpenAPI documentation at `/api/docs`
- Dark mode UI
- Docker + docker-compose full-stack deployment
- GitHub Actions CI pipeline
- Pre-commit hooks with Husky + lint-staged
- 60+ unit and E2E tests with coverage thresholds

## Project Structure

```
netflow/
├── backend/
│   └── src/
│       ├── alerts/         # Alert rules, events, gateway
│       ├── auth/           # JWT strategy, guards, RBAC
│       ├── common/         # Logger, filters, middleware, interceptors
│       ├── config/         # Environment config + validation
│       ├── devices/        # Device CRUD
│       ├── flows/          # Flow ingestion, queries, gateway
│       ├── health/         # Health checks (DB, Redis)
│       ├── migrations/     # TypeORM migrations
│       └── users/          # User management
├── frontend/               # React + Vite dashboard
├── .github/workflows/      # CI pipeline
├── docker-compose.yml
└── Notes.md                # Daily build log
```

## Running Locally

```bash
# Start PostgreSQL and Redis
docker compose up -d

# Backend (NestJS)
cd backend && npm install && npm run start:dev

# Frontend (React + Vite), in a second terminal
cd frontend && npm install && npm run dev
```

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | — | Register a new user |
| POST | `/api/auth/login` | — | Login and get JWT |
| GET | `/api/users` | JWT | List all users |
| GET | `/api/users/profile` | JWT | Get own profile |
| PATCH | `/api/users/profile` | JWT | Update own profile |
| GET | `/api/devices` | JWT | List devices |
| POST | `/api/devices` | JWT | Register device |
| GET | `/api/devices/:id` | JWT | Get device by ID |
| PATCH | `/api/devices/:id` | JWT | Update device |
| DELETE | `/api/devices/:id` | JWT | Delete device |
| POST | `/api/flows/ingest` | JWT | Ingest flow records |
| GET | `/api/flows` | JWT | Query flows (paginated) |
| GET | `/api/flows/stats` | JWT | Flow statistics |
| GET | `/api/flows/aggregate` | JWT | Time-bucketed aggregation |
| GET | `/api/flows/top-talkers` | JWT | Top talkers by bytes |
| GET | `/api/alert-rules` | JWT | List alert rules |
| POST | `/api/alert-rules` | JWT | Create alert rule |
| GET | `/api/alert-events` | JWT | List alert events |
| GET | `/api/health` | — | Health check |

Full interactive docs at `/api/docs` (Swagger UI).
