## ADDED Requirements

### Requirement: Create a transaction
The system SHALL allow the admin to create a transaction linked to an asset. A transaction MUST have: asset_id, date, type, and amount. Optional fields: description, metadata (JSON). The transaction type MUST be one of: deposit, withdrawal, interest, dividend, buy, sell, repayment, transfer, fee, tax, adjustment, default.

#### Scenario: Create a deposit transaction
- **WHEN** the admin creates a transaction with asset_id 1, type "deposit", amount 500000, date "2025-01-01"
- **THEN** the system creates the transaction with a positive amount and returns it with a unique ID and created_at

#### Scenario: Create a withdrawal transaction
- **WHEN** the admin creates a transaction with type "withdrawal" and amount 10000
- **THEN** the system stores the amount as negative (withdrawals reduce balance)

#### Scenario: Create transaction for non-existent asset
- **WHEN** the admin creates a transaction with an asset_id that does not exist
- **THEN** the system returns a 400 error

### Requirement: Transactions are immutable
The system SHALL NOT allow editing or deleting transactions after creation. Corrections MUST be made via adjustment transactions.

#### Scenario: Attempt to edit a transaction
- **WHEN** the admin attempts to update an existing transaction
- **THEN** the system returns a 405 error indicating transactions are immutable

#### Scenario: Attempt to delete a transaction
- **WHEN** the admin attempts to delete an existing transaction
- **THEN** the system returns a 405 error indicating transactions are immutable

#### Scenario: Correct a transaction via adjustment
- **WHEN** the admin needs to correct a previous transaction of +5000 that should have been +3000
- **THEN** the admin creates an adjustment transaction of -2000 with a description referencing the original

### Requirement: List transactions
The system SHALL return transactions with optional filtering by asset_id, type, and date range.

#### Scenario: List all transactions for an asset
- **WHEN** the admin requests transactions with asset_id=1
- **THEN** the system returns all transactions for that asset ordered by date descending

#### Scenario: Filter transactions by date range
- **WHEN** the admin requests transactions with start_date="2025-04-01" and end_date="2026-03-31"
- **THEN** the system returns only transactions within that date range

#### Scenario: Filter transactions by type
- **WHEN** the admin requests transactions with type="interest"
- **THEN** the system returns only interest transactions

#### Scenario: List transactions across all assets
- **WHEN** the admin requests transactions without specifying an asset_id
- **THEN** the system returns transactions across all assets with pagination

### Requirement: Derive balance from transactions
The system SHALL compute an asset's balance as the sum of all transaction amounts for that asset. Balances MUST NEVER be stored directly.

#### Scenario: Balance with mixed transactions
- **WHEN** an asset has transactions: deposit +500000, withdrawal -50000, interest +8750
- **THEN** the balance for that asset is 458750

#### Scenario: Balance for asset with no transactions
- **WHEN** an asset has no transactions
- **THEN** the balance is 0

#### Scenario: Historical balance at a specific date
- **WHEN** the admin requests the balance for an asset as of date "2025-06-30"
- **THEN** the system returns SUM(transactions.amount) where transaction date <= "2025-06-30"

### Requirement: Transaction amount sign convention
The system SHALL enforce sign conventions: deposits, interest, dividends, repayments, and sell proceeds are positive. Withdrawals, fees, taxes, and buy amounts are negative.

#### Scenario: Deposit is positive
- **WHEN** a deposit transaction is created with amount 100000
- **THEN** the stored amount is +100000

#### Scenario: Withdrawal is negative
- **WHEN** a withdrawal transaction is created with amount 50000
- **THEN** the stored amount is -50000

#### Scenario: Interest is positive
- **WHEN** an interest transaction is created with amount 8750
- **THEN** the stored amount is +8750

#### Scenario: Fee is negative
- **WHEN** a fee transaction is created with amount 500
- **THEN** the stored amount is -500

### Requirement: Paginated transaction listing
The system SHALL support pagination for transaction listings with configurable page size.

#### Scenario: Paginated results
- **WHEN** the admin requests transactions with page=1 and page_size=50
- **THEN** the system returns the first 50 transactions and total count for pagination
