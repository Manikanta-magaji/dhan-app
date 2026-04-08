## ADDED Requirements

### Requirement: Single-user authentication
The system SHALL support a single admin user with username/password authentication. Passwords MUST be stored as bcrypt hashes, never in plain text.

#### Scenario: Login with valid credentials
- **WHEN** the admin submits correct username and password
- **THEN** the system returns a JWT access token

#### Scenario: Login with invalid credentials
- **WHEN** the admin submits incorrect username or password
- **THEN** the system returns a 401 error

#### Scenario: Access protected endpoint without token
- **WHEN** a request is made to any API endpoint (except login) without a valid JWT token
- **THEN** the system returns a 401 error

#### Scenario: Token expiration
- **WHEN** a JWT token has expired
- **THEN** the system returns a 401 error and the user must re-authenticate

### Requirement: Initial user setup
The system SHALL create a default admin user on first startup if no users exist. The default credentials SHALL be configurable via environment variables.

#### Scenario: First startup creates admin
- **WHEN** the application starts and no users exist in the database
- **THEN** the system creates an admin user with credentials from ADMIN_USERNAME and ADMIN_PASSWORD environment variables

#### Scenario: Skip creation if user exists
- **WHEN** the application starts and a user already exists
- **THEN** the system does not create a new user

### Requirement: Environment-based configuration
The system SHALL read all configuration from environment variables and/or a .env file. Configurable values MUST include: database path, JWT secret, admin credentials, CORS origins, and API port.

#### Scenario: Configure via .env file
- **WHEN** the application starts with a .env file containing DATABASE_URL, JWT_SECRET, ADMIN_USERNAME, ADMIN_PASSWORD
- **THEN** the system uses those values for configuration

#### Scenario: Missing required configuration
- **WHEN** JWT_SECRET is not set
- **THEN** the system SHALL generate a random secret and log a warning

### Requirement: Docker deployment
The system SHALL be deployable via Docker Compose with separate containers for backend and frontend. The backend container runs FastAPI with uvicorn. The frontend container serves the React build via nginx.

#### Scenario: Docker compose up
- **WHEN** the user runs `docker-compose up -d`
- **THEN** the backend is accessible on port 8000 and frontend on port 3000

#### Scenario: Data persistence
- **WHEN** containers are stopped and restarted
- **THEN** the SQLite database file is preserved via a Docker volume mount

### Requirement: CORS configuration
The system SHALL configure CORS to allow the frontend origin to make API requests. Allowed origins MUST be configurable via environment variables.

#### Scenario: Frontend makes API request
- **WHEN** the React frontend on port 3000 makes a request to the backend on port 8000
- **THEN** the backend includes proper CORS headers allowing the request

### Requirement: API documentation
The system SHALL expose auto-generated API documentation via FastAPI's built-in Swagger UI at /docs.

#### Scenario: Access API docs
- **WHEN** the user navigates to http://localhost:8000/docs
- **THEN** the system displays interactive Swagger API documentation
