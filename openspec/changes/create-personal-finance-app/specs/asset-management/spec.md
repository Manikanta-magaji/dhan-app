## ADDED Requirements

### Requirement: Create an asset
The system SHALL allow the admin to create an asset belonging to a person. An asset MUST have: person_id, name, type, and currency (default INR). Optional fields: institution, start_date, end_date, metadata (JSON). The asset type MUST be one of: bank, fixed_deposit, recurring_deposit, bond, cash_debt, equity_account, mutual_fund_account, gold, other.

#### Scenario: Create a fixed deposit asset
- **WHEN** the admin creates an asset with type "fixed_deposit", person_id 1, name "SBI FD", institution "SBI", and metadata containing principal, interest_rate, maturity_date, and payout_frequency
- **THEN** the system creates the asset and returns it with a unique ID, created_at, and the full metadata

#### Scenario: Create an asset with invalid person_id
- **WHEN** the admin creates an asset with a person_id that does not exist
- **THEN** the system returns a 400 error indicating the person does not exist

#### Scenario: Create an asset with invalid type
- **WHEN** the admin creates an asset with a type not in the supported list
- **THEN** the system returns a 422 validation error

### Requirement: List assets
The system SHALL return a list of assets with optional filtering by person_id and asset type.

#### Scenario: List all assets
- **WHEN** the admin requests all assets without filters
- **THEN** the system returns all assets with their ID, name, type, person_id, institution, currency, start_date, end_date, metadata, and created_at

#### Scenario: Filter assets by person
- **WHEN** the admin requests assets with person_id=2
- **THEN** the system returns only assets belonging to person 2

#### Scenario: Filter assets by type
- **WHEN** the admin requests assets with type="fixed_deposit"
- **THEN** the system returns only fixed deposit assets

### Requirement: Get asset details
The system SHALL return the full details of a single asset by ID, including its current balance derived from transactions.

#### Scenario: Get asset with transactions
- **WHEN** the admin requests asset ID 1 which has transactions
- **THEN** the system returns the asset details with balance computed as SUM(transactions.amount) for that asset

#### Scenario: Get asset with no transactions
- **WHEN** the admin requests an asset that has no transactions
- **THEN** the system returns the asset details with balance as 0

#### Scenario: Get non-existent asset
- **WHEN** the admin requests an asset ID that does not exist
- **THEN** the system returns a 404 error

### Requirement: Update an asset
The system SHALL allow the admin to update an asset's name, institution, start_date, end_date, and metadata. The type and person_id MUST NOT be changeable after creation.

#### Scenario: Update asset metadata
- **WHEN** the admin updates asset ID 1's metadata to change interest_rate from 7.0 to 7.5
- **THEN** the system updates the metadata and returns the updated asset

#### Scenario: Attempt to change asset type
- **WHEN** the admin attempts to change the type of an existing asset
- **THEN** the system returns a 400 error indicating type cannot be changed

### Requirement: Delete an asset
The system SHALL allow the admin to delete an asset only if it has no transactions.

#### Scenario: Delete asset with no transactions
- **WHEN** the admin deletes an asset that has no transactions
- **THEN** the system removes the asset record

#### Scenario: Delete asset with transactions
- **WHEN** the admin attempts to delete an asset that has transactions
- **THEN** the system returns a 400 error indicating transactions must be removed first

### Requirement: Generic metadata model
The system SHALL store asset-specific data in a JSON metadata field. The metadata schema SHALL vary by asset type but MUST NOT require database schema migrations for new asset types.

#### Scenario: FD metadata structure
- **WHEN** an asset of type "fixed_deposit" is created
- **THEN** the metadata SHALL support fields: principal, interest_rate, maturity_date, payout_frequency (monthly/quarterly/semi_annually/annually/at_maturity)

#### Scenario: RD metadata structure
- **WHEN** an asset of type "recurring_deposit" is created
- **THEN** the metadata SHALL support fields: monthly_installment, interest_rate, tenure_months, payout_frequency

#### Scenario: Bond metadata structure
- **WHEN** an asset of type "bond" is created
- **THEN** the metadata SHALL support fields: principal, interest_rate (coupon rate), maturity_date, coupon_frequency, issuer, payment_mode

#### Scenario: Cash debt metadata structure
- **WHEN** an asset of type "cash_debt" is created
- **THEN** the metadata SHALL support fields: principal, interest_rate, borrower_name, maturity_date, interest_payment_mode, principal_repayment_mode

#### Scenario: Equity account metadata structure
- **WHEN** an asset of type "equity_account" is created
- **THEN** the metadata SHALL support fields: broker_name, account_number (optional)

#### Scenario: Unknown future asset type
- **WHEN** an asset of type "other" is created with arbitrary metadata
- **THEN** the system stores the metadata as-is without validation
