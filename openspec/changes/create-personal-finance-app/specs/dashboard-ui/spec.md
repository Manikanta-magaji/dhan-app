## ADDED Requirements

### Requirement: Dashboard page
The system SHALL display a dashboard page showing: total net worth, total invested capital, passive income for current FY, and portfolio value. The dashboard SHALL include charts for net worth over time, asset allocation, and income breakdown.

#### Scenario: Dashboard with data
- **WHEN** the admin navigates to the dashboard
- **THEN** the system displays net worth, invested capital, passive income, portfolio value, and charts

#### Scenario: Dashboard with no data
- **WHEN** the admin navigates to the dashboard with no persons or assets created
- **THEN** the system displays zero values and empty charts with a prompt to add data

### Requirement: Persons page
The system SHALL provide a page to list, create, edit, and delete persons. The persons list SHALL show each person's name, relationship, and total net worth.

#### Scenario: View persons list
- **WHEN** the admin navigates to the persons page
- **THEN** the system displays all persons with their name, relationship, and computed net worth

#### Scenario: Create person from UI
- **WHEN** the admin fills the create person form and submits
- **THEN** the system creates the person and refreshes the list

### Requirement: Assets page
The system SHALL provide a page to list, create, edit, and delete assets. The list SHALL support filtering by person and asset type. Each asset SHALL show name, type, person, institution, balance, and key metadata.

#### Scenario: View assets list
- **WHEN** the admin navigates to the assets page
- **THEN** the system displays all assets with computed balances

#### Scenario: Filter assets by person
- **WHEN** the admin selects a person filter on the assets page
- **THEN** the list shows only that person's assets

#### Scenario: Create asset via form
- **WHEN** the admin selects asset type "fixed_deposit" in the create form
- **THEN** the form dynamically shows FD-specific fields (principal, interest_rate, maturity_date, payout_frequency)

### Requirement: Transactions page
The system SHALL provide a page to list and create transactions. The list SHALL support filtering by asset, type, and date range with pagination.

#### Scenario: View transactions list
- **WHEN** the admin navigates to the transactions page
- **THEN** the system displays transactions with date, asset name, type, amount, and description

#### Scenario: Create transaction from UI
- **WHEN** the admin fills the transaction form with asset, type, amount, and date
- **THEN** the system creates the transaction and refreshes the list

### Requirement: Portfolio page
The system SHALL provide a page showing equity holdings with current valuations, unrealized gains, and portfolio allocation.

#### Scenario: View portfolio
- **WHEN** the admin navigates to the portfolio page
- **THEN** the system displays holdings with symbol, quantity, avg_price, latest_price, market_value, and unrealized_gain

### Requirement: Reports page
The system SHALL provide a reports page with FY income reports, net worth by person, and income breakdown by asset.

#### Scenario: View FY income report
- **WHEN** the admin selects a financial year on the reports page
- **THEN** the system displays income breakdown by person and by type (interest, dividend)

### Requirement: Table features
All data tables in the UI SHALL support sorting by columns, text-based filtering, and pagination.

#### Scenario: Sort table by column
- **WHEN** the admin clicks a column header in any data table
- **THEN** the table sorts by that column, toggling ascending/descending

#### Scenario: Paginate large result sets
- **WHEN** a table has more than 50 rows
- **THEN** the system displays pagination controls
