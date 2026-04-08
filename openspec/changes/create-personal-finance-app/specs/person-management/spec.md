## ADDED Requirements

### Requirement: Create a person
The system SHALL allow the admin to create a person with name, relationship (optional), and notes (optional). Each person SHALL have a unique auto-generated ID and a creation timestamp.

#### Scenario: Create person with all fields
- **WHEN** the admin submits a person with name "Father", relationship "father", and notes "Retired"
- **THEN** the system creates the person record and returns the person with a unique ID and created_at timestamp

#### Scenario: Create person with only required fields
- **WHEN** the admin submits a person with name "Mani" and no relationship or notes
- **THEN** the system creates the person record with relationship and notes as null

#### Scenario: Create person with duplicate name
- **WHEN** the admin submits a person with a name that already exists
- **THEN** the system SHALL still create the person (names are not unique constraints)

### Requirement: List all persons
The system SHALL return a list of all persons with their ID, name, relationship, notes, and created_at.

#### Scenario: List persons when persons exist
- **WHEN** the admin requests the list of persons
- **THEN** the system returns all persons ordered by name

#### Scenario: List persons when no persons exist
- **WHEN** the admin requests the list of persons and none have been created
- **THEN** the system returns an empty list

### Requirement: Get person details
The system SHALL return the details of a single person by ID, including a summary of their assets.

#### Scenario: Get existing person
- **WHEN** the admin requests person with a valid ID
- **THEN** the system returns the person's details including name, relationship, notes, and created_at

#### Scenario: Get non-existent person
- **WHEN** the admin requests a person with an ID that does not exist
- **THEN** the system returns a 404 error

### Requirement: Update a person
The system SHALL allow the admin to update a person's name, relationship, and notes.

#### Scenario: Update person name
- **WHEN** the admin updates person ID 1 with name "Manikanta"
- **THEN** the system updates the name and returns the updated person

#### Scenario: Update non-existent person
- **WHEN** the admin attempts to update a person ID that does not exist
- **THEN** the system returns a 404 error

### Requirement: Delete a person
The system SHALL allow the admin to delete a person only if they have no associated assets.

#### Scenario: Delete person with no assets
- **WHEN** the admin deletes a person who has no assets
- **THEN** the system removes the person record

#### Scenario: Delete person with assets
- **WHEN** the admin attempts to delete a person who has associated assets
- **THEN** the system returns a 400 error indicating assets must be removed first
