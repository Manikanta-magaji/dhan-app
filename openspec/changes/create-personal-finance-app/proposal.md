## Why

We need a self-hosted personal wealth tracking platform that allows a single admin user to manage financial assets across multiple family members. Current personal finance tools are either cloud-dependent, lack Indian financial year support, or don't handle the variety of Indian financial instruments (FDs, RDs, bonds, cash debt). Building this from scratch gives full control, privacy, and customization for personal wealth management.

## What Changes

- **New full-stack application** built with FastAPI (Python) backend and React.js frontend
- **Transaction ledger model** where all balances are derived from immutable transactions (never stored directly)
- **Generic asset model** using a single `assets` table with JSON metadata to support all asset types without schema migrations
- **Person management** to track finances for multiple family members
- **Asset management** supporting: bank accounts, fixed deposits, recurring deposits, bonds, cash debt, equity accounts, mutual fund accounts, gold, and other assets
- **Transaction recording** with types: deposit, withdrawal, interest, dividend, buy, sell, repayment, transfer, fee, tax, adjustment
- **Interest calculation engine** supporting pro-rata calculations and multiple payout frequencies (monthly, quarterly, semi-annually, annually, at maturity with quarterly compounding)
- **Equity portfolio tracking** with holdings, average price, market value, and unrealized gains
- **Financial year reporting** for Indian FY (Apr–Mar) with income breakdown by person and type
- **Analytics dashboard** with net worth computation, asset allocation, income tracking, and future income projection
- **Price tracking** for equity market prices (manual entry, CSV import)
- **Containerized deployment** via Docker and Docker Compose
- **SQLite database** with async support for simplicity and self-hosting

## Capabilities

### New Capabilities
- `person-management`: CRUD operations for managing persons/family members with relationship tracking
- `asset-management`: Generic asset CRUD with JSON metadata supporting all asset types (FD, RD, bond, equity, bank, cash debt, gold, mutual fund, other)
- `transaction-ledger`: Immutable transaction recording, balance derivation, and transaction type handling
- `interest-calculation`: Pro-rata interest calculation engine for FDs, RDs, bonds, and cash debt with multiple payout frequencies
- `equity-portfolio`: Equity holdings tracking, buy/sell transactions, dividend recording, portfolio valuation, and price tracking
- `analytics-reporting`: Net worth computation, asset allocation, FY income reporting, income breakdown by person/type, and future income projection
- `dashboard-ui`: React frontend with dashboard, persons, assets, transactions, portfolio, and reports pages
- `auth-and-deployment`: Single-user authentication, Docker containerization, and deployment configuration

### Modified Capabilities
<!-- No existing capabilities to modify - this is a greenfield project -->

## Impact

- **New codebase**: Full backend (`backend/`) and frontend (`frontend/`) directories
- **New API surface**: REST endpoints for persons, assets, transactions, holdings, analytics, and authentication
- **Database**: New SQLite database with tables for persons, assets, transactions, holdings, and prices
- **Dependencies**: Python (FastAPI, SQLAlchemy, Pydantic), Node.js (React), Docker
- **Infrastructure**: Docker Compose setup with backend, frontend (nginx), and persistent SQLite volume
