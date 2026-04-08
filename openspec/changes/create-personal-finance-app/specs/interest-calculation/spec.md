## ADDED Requirements

### Requirement: Pro-rata interest calculation
The system SHALL calculate interest using the formula: interest = principal × rate × days / 365. This applies to FDs, bonds, and cash debt for periodic payout modes.

#### Scenario: Calculate FD interest for a period
- **WHEN** an FD has principal 500000, rate 7%, and the calculation period is 150 days
- **THEN** the calculated interest is 500000 × 0.07 × 150 / 365 = 14383.56 (rounded to 2 decimal places)

#### Scenario: Calculate bond coupon for a period
- **WHEN** a bond has principal 200000, coupon rate 7.25%, and the period is 90 days
- **THEN** the calculated interest is 200000 × 0.0725 × 90 / 365 = 3575.34

### Requirement: Interest payout frequency support
The system SHALL support these payout frequencies for fixed-income instruments: monthly, quarterly, semi_annually, annually, and at_maturity. The payout frequency is stored in the asset metadata.

#### Scenario: Monthly payout frequency
- **WHEN** an FD has monthly payout frequency
- **THEN** interest is calculated for each calendar month and recorded as an interest transaction

#### Scenario: Quarterly payout frequency
- **WHEN** a bond has quarterly payout frequency
- **THEN** interest is calculated for each 3-month period and recorded as an interest transaction

#### Scenario: Semi-annual payout frequency
- **WHEN** an asset has semi_annually payout frequency
- **THEN** interest is calculated for each 6-month period

#### Scenario: Annual payout frequency
- **WHEN** an asset has annually payout frequency
- **THEN** interest is calculated for each 12-month period

### Requirement: At maturity with quarterly compounding
The system SHALL calculate interest for "at_maturity" payout type using quarterly compounding. The formula is: maturity_amount = principal × (1 + rate/4)^(4 × years). Interest = maturity_amount - principal.

#### Scenario: Calculate at-maturity interest for 1-year FD
- **WHEN** an FD has principal 500000, rate 7%, tenure 1 year, and payout is at_maturity
- **THEN** the system calculates using quarterly compounding: 500000 × (1 + 0.07/4)^4 = 535901.31, interest = 35901.31

#### Scenario: Calculate at-maturity interest for 3-year FD
- **WHEN** an FD has principal 1000000, rate 7.5%, tenure 3 years, and payout is at_maturity
- **THEN** the system calculates: 1000000 × (1 + 0.075/4)^12

### Requirement: RD interest calculation
The system SHALL calculate RD interest considering monthly installments. Each installment earns interest from its deposit date to the maturity date using the applicable rate.

#### Scenario: Calculate RD returns
- **WHEN** an RD has monthly installment 10000, rate 7%, and tenure 12 months
- **THEN** the system calculates interest for each monthly installment from its deposit date to maturity and sums the total interest

### Requirement: Generate interest transactions
The system SHALL provide an API to generate interest transactions for a given asset and date range. Generated interest transactions MUST be of type "interest" and reference the asset.

#### Scenario: Generate quarterly interest for an FD
- **WHEN** the admin requests interest generation for FD asset_id 5 for the period 2025-04-01 to 2025-06-30
- **THEN** the system calculates interest for 91 days and creates an interest transaction for that amount

#### Scenario: Skip duplicate interest generation
- **WHEN** interest has already been generated for a given asset and period
- **THEN** the system SHALL NOT create duplicate interest transactions and returns a message indicating interest already exists

### Requirement: FY interest income calculation
The system SHALL calculate total interest income for a financial year (Apr 1 to Mar 31) by summing all interest transactions within that date range, grouped by asset and person.

#### Scenario: FY interest income report
- **WHEN** the admin requests interest income for FY 2025-26
- **THEN** the system returns the sum of all interest transactions dated between 2025-04-01 and 2026-03-31, broken down by person and asset
