# Firefly Personal Wealth Tracker

A self-hosted personal wealth tracking platform built following transaction ledger principles.

## Features

- **Multi-person wealth tracking** - Track finances for yourself and family members
- **Transaction ledger model** - All balances derived from immutable transactions (never stored directly)
- **Multiple asset types** - Support for bank accounts, FDs, RDs, bonds, equity, cash debt, and more
- **Automatic interest calculation** - FD/RD/Bond interest calculated automatically based on rate and frequency
- **Interest payout frequencies** - Monthly, Quarterly, Semi-annually, Annually, or At Maturity
- **Financial year reporting** - Calculate income and returns for Indian FY (Apr-Mar)
- **Portfolio analytics** - Net worth computation, asset allocation, and income tracking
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
firefly/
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
cd firefly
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

### Persons
- `GET /api/persons` - List all persons
- `POST /api/persons` - Create a person
- `GET /api/persons/{id}` - Get person details
- `PUT /api/persons/{id}` - Update person
- `DELETE /api/persons/{id}` - Delete person

### Assets
- `GET /api/assets` - List all assets
- `POST /api/assets` - Create an asset
- `GET /api/assets/{id}` - Get asset details
- `PUT /api/assets/{id}` - Update asset
- `DELETE /api/assets/{id}` - Delete asset

### Transactions
- `GET /api/transactions` - List transactions
- `POST /api/transactions` - Create a transaction
- `GET /api/transactions/{id}` - Get transaction details
- **Note**: Transactions are immutable - no update or delete

### Analytics
- `GET /api/analytics/net-worth` - Calculate total net worth
- `GET /api/analytics/income/{year}` - Get financial year income
- `GET /api/analytics/allocation` - Get portfolio allocation
- `GET /api/analytics/balances` - Get all asset balances

### Interest Calculation
- `POST /api/interest/calculate/{asset_id}` - Calculate/generate interest for an asset
- `POST /api/interest/calculate-all` - Calculate interest for all fixed income assets

## Database Schema

### persons
- id, name, relationship_type, notes, created_at

### assets
- id, person_id, name, type, institution, currency, start_date, end_date, asset_metadata, created_at

### transactions (immutable ledger)
- id, asset_id, date, type, amount, description, transaction_metadata, created_at

### holdings
- id, asset_id, symbol, quantity, avg_price

### prices
- id, symbol, date, price, source

## Configuration

All configuration is managed through environment variables (`.env` file):

- `DATABASE_URL` - Database connection string
- `DEFAULT_CURRENCY` - Default currency (INR)
- `FINANCIAL_YEAR_START_MONTH` - FY start month (4 for April)
- `FINANCIAL_YEAR_START_DAY` - FY start day (1)
- `FRONTEND_URL` - Frontend URL for CORS

## Asset Types

Supported asset types:
- `bank` - Bank accounts
- `fixed_deposit` - Fixed deposits
- `recurring_deposit` - Recurring deposits
- `bond` - Bonds
- `cash_debt` - Informal loans
- `equity_account` - Stock brokerage accounts
- `mutual_fund_account` - Mutual fund accounts
- `gold` - Gold investments
- `other` - Other assets

## Transaction Types

- `deposit` - Money added to account
- `withdrawal` - Money removed from account
- `interest` - Interest earned
- `dividend` - Dividend received
- `buy` - Purchase of securities
- `sell` - Sale of securities
- `repayment` - Loan repayment
- `transfer` - Transfer between accounts
- `fee` - Fees/charges
- `tax` - Tax payments
- `adjustment` - Correction entries
- `default` - Other transactions

## License

MIT License - See LICENSE file for details

## Contributing

This is a personal project, but suggestions and improvements are welcome via issues and pull requests.
