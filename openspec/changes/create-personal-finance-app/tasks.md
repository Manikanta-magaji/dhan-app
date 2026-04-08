## 1. Project Setup

- [x] 1.1 Create backend directory structure (app/api/, app/services/, sql/)
- [x] 1.2 Create backend requirements.txt with FastAPI, uvicorn, SQLAlchemy, aiosqlite, pydantic, python-jose, bcrypt, python-dotenv, jinjasql
- [x] 1.3 Create backend Dockerfile
- [x] 1.4 Create frontend directory with React app (npx create-react-app or manual setup)
- [x] 1.5 Create frontend Dockerfile and nginx.conf
- [x] 1.6 Create docker-compose.yml with backend and frontend services, SQLite volume mount
- [x] 1.7 Create .env.example with all configurable variables (DATABASE_URL, JWT_SECRET, ADMIN_USERNAME, ADMIN_PASSWORD, CORS_ORIGINS)

## 2. Backend Configuration & Database

- [x] 2.1 Implement config.py — load environment variables with defaults
- [x] 2.2 Implement database.py — async SQLite connection setup with aiosqlite/SQLAlchemy
- [x] 2.3 Implement models.py — SQLAlchemy models for persons, assets, transactions, holdings, prices
- [x] 2.4 Implement schemas.py — Pydantic schemas for all request/response models
- [x] 2.5 Implement main.py — FastAPI app with CORS middleware, startup event for DB init and default user creation

## 3. Authentication

- [x] 3.1 Implement auth service — JWT token generation, password hashing with bcrypt, token verification
- [x] 3.2 Implement POST /api/auth/login endpoint
- [x] 3.3 Implement auth dependency for protecting API routes
- [x] 3.4 Implement default admin user creation on first startup from env vars

## 4. Person Management API

- [x] 4.1 Implement POST /api/persons — create a person
- [x] 4.2 Implement GET /api/persons — list all persons
- [x] 4.3 Implement GET /api/persons/{id} — get person details
- [x] 4.4 Implement PUT /api/persons/{id} — update a person
- [x] 4.5 Implement DELETE /api/persons/{id} — delete person (only if no assets)

## 5. Asset Management API

- [x] 5.1 Implement POST /api/assets — create an asset with JSON metadata validation per type
- [x] 5.2 Implement GET /api/assets — list assets with filters (person_id, type)
- [x] 5.3 Implement GET /api/assets/{id} — get asset details with computed balance
- [x] 5.4 Implement PUT /api/assets/{id} — update asset (name, institution, metadata; block type/person_id changes)
- [x] 5.5 Implement DELETE /api/assets/{id} — delete asset (only if no transactions)

## 6. Transaction Ledger API

- [x] 6.1 Implement POST /api/transactions — create transaction with sign convention enforcement
- [x] 6.2 Implement GET /api/transactions — list transactions with filters (asset_id, type, date range) and pagination
- [x] 6.3 Implement balance derivation utility — SUM(amount) for asset, with optional date cutoff
- [x] 6.4 Block PUT/DELETE on transactions (return 405 Method Not Allowed)

## 7. Interest Calculation Service

- [x] 7.1 Implement pro-rata interest calculation (principal × rate × days / 365)
- [x] 7.2 Implement at-maturity quarterly compounding calculation
- [x] 7.3 Implement RD interest calculation (per-installment interest)
- [x] 7.4 Implement POST /api/assets/{id}/generate-interest — generate interest transactions for a date range with duplicate detection

## 8. Equity Portfolio

- [x] 8.1 Implement holdings management — create/update holdings from buy/sell transactions (weighted avg price)
- [x] 8.2 Implement GET /api/assets/{id}/holdings — list holdings with valuation and unrealized gains
- [x] 8.3 Implement POST /api/prices — manual price entry
- [x] 8.4 Implement POST /api/prices/import — CSV price import
- [x] 8.5 Implement GET /api/prices/{symbol}/latest — get latest price for a symbol

## 9. Analytics & Reporting API

- [x] 9.1 Implement GET /api/analytics/net-worth — total net worth, by person, by asset type
- [x] 9.2 Implement GET /api/analytics/allocation — asset allocation percentages with optional person filter
- [x] 9.3 Implement GET /api/analytics/income/{fy_year} — FY income report by person and type
- [x] 9.4 Implement GET /api/analytics/income/{fy_year}/breakdown — income breakdown by individual asset
- [x] 9.5 Implement GET /api/analytics/net-worth/history — net worth time series (monthly)
- [x] 9.6 Implement POST /api/analytics/income/projection — future income projection for selected assets and period

## 10. Frontend — Core Setup & Layout

- [x] 10.1 Set up React project with routing (react-router-dom)
- [x] 10.2 Implement API service layer (axios/fetch client with JWT auth headers)
- [x] 10.3 Implement login page and auth context (store JWT, redirect on 401)
- [x] 10.4 Implement main layout with navigation sidebar (Dashboard, Persons, Assets, Transactions, Portfolio, Reports)

## 11. Frontend — Pages

- [x] 11.1 Implement Dashboard page — net worth, invested capital, passive income, portfolio value, charts (net worth over time, allocation pie, income bar)
- [x] 11.2 Implement Persons page — list with net worth, create/edit/delete forms
- [x] 11.3 Implement Assets page — list with balance, filters (person, type), create/edit/delete forms with dynamic metadata fields per asset type
- [x] 11.4 Implement Transactions page — list with filters (asset, type, date range), pagination, create form
- [x] 11.5 Implement Portfolio page — holdings table with valuations, unrealized gains, price entry
- [x] 11.6 Implement Reports page — FY income report, income breakdown, person-level summary

## 12. Frontend — Shared Components

- [x] 12.1 Implement reusable data table component with sorting, filtering, and pagination
- [x] 12.2 Implement chart components (net worth line chart, allocation pie chart, income bar chart)
- [x] 12.3 Implement form components for asset creation with dynamic fields based on asset type

## 13. Integration & Deployment

- [x] 13.1 Test docker-compose up with both services, verify frontend-to-backend communication
- [x] 13.2 Verify SQLite data persistence across container restarts
- [x] 13.3 Verify Swagger API docs accessible at /docs
- [x] 13.4 Update README with final API endpoints, configuration docs, and setup instructions
