---
name: create-makefile
description: "Create or update a Makefile for this project. Use when adding new make targets, setting up build/deploy automation, Docker image builds, version tagging from git, dev environment commands, or structuring a new Makefile. Triggers on: 'create makefile', 'add make target', 'makefile for docker', 'automate build', 'make build push deploy'."
argument-hint: "Describe what targets or workflow you need (e.g., 'add a test target', 'add docker build for a new service')"
---

# Create or Update a Makefile

## Project Context

This project (Dhan / Firefly) uses GNU Make to orchestrate Docker image builds, registry pushes, local Docker Compose lifecycle, and developer workflows. The canonical Makefile is at the workspace root.

## Conventions Used In This Project

### Variable Naming
- Docker registry and image variables use `?=` (overridable from environment):
  ```makefile
  DOCKER_REGISTRY ?= docker-lxc:5000
  IMAGE_NAME_BACKEND ?= dhan-backend
  ```
- Derived variables use `=` (lazy evaluation) or `:=` (immediate):
  ```makefile
  DOCKER_IMAGE_BACKEND = $(DOCKER_REGISTRY)/$(IMAGE_NAME_BACKEND)
  COMMIT_COUNT := $(shell git rev-list --count HEAD 2>/dev/null || echo "0")
  ```

### Version Tagging
Always derive version from git (commit count + short hash), with safe fallbacks:
```makefile
COMMIT_COUNT := $(shell git rev-list --count HEAD 2>/dev/null || echo "0")
COMMIT_HASH  := $(shell git rev-parse --short HEAD 2>/dev/null || echo "unknown")
VERSION      := $(COMMIT_COUNT)-$(COMMIT_HASH)
BUILD_DATE   := $(shell date -u +"%Y-%m-%dT%H:%M:%SZ")
```

### .PHONY Declaration
All non-file targets must be listed in `.PHONY` at the top:
```makefile
.PHONY: help build push up down logs clean test
```

### help Target
Always provide a `help` target as the **first (default) target** with aligned output:
```makefile
help:
	@echo "Project Name - Make Commands"
	@echo ""
	@echo "Section:"
	@echo "  make target-name   - Description"
```

### Docker Build Targets
Pass build args for version metadata and pass context as the service subdirectory:
```makefile
build-backend:
	docker build \
		--build-arg BUILD_DATE=$(BUILD_DATE) \
		--build-arg VCS_REF=$(COMMIT_HASH) \
		--build-arg VERSION=$(VERSION) \
		-t $(DOCKER_IMAGE_BACKEND):$(VERSION) \
		-t $(DOCKER_IMAGE_BACKEND):latest \
		-f backend/Dockerfile \
		./backend
```

### Git-Clean Guard for Push Targets
Push targets must depend on `check-git-clean` to prevent pushing dirty builds:
```makefile
check-git-clean:
	@if [ -n "$$(git status --porcelain 2>/dev/null)" ]; then \
		echo "Error: Uncommitted changes detected."; \
		exit 1; \
	fi

push-backend: check-git-clean build-backend
	docker push $(DOCKER_IMAGE_BACKEND):$(VERSION)
	docker push $(DOCKER_IMAGE_BACKEND):latest
```

### Docker Compose Lifecycle
```makefile
up:
	docker-compose up -d

down:
	docker-compose down

logs:
	docker-compose logs -f

restart:
	docker-compose restart
```

### Developer Convenience Targets
```makefile
install-backend:
	cd backend && pip install -r requirements.txt

dev-backend:
	cd backend && python -m app.main

install-frontend:
	cd frontend && npm install

dev-frontend:
	cd frontend && npm start
```

### Clean Target
Remove build artifacts, Python caches, node_modules, and the local SQLite DB:
```makefile
clean:
	docker-compose down -v
	rm -rf backend/__pycache__ backend/app/__pycache__
	rm -rf frontend/node_modules frontend/build
	rm -rf data/dhan.db
```

## Procedure

1. Read the existing [Makefile](../../Makefile) to understand current targets before adding or modifying anything.
2. Add the new target name(s) to the `.PHONY` list at the top.
3. Add a help entry under the appropriate section (Build & Deploy / Run & Manage / Development / Testing).
4. Implement the target following the conventions above.
5. If adding a new service's Docker build/push, follow the same pattern as `build-backend` / `push-backend`.
6. Run `make help` (or `make <new-target> --dry-run`) to verify syntax and output.

## Best Practices

- Use `@` prefix to suppress command echo for `@echo` lines; omit it for real commands so they're visible.
- Always tag images with both `$(VERSION)` and `latest`.
- Never hardcode credentials; use environment variables or `?=` defaults.
- Keep target names lowercase with hyphens (e.g., `build-backend`, not `BuildBackend`).
- Group related targets with a comment header: `# Build targets`, `# Dev targets`.
- Prefer `$$(...)` (double-dollar) inside recipe shell commands to avoid premature Make expansion.
