.PHONY: help build push check-git-clean version up down logs restart clean install-backend install-frontend test

# Docker image configuration
DOCKER_REGISTRY ?= docker-lxc:5000
DOCKER_USERNAME ?= admin
IMAGE_NAME ?= firefly
DOCKER_IMAGE = $(DOCKER_REGISTRY)/$(IMAGE_NAME)

# Version tagging based on git commits
COMMIT_COUNT := $(shell git rev-list --count HEAD 2>/dev/null || echo "0")
COMMIT_HASH := $(shell git rev-parse --short HEAD 2>/dev/null || echo "unknown")
VERSION := $(COMMIT_COUNT)-$(COMMIT_HASH)
BUILD_DATE := $(shell date -u +"%Y-%m-%dT%H:%M:%SZ")

help:
	@echo "Firefly Personal Wealth Tracker - Make Commands"
	@echo ""
	@echo "Available commands:"
	@echo "  make build           - Build Docker image with version tag"
	@echo "  make push            - Push Docker image to registry"
	@echo "  make version         - Show current version tag"
	@echo "  make up              - Start all services with Docker Compose"
	@echo "  make down            - Stop all services"
	@echo "  make logs            - View logs from all services"
	@echo "  make restart         - Restart all services"
	@echo "  make clean           - Clean up containers, volumes, and build artifacts"
	@echo "  make install-backend - Install backend dependencies"
	@echo "  make install-frontend- Install frontend dependencies"
	@echo "  make dev-backend     - Run backend in development mode"
	@echo "  make dev-frontend    - Run frontend in development mode"
	@echo ""
	@echo "Current version: $(VERSION)"

# Show current version
version:
	@echo "Commit Count: $(COMMIT_COUNT)"
	@echo "Commit Hash:  $(COMMIT_HASH)"
	@echo "Version:      $(VERSION)"
	@echo "Build Date:   $(BUILD_DATE)"
	@echo "Full Image:   $(DOCKER_IMAGE):$(VERSION)"

# Build Docker image
build:
	@echo "Building Docker image: $(DOCKER_IMAGE):$(VERSION)"
	docker build \
		--build-arg BUILD_DATE=$(BUILD_DATE) \
		--build-arg VCS_REF=$(COMMIT_HASH) \
		--build-arg VERSION=$(VERSION) \
		-t $(DOCKER_IMAGE):$(VERSION) \
		-t $(DOCKER_IMAGE):latest \
		.
	@echo "Successfully built: $(DOCKER_IMAGE):$(VERSION)"

# Check if git repository is clean (no uncommitted changes)
check-git-clean:
	@if [ "$(VERSION)" != "testing" ]; then \
		if [ -n "$$(git status --porcelain 2>/dev/null)" ]; then \
			echo "Error: Uncommitted changes detected. Commit your changes before pushing."; \
			echo "Or use VERSION=testing to bypass this check for testing purposes."; \
			echo ""; \
			exit 1; \
		fi; \
	else \
		echo "VERSION=testing - Skipping git clean check"; \
	fi

# Push Docker image to registry
push: check-git-clean build
	@echo "Pushing Docker image: $(DOCKER_IMAGE):$(VERSION)"
	docker push $(DOCKER_IMAGE):$(VERSION)
	docker push $(DOCKER_IMAGE):latest
	@echo "Successfully pushed: $(DOCKER_IMAGE):$(VERSION)"

up:
	docker-compose up -d

down:
	docker-compose down

logs:
	docker-compose logs -f

restart:
	docker-compose restart

clean:
	docker-compose down -v
	rm -rf backend/__pycache__
	rm -rf backend/app/__pycache__
	rm -rf frontend/node_modules
	rm -rf frontend/build
	rm -rf data/firefly.db

install-backend:
	cd backend && pip install -r requirements.txt

install-frontend:
	cd frontend && npm install

dev-backend:
	cd backend && python -m app.main

dev-frontend:
	cd frontend && npm start
