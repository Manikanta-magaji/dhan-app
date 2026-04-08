## ADDED Requirements

### Requirement: Track equity holdings
The system SHALL track equity holdings per equity_account asset. Each holding has: asset_id, symbol (stock ticker), quantity, and avg_price. Holdings are derived from buy/sell transactions.

#### Scenario: Create holding from buy transaction
- **WHEN** a buy transaction is recorded for symbol "RELIANCE" with quantity 10 at price 2500
- **THEN** the system creates or updates the holding with quantity=10 and avg_price=2500

#### Scenario: Update holding on additional buy
- **WHEN** an existing holding has quantity 10, avg_price 2500, and a new buy of 10 shares at 2600 is recorded
- **THEN** the holding updates to quantity=20, avg_price=2550 (weighted average)

#### Scenario: Reduce holding on sell
- **WHEN** a holding has quantity 20 and a sell transaction for 5 shares is recorded
- **THEN** the holding updates to quantity=15, avg_price remains unchanged

#### Scenario: Sell all shares
- **WHEN** a sell transaction for the full quantity of a holding is recorded
- **THEN** the holding quantity becomes 0

### Requirement: Portfolio valuation
The system SHALL compute portfolio value using: market_value = quantity × latest_price for each holding. Total portfolio value is the sum across all holdings.

#### Scenario: Compute portfolio value with prices
- **WHEN** holdings are RELIANCE (10 shares) and TCS (5 shares) with latest prices 2600 and 3500
- **THEN** total portfolio value = (10 × 2600) + (5 × 3500) = 43500

#### Scenario: Portfolio value with missing price
- **WHEN** a holding has no recorded price
- **THEN** the system uses avg_price as fallback for valuation

### Requirement: Unrealized gains calculation
The system SHALL compute unrealized gains for each holding as: unrealized_gain = (latest_price - avg_price) × quantity.

#### Scenario: Positive unrealized gain
- **WHEN** a holding has avg_price 2500, latest_price 2800, quantity 10
- **THEN** unrealized_gain = (2800 - 2500) × 10 = 3000

#### Scenario: Negative unrealized gain (loss)
- **WHEN** a holding has avg_price 2500, latest_price 2200, quantity 10
- **THEN** unrealized_gain = (2200 - 2500) × 10 = -3000

### Requirement: Dividend tracking
The system SHALL record dividends as transactions of type "dividend" linked to the equity_account asset.

#### Scenario: Record a dividend
- **WHEN** a dividend of 2000 is received for the equity account
- **THEN** a dividend transaction with amount +2000 is created for that asset

### Requirement: Price tracking
The system SHALL store market prices with: symbol, date, price, and source. Prices can be entered manually or imported via CSV.

#### Scenario: Manual price entry
- **WHEN** the admin enters price for RELIANCE as 2600 on date 2025-06-15 with source "manual"
- **THEN** the system stores the price record

#### Scenario: CSV price import
- **WHEN** the admin uploads a CSV with columns symbol, date, price
- **THEN** the system imports all price records with source "csv_import"

#### Scenario: Get latest price for a symbol
- **WHEN** the admin requests the latest price for "RELIANCE"
- **THEN** the system returns the price record with the most recent date

### Requirement: List holdings for an equity account
The system SHALL return all holdings for a given equity_account asset, including current valuation and unrealized gains.

#### Scenario: List holdings with valuations
- **WHEN** the admin requests holdings for equity_account asset_id 10
- **THEN** the system returns each holding with symbol, quantity, avg_price, latest_price, market_value, and unrealized_gain
