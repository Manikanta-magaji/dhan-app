# Dhan Personal Wealth Tracker

A self-hosted personal wealth tracking platform built following transaction ledger principles.

## Features

- **Multi-person wealth tracking** - Track finances for yourself and family members
- **Transaction ledger model** - All balances derived from immutable transactions (never stored directly)
- **Multiple asset types** - Support for FDs, RDs, Bonds, Equity, Cash debt, and more
- **Automatic interest calculation** - FD/RD/Bond interest calculated automatically based on rate and frequency
- **Interest payout frequencies** - Monthly, Quarterly, Semi-annually, Annually, or At Maturity. At Maturity, the interest is calculated by quarterly compounding.
- **Financial year reporting** - Calculate income and returns for Indian FY (Apr-Mar)
- **Portfolio analytics** - Net worth computation, asset allocation,income tracking, Future income projection for a set of assets selected for a given time period, etc.
- **Generic asset model** - Extensible design using JSON metadata (no schema migrations for new asset types)

## Architecture Principles

1. **Never store balances** - All balances computed from transactions
2. **Immutable transactions** - Transactions can never be edited, only added
3. **Generic asset table** - All asset types stored in one table with JSON metadata
4. **Transaction-based calculations** - Net worth, income, and balances always derived from ledger

## Tech Stack

- **Backend**: Python, FastAPI, SQLAlchemy, SQLite
- **Frontend**: React.js
- **Database**: SQLite (with async support)
- **Deployment**: Docker & Docker Compose

## Project Structure

```
dhan-app/
├── backend/
│   ├── app/
│   │   ├── api/          # API endpoints
│   │   ├── services/     # Business logic
│   │   ├── models.py     # Database models
│   │   ├── schemas.py    # Pydantic schemas
│   │   ├── database.py   # Database setup
│   │   ├── config.py     # Configuration
│   │   └── main.py       # FastAPI app
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── services/     # API client
│   │   ├── App.js        # Main app
│   │   └── index.js      # Entry point
│   ├── package.json
│   ├── Dockerfile
│   └── nginx.conf
├── docs/                  # Documentation
├── docker-compose.yml
└── README.md
```

## Getting Started

### Prerequisites

- Docker and Docker Compose
- Or: Python 3.11+ and Node.js 18+ for local development

### Running with Docker

1. Clone the repository:
```bash
git clone <repository-url>
cd dhan-app
```

2. Create environment file:
```bash
cp .env.example .env
```

3. Start the application:
```bash
docker-compose up -d
```

4. Access the application:
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - API Documentation: http://localhost:8000/docs

### Local Development

#### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # or `venv\Scripts\activate` on Windows
pip install -r requirements.txt
python -m app.main
```

#### Frontend

```bash
cd frontend
npm install
npm start
```

## API Endpoints

### Auth
- `POST /api/auth/login` — Login, returns JWT token

### Persons
- `GET /api/persons` — List all persons
- `POST /api/persons` — Create person
- `GET /api/persons/{id}` — Get person
- `PUT /api/persons/{id}` — Update person
- `DELETE /api/persons/{id}` — Delete person

### Assets
- `GET /api/assets?person_id=&type=` — List assets (filterable)
- `POST /api/assets` — Create asset
- `GET /api/assets/{id}` — Get asset
- `PUT /api/assets/{id}` — Update asset
- `DELETE /api/assets/{id}` — Delete asset
- `POST /api/assets/{id}/generate-interest` — Generate interest transactions `{year, month}`

### Transactions (immutable ledger)
- `GET /api/transactions?asset_id=&type=&start_date=&end_date=` — List transactions
- `POST /api/transactions` — Create transaction
- `GET /api/transactions/{id}` — Get transaction (PUT/DELETE return 405)

### Holdings & Prices
- `GET /api/assets/{id}/holdings` — List equity holdings with valuations
- `POST /api/assets/{id}/holdings` — Create/update holding
- `POST /api/prices` — Add price entry
- `POST /api/prices/import` — CSV bulk price import
- `GET /api/prices/{symbol}/latest` — Latest price for symbol

### Analytics
- `GET /api/analytics/net-worth` — Net worth (total, by person, by type)
- `GET /api/analytics/allocation?person_id=` — Asset allocation percentages
- `GET /api/analytics/income/{fy_year}` — FY income (Apr–Mar) by person
- `GET /api/analytics/income/{fy_year}/breakdown` — Asset-level income breakdown
- `GET /api/analytics/net-worth/history?months=12` — Monthly net worth history
- `POST /api/analytics/income/projection` — Future income projection

## Database Schema

All data in SQLite (`data/dhan.db` by default, volume-mounted in Docker).

| Table | Key Columns |
|-------|-------------|
| `users` | id, username, password_hash |
| `persons` | id, name, relation, notes |
| `assets` | id, person_id, name, type, institution, currency, start_date, end_date, metadata (JSON) |
| `transactions` | id, asset_id, date, type, amount, description |
| `holdings` | id, asset_id, symbol, quantity, avg_price |
| `prices` | symbol, date, price, source |

## Configuration

All settings via environment variables (see `.env.example`):

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `sqlite+aiosqlite:///./data/dhan.db` | SQLite DB path |
| `JWT_SECRET` | *(required)* | Secret key for JWT signing |
| `JWT_ALGORITHM` | `HS256` | JWT algorithm |
| `JWT_EXPIRE_MINUTES` | `1440` | Token expiry (24 hours) |
| `ADMIN_USERNAME` | `admin` | Default admin username |
| `ADMIN_PASSWORD` | `admin123` | Default admin password (change this!) |
| `CORS_ORIGINS` | `http://localhost:3000` | Allowed CORS origins |

## Asset Types

| Type | Description | Key Metadata Fields |
|------|-------------|---------------------|
| `savings_account` | Bank savings account | — |
| `fd` | Fixed Deposit | `rate`, `frequency`, `principal` |
| `rd` | Recurring Deposit | `rate`, `monthly_installment`, `tenure_months` |
| `ppf` | Public Provident Fund | `rate` |
| `nps` | National Pension System | — |
| `bonds` | Bonds / Debentures | `rate`, `frequency`, `face_value` |
| `equity_account` | Stocks / Shares | — |
| `mutual_fund_account` | Mutual Funds | — |
| `real_estate` | Property | — |
| `other` | Other assets | — |

## Transaction Types

| Type | Sign | Description |
|------|------|-------------|
| `deposit` | + | Money added to asset |
| `withdrawal` | − | Money removed |
| `interest` | + | Interest earned |
| `dividend` | + | Dividend received |
| `buy` | − | Purchase (equity/MF) |
| `sell` | + | Sale proceeds |
| `adjustment` | ±| Manual correction entry |

