## ADDED Requirements

### Requirement: Net worth computation
The system SHALL compute total net worth as the sum of all asset balances across all persons. Net worth MUST be derived from transactions, never stored. For equity accounts, market value (quantity × latest_price) SHALL be used instead of transaction balance.

#### Scenario: Net worth with multiple asset types
- **WHEN** the system has bank balance 100000, FD balance 500000, equity market value 300000
- **THEN** total net worth = 900000

#### Scenario: Net worth by person
- **WHEN** the admin requests net worth grouped by person
- **THEN** the system returns each person's name and their total net worth

#### Scenario: Net worth by asset type
- **WHEN** the admin requests net worth grouped by asset type
- **THEN** the system returns totals for each asset type (bank, fixed_deposit, bond, equity, etc.)

### Requirement: Asset allocation
The system SHALL compute asset allocation as the percentage of total net worth held in each asset type.

#### Scenario: Compute allocation percentages
- **WHEN** total net worth is 1000000 with equity 450000, FD 300000, bonds 200000, cash 50000
- **THEN** allocation is equity 45%, FD 30%, bonds 20%, cash 5%

#### Scenario: Allocation filtered by person
- **WHEN** the admin requests allocation for person_id=1
- **THEN** the system returns allocation percentages only for that person's assets

### Requirement: Financial year income report
The system SHALL calculate income for the Indian financial year (April 1 to March 31). Income includes transactions of type: interest, dividend, and capital gains (sell transactions where sell price > buy price).

#### Scenario: FY income for a year
- **WHEN** the admin requests income for FY 2025-26
- **THEN** the system returns income broken down by type (interest, dividend) and by person for dates between 2025-04-01 and 2026-03-31

#### Scenario: FY income with no transactions
- **WHEN** the admin requests FY income for a year with no income transactions
- **THEN** the system returns all categories with amount 0

#### Scenario: FY income by person
- **WHEN** the admin requests FY income grouped by person
- **THEN** the system returns each person with their interest, dividend, and total income

### Requirement: Income breakdown by instrument
The system SHALL provide income breakdown by individual asset, showing how much income each FD, bond, or other asset contributed.

#### Scenario: Fixed income breakdown
- **WHEN** the admin requests income breakdown for FY 2025-26
- **THEN** the system returns each asset name, type, and total income (interest/dividend) for that period

### Requirement: Net worth over time
The system SHALL compute net worth at any historical date by summing all transactions up to that date.

#### Scenario: Historical net worth
- **WHEN** the admin requests net worth as of 2025-06-30
- **THEN** the system returns total net worth computed from all transactions dated on or before 2025-06-30

#### Scenario: Net worth time series
- **WHEN** the admin requests net worth trend for the past 12 months
- **THEN** the system returns monthly net worth values for each of the last 12 months

### Requirement: Future income projection
The system SHALL project future income for a selected set of assets over a given time period, based on their interest rates and payout frequencies.

#### Scenario: Project FD income for next 12 months
- **WHEN** the admin selects 3 FDs and requests income projection for the next 12 months
- **THEN** the system returns projected interest income per month and total, based on each FD's principal, rate, and payout frequency

#### Scenario: Project income for mixed assets
- **WHEN** the admin selects FDs and bonds for projection over 6 months
- **THEN** the system returns combined projected income for the selected period
