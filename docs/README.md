# AWS Route 53 Clone

A full-stack recreation of the AWS Route 53 management console, built for the Scaler SDE Fullstack assignment. The application reproduces hosted zone and DNS record management workflows with persistent storage, a REST API and an AWS-inspired interface. It is a simulation, not an authoritative DNS service or an official AWS product.

**[Live application](https://route53-clone-fawn.vercel.app)** · **[Source repository](https://github.com/SargamSharma21/route53-clone)** · **[Backend API documentation](https://perceptive-respect-production-98ce114b.up.railway.app/docs)**

## Demo access

| Email | Password |
| --- | --- |
| `demo@example.com` | `Demo1234` |
| `tester@example.com` | `Test1234` |

These are public, mocked accounts. Users of the same account share its data; do not enter sensitive information.

## Features

- Hosted zones: create, view, search, filter, edit and delete public/private zones; automatic default NS and SOA records.
- DNS records: CRUD for A, AAAA, CNAME, TXT, MX, NS, PTR, SRV and CAA; TTL validation and record-set conflict checks.
- Routing configuration: simple, weighted, latency, failover, geolocation, geoproximity, multivalue and IP-based policies; simulated A/AAAA aliases.
- Bulk record creation and deletion with transactional rollback.
- Record protection, hosted zone tags and persistent change history.
- AWS-inspired navigation, tables, pagination, forms, confirmation dialogs, notifications and record details panel.
- Mock login/logout, persistent cookie sessions and account-scoped resources.
- Dashboard and placeholder pages for additional Route 53 services.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript |
| UI | Cloudscape Design System, CSS, Lucide icons |
| Server state | TanStack Query |
| Backend | FastAPI, Pydantic, Python 3.13 |
| Persistence | SQLite, SQLAlchemy, Alembic |
| Authentication | Argon2id, opaque cookie sessions |
| Testing | pytest, FastAPI TestClient, TypeScript, ESLint |
| Deployment | Vercel, Railway persistent volume |

## Architecture

```mermaid
flowchart TD
    U[Browser] -->|HTTPS| F[Next.js on Vercel]
    subgraph Frontend
        F --> C[Pages and reusable components]
        C --> Q[TanStack Query hooks]
        Q --> A[Central API client]
        A --> P[Same-origin API rewrite]
    end
    P -->|HTTPS /api| B[FastAPI on Railway]
    subgraph Backend
        B --> R[API routers]
        R --> S[Authentication and ownership checks]
        R --> V[Services and validators]
        S --> D[SQLAlchemy]
        V --> D
    end
    D --> DB[(SQLite persistent volume)]
    M[Alembic migrations] --> DB
```

The browser sends requests to the frontend's `/api` paths. Next.js rewrites them to FastAPI, keeping browser requests same-origin. TanStack Query manages server state and invalidates affected queries after mutations. FastAPI validates payloads and resource ownership, delegates business rules to services and persists changes through SQLAlchemy.

### Authentication and data integrity

Demo passwords are verified against Argon2id hashes. Login creates a random opaque session token; only its SHA-256 hash is stored in SQLite. The browser receives an HttpOnly cookie with a 24-hour lifetime, SameSite=Lax and Secure enabled in production. Unsafe HTTP methods require an allowed Origin. Resource access is scoped to the authenticated user. Database foreign keys, check constraints, uniqueness constraints and transactions complement application-level validation. Resource mutations and their change-history entries are committed together.

## Database schema

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : has
    USERS ||--o{ HOSTED_ZONES : owns
    USERS ||--o{ CHANGE_HISTORY : performs
    HOSTED_ZONES ||--o{ DNS_RECORDS : contains
    HOSTED_ZONES ||--o{ ZONE_TAGS : has
    USERS {
        string id PK
        string email UK
        string display_name
        datetime created_at
    }
    SESSIONS {
        string id PK
        string user_id FK
        string token_hash UK
        datetime expires_at
        datetime created_at
    }
    HOSTED_ZONES {
        string id PK
        string owner_id FK
        string domain_name
        string zone_type
        string tier
        string comment
        datetime created_at
        datetime updated_at
    }
    DNS_RECORDS {
        string id PK
        string zone_id FK
        string name
        string record_type
        json values
        int ttl
        string routing_policy
        json routing_config
        string set_identifier
        boolean is_default
        boolean is_protected
        string comment
        boolean is_alias
        string alias_target
        string health_check_id
        datetime created_at
        datetime updated_at
    }
    ZONE_TAGS {
        string id PK
        string zone_id FK
        string key
        string value
    }
    CHANGE_HISTORY {
        string id PK
        string user_id FK
        string zone_id
        string resource_id
        string resource_type
        string action
        json details
        datetime created_at
    }
```

Record sets are unique by `(zone_id, name, record_type, set_identifier)` and tags by `(zone_id, key)`. History stores zone and resource identifiers without foreign keys to those resources so that deletion history survives resource removal. SQLite foreign-key enforcement is enabled on each connection. Alembic manages schema evolution.

## Repository structure

```text
route53-clone/
├── backend/
│   ├── app/
│   │   ├── models/       # SQLAlchemy entities
│   │   ├── routers/      # REST endpoints
│   │   ├── schemas/      # Pydantic request/response models
│   │   ├── services/     # Business logic and authentication
│   │   ├── validators/   # DNS, routing and alias validation
│   │   ├── config.py
│   │   ├── database.py
│   │   └── main.py
│   ├── migrations/
│   ├── tests/
│   ├── requirements.txt
│   └── start.sh
└── frontend/
    ├── src/
    │   ├── app/          # App Router pages and layouts
    │   ├── components/   # Reusable console UI
    │   ├── config/       # DNS options and theme
    │   ├── hooks/        # Query and mutation hooks
    │   ├── lib/          # API client
    │   ├── providers/    # Authentication and query context
    │   └── types/        # API types
    ├── package.json
    └── next.config.ts
```

## Local setup

Prerequisites: Git, Python 3.13, Node.js 22 or newer, and npm. Commands below use a POSIX shell (macOS/Linux).

```bash
git clone https://github.com/SargamSharma21/route53-clone.git
cd route53-clone
```

### Backend (terminal 1)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m alembic upgrade head
python -m uvicorn app.main:app --reload --port 8000
```

The backend defaults to development mode, a local `route53.db` and localhost origins. To customize these, export environment variables in the shell before running migrations and the server. `backend/.env.example` documents the settings; the backend does not automatically load that file.

API: http://127.0.0.1:8000 · Swagger UI: http://127.0.0.1:8000/docs

### Frontend (terminal 2)

```bash
cd frontend
npm ci
cp .env.example .env.local
npm run dev
```

Set `BACKEND_URL=http://127.0.0.1:8000` in `frontend/.env.local`. Open http://localhost:3000 and use the demo credentials above.

## API overview

All resource endpoints require an authenticated session. State-changing requests require an allowed Origin. The paths below use `{zone_id}`, `{record_id}` and `{tag_id}` as placeholders.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| POST | `/api/auth/login` | Create session |
| GET | `/api/auth/me` | Current user |
| POST | `/api/auth/logout` | Revoke session |
| GET, POST | `/api/zones` | List/search or create zones |
| GET, PATCH, DELETE | `/api/zones/{zone_id}` | Read, update or delete zone |
| GET, POST | `/api/zones/{zone_id}/records` | List/search or create records |
| GET, PATCH, DELETE | `/api/zones/{zone_id}/records/{record_id}` | Read, update or delete record |
| POST | `/api/zones/{zone_id}/records/bulk` | Bulk create |
| POST | `/api/zones/{zone_id}/records/bulk-delete` | Bulk delete |
| GET, POST | `/api/zones/{zone_id}/tags` | List or create tags |
| PATCH, DELETE | `/api/zones/{zone_id}/tags/{tag_id}` | Update or delete tag |
| GET | `/api/history` | Filtered, paginated change history |

Zone lists support search, zone type, tier and pagination. Record lists support search, record type, routing policy, protection status and pagination. History supports zone, action and resource type filters. The API uses standard HTTP status codes, including 401 for unauthenticated access, 404 for missing or inaccessible resources, 409 for conflicts and 422 for request validation errors.

### Example workflow

Create a public zone in the UI, then create an A record named `www` with value `192.0.2.10` and TTL `300`. Edit its TTL, enable protection, remove protection before editing or deleting, and inspect change history. Delete custom records before deleting the zone. These operations only modify simulated DNS data.

## Testing

```bash
# Backend (with virtual environment activated)
cd backend
python -m pytest -v
```

The backend regression suite covers authentication, zone operations, eight routing policies, record conflicts, aliases, protection, bulk operations, tags, history and account isolation. The latest local run passed all 14 tests.

```bash
# Frontend (from repository root)
cd frontend
npx tsc --noEmit
npm run lint
npm run build
```

Manual production verification covered authentication, refresh/session persistence, CRUD, search/filtering, bulk operations, tags, history and data survival across a Railway redeployment.

## Deployment

| Service | Configuration |
| --- | --- |
| Vercel | Root `frontend`; `BACKEND_URL` set to the Railway HTTPS origin |
| Railway | Root `backend`; start command `sh start.sh`; one worker |
| Database | Persistent volume mounted at `/data`; `DB_PATH=/data/route53.db` |
| Production security | `APP_ENV=production`; `ALLOWED_ORIGINS=https://route53-clone-fawn.vercel.app` |
| Health check | `/api/health` |

The startup script applies Alembic migrations before launching Uvicorn. Hosting availability depends on provider usage limits and account status.

## Scope and limitations

- No real DNS resolution, domain registration, AWS resource provisioning, billing or IAM integration.
- Routing policies, aliases, health check references and public/private zone behavior are simulated configuration, not live traffic routing.
- Additional AWS sections are placeholders; BIND import/export, dark mode and keyboard shortcuts are not implemented.
- Public demo accounts share data among visitors using the same credentials. Production-grade identity management, login rate limiting, automated session cleanup and stronger concurrency controls are future work.
- SQLite and a single backend worker are appropriate for this assignment's workload; a multi-instance production system would require a different persistence strategy.

## Application Preview

### Hosted Zones
![Hosted Zones](docs/screenshots/hosted-zones.png)

### DNS Record Management
![DNS Records](docs/screenshots/dns-records.png)

### Create Record
![Create Record](docs/screenshots/create-record.png)

[View all application screenshots](docs/screenshots/)

## Acknowledgements

Built as an educational hiring assignment. AWS and Route 53 are trademarks of their respective owners. The interface uses the open-source Cloudscape Design System and is not affiliated with or endorsed by AWS.
