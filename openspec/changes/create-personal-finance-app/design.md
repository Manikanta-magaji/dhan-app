## Context

This is a greenfield personal wealth tracking platform for a single admin user managing finances across multiple family members. The system tracks Indian financial instruments (FDs, RDs, bonds, cash debt, equity) and provides analytics like net worth, FY income, and asset allocation. It must be self-hosted, private, and simple to deploy.

There is no existing codebase. The README and architecture docs define clear constraints: transaction ledger model, generic asset table with JSON metadata, immutable transactions, and balances always derived from the ledger.

**Tech stack (decided):** Python/FastAPI backend, React.js frontend, SQLite database, JinjaSQL for query templating, Docker for deployment.

## Goals / Non-Goals

**Goals:**
- Build a working full-stack application with all CRUD operations for persons, assets, and transactions
- Implement the transaction ledger model where balances are never stored
- Support all defined asset types via a generic asset table with JSON metadata
- Provide interest calculation for fixed-income instruments (FD, RD, bond, cash debt) with multiple payout frequencies
- Deliver equity portfolio tracking with holdings and valuation
- Enable financial year reporting (Indian FY: Apr–Mar) and analytics (net worth, allocation, income)
- Single-user authentication with hashed passwords
- Containerized deployment with Docker Compose

**Non-Goals:**
- Multi-user/multi-admin support
- Automatic bank/brokerage API integrations
- Tax filing or budgeting features
- Cryptocurrency support
- Real-time price feeds (manual/CSV only)
- Mobile app

## Decisions

### 1. SQLite over PostgreSQL
**Choice:** SQLite with async support (aiosqlite)
**Rationale:** Single-user application with <10K transactions and <100 assets. SQLite is zero-config, file-based, perfect for self-hosting. No need for a separate database container.
**Alternative considered:** PostgreSQL — adds deployment complexity (separate container, connection management) without benefit at this scale.

### 2. Generic Asset Table with JSON Metadata
**Choice:** Single `assets` table with a `metadata` JSON column for asset-specific fields.
**Rationale:** Avoids schema explosion from asset-specific tables. New asset types (PPF, NPS, real estate) can be added without migrations. Asset-specific logic lives in service code, not schema.
**Alternative considered:** Separate tables per asset type — rejected due to maintenance burden and migration complexity for each new type.

### 3. JinjaSQL for Query Templating
**Choice:** JinjaSQL for dynamic SQL generation instead of heavy ORM usage.
**Rationale:** Analytics queries (net worth, income aggregation, allocation) benefit from direct SQL. JinjaSQL provides templating with parameterized queries for safety. Simple CRUD can use SQLAlchemy core.
**Alternative considered:** Pure SQLAlchemy ORM — overly complex for the aggregation-heavy analytics queries this system needs.

### 4. Immutable Transaction Ledger
**Choice:** Transactions cannot be edited or deleted. Corrections use adjustment transactions.
**Rationale:** Ensures full audit trail, prevents data corruption, and allows historical balance reconstruction at any point in time.

### 5. Interest Calculation as a Service
**Choice:** Interest calculated on-demand by a service layer, not stored as pre-computed values.
**Rationale:** Interest depends on date ranges which change constantly. Computing on-demand ensures accuracy. For "At Maturity" payout type, quarterly compounding is applied per the requirements.

### 6. Frontend Architecture
**Choice:** React.js SPA communicating with FastAPI via REST API.
**Rationale:** Clear separation of concerns. React handles rich UI interactions (charts, tables with sorting/filtering/pagination). FastAPI serves JSON. Frontend served via nginx in production.

### 7. Authentication
**Choice:** Simple JWT-based single-user auth with bcrypt-hashed passwords.
**Rationale:** Single admin user, self-hosted. No need for OAuth/OIDC complexity. JWT tokens for stateless API auth.

### 8. Project Structure
```
backend/
├── app/
│   ├── api/            # FastAPI route handlers
│   │   ├── persons.py
│   │   ├── assets.py
│   │   ├── transactions.py
│   │   ├── analytics.py
│   │   ├── holdings.py
│   │   └── auth.py
│   ├── services/       # Business logic
│   │   ├── interest.py
│   │   ├── analytics.py
│   │   ├── portfolio.py
│   │   └── income.py
│   ├── models.py       # SQLAlchemy models
│   ├── schemas.py      # Pydantic request/response schemas
│   ├── database.py     # DB connection setup
│   ├── config.py       # Environment-based configuration
│   └── main.py         # FastAPI app entry point
├── sql/                # JinjaSQL templates
├── requirements.txt
└── Dockerfile

frontend/
├── src/
│   ├── components/     # Reusable UI components
│   ├── pages/          # Page-level components (Dashboard, Assets, etc.)
│   ├── services/       # API client functions
│   ├── App.js
│   └── index.js
├── package.json
├── Dockerfile
└── nginx.conf
```

## Risks / Trade-offs

- **[SQLite concurrency]** → Single-user app with low write volume; WAL mode handles concurrent reads. Not a concern at this scale.
- **[JSON metadata not queryable via SQL indexes]** → Asset count is small (<100). Full table scans on assets are negligible. If needed, SQLite JSON functions can filter metadata.
- **[On-demand interest calculation performance]** → With <100 assets, computing interest on every request is fast. If it becomes slow, add caching with TTL.
- **[No automatic price updates]** → Equity valuations require manual price entry or CSV import. Acceptable for v1; API integrations can be added later.
- **[Single point of failure]** → SQLite file-based DB. Mitigated by regular backups and Docker volume persistence.

## Open Questions

- Exact chart library for frontend (Chart.js vs Recharts vs similar)
- Whether to add CSV import for bulk transaction loading in v1 or defer
