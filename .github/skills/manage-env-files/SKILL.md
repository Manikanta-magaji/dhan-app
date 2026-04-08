---
name: manage-env-files
description: "Create or update .env and .env.example files. Use when adding, removing, or renaming environment variables, creating env files from scratch, or syncing .env.example to match .env. Triggers on: 'create .env', 'add env variable', 'update .env.example', 'sync env example', 'environment variables setup', 'add to env file'."
argument-hint: "Describe the variable(s) to add/remove, or say 'create from scratch' with the app context"
---

# Manage .env and .env.example Files

## Purpose

- `.env` — contains actual values used at runtime. Never committed to version control.
- `.env.example` — mirrors `.env` exactly in structure (variables + comments), but with **all values cleared**. Committed to version control as a template for new contributors.

## Rules

1. **Both files are always in sync**: every variable in `.env` has a corresponding empty entry in `.env.example`, and vice versa.
2. **Comments are preserved in both files**: section headers, inline comments, and blank lines appear identically in both.
3. **Values are stripped in `.env.example`**: `KEY=value` becomes `KEY=` in `.env.example`. Quoted values (`KEY="val"`) also become `KEY=`.
4. **No secrets in `.env.example`**: tokens, passwords, private keys, and connection strings must be blank.
5. **`.env` must be listed in `.gitignore`**: never commit real values.

## File Format Conventions

```dotenv
# ─── Section Header ──────────────────────────────────────
# Optional description of the section or variable below.
VARIABLE_NAME=value

# Another comment
OTHER_VAR=another_value
```

- Use `# ─── Section ───` style headers to group related variables.
- Place a blank line between sections.
- Put a descriptive comment above non-obvious variables.
- Use `SCREAMING_SNAKE_CASE` for all variable names.
- Do not use spaces around `=`.

## Corresponding .env.example Entry

For every block in `.env`:
```dotenv
# ─── Section Header ──────────────────────────────────────
# Optional description (copied verbatim)
VARIABLE_NAME=

# Another comment
OTHER_VAR=
```

## Procedure

### Creating both files from scratch

1. Identify all environment variables the application needs (from source code, `docker-compose.yml`, docs, etc.).
2. Group them into logical sections (e.g., Database, App, Auth, External Services).
3. Write `.env` with section comments and real/default values.
4. Derive `.env.example` by copying `.env` and clearing all values (keep comments and blank lines).
5. Verify `.env` is in `.gitignore`.

### Adding a new variable

1. Add the variable with its value to `.env` in the appropriate section, with a comment if needed.
2. Add the same variable with an **empty value** to the same location in `.env.example`, keeping the comment.

### Removing a variable

1. Delete the variable line (and its dedicated comment line, if any) from `.env`.
2. Delete the same lines from `.env.example`.
3. Do not leave orphaned blank lines; tidy the surrounding whitespace.

### Renaming a variable

1. Rename the key in `.env` (keep the value).
2. Rename the key in `.env.example` (keep the empty value).

### Syncing .env.example from an existing .env

1. Read `.env` line by line.
2. For comment lines (`#...`) and blank lines: copy verbatim.
3. For variable lines (`KEY=value`): output `KEY=` (strip everything after `=`).
4. Write the result to `.env.example`.

## Example

**.env**
```dotenv
# ─── Database ────────────────────────────────────────────
DATABASE_URL=sqlite+aiosqlite:///./data/app.db

# ─── Application ─────────────────────────────────────────
# Set to "true" to enable debug logging
DEBUG=true
API_HOST=0.0.0.0
API_PORT=8000
SECRET_KEY=supersecretkey123

# ─── Frontend ────────────────────────────────────────────
FRONTEND_URL=http://localhost:3000
REACT_APP_API_URL=http://localhost:8000/api

# ─── External Services ───────────────────────────────────
# API key for third-party integration
THIRD_PARTY_API_KEY=abc123xyz
```

**.env.example**
```dotenv
# ─── Database ────────────────────────────────────────────
DATABASE_URL=

# ─── Application ─────────────────────────────────────────
# Set to "true" to enable debug logging
DEBUG=
API_HOST=
API_PORT=
SECRET_KEY=

# ─── Frontend ────────────────────────────────────────────
FRONTEND_URL=
REACT_APP_API_URL=

# ─── External Services ───────────────────────────────────
# API key for third-party integration
THIRD_PARTY_API_KEY=
```

## .gitignore Check

Ensure `.env` (but not `.env.example`) is ignored:
```gitignore
.env
!.env.example
```
