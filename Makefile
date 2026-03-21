.PHONY: help build build-backend build-frontend push push-backend push-frontend check-git-clean version up down logs restart clean install-backend install-frontend test

# Docker image configuration
DOCKER_REGISTRY ?= docker-lxc:5000
DOCKER_USERNAME ?= admin
IMAGE_NAME_BACKEND ?= dhan-backend
IMAGE_NAME_FRONTEND ?= dhan-frontend
DOCKER_IMAGE_BACKEND = $(DOCKER_REGISTRY)/$(IMAGE_NAME_BACKEND)
DOCKER_IMAGE_FRONTEND = $(DOCKER_REGISTRY)/$(IMAGE_NAME_FRONTEND)

# Version tagging based on git commits
COMMIT_COUNT := $(shell git rev-list --count HEAD 2>/dev/null || echo "0")
COMMIT_HASH := $(shell git rev-parse --short HEAD 2>/dev/null || echo "unknown")
VERSION := $(COMMIT_COUNT)-$(COMMIT_HASH)
BUILD_DATE := $(shell date -u +"%Y-%m-%dT%H:%M:%SZ")

help:
	@echo "Dhan Personal Wealth Tracker - Make Commands"
	@echo ""
	@echo "Build & Deploy:"
	@echo "  make build            - Build both backend and frontend images"
	@echo "  make build-backend    - Build backend Docker image"
	@echo "  make build-frontend   - Build frontend Docker image"
	@echo "  make push             - Push both images to registry"
	@echo "  make push-backend     - Push backend image to registry"
	@echo "  make push-frontend    - Push frontend image to registry"
	@echo "  make version          - Show current version tag"
	@echo ""
	@echo "Run & Manage:"
	@echo "  make up               - Start all services with Docker Compose"
	@echo "  make down             - Stop all services"
	@echo "  make logs             - View logs from all services"
	@echo "  make restart          - Restart all services"
	@echo "  make clean            - Clean up containers, volumes, and build artifacts"
	@echo ""
	@echo "Development:"
	@echo "  make install-backend  - Install backend dependencies"
	@echo "  make install-frontend - Install frontend dependencies"
	@echo "  make dev-backend      - Run backend in development mode"
	@echo "  make dev-frontend     - Run frontend in development mode"
	@echo ""
	@echo "Current version: $(VERSION)"

# Show current version
version:
	@echo "Commit Count: $(COMMIT_COUNT)"
	@echo "Commit Hash:  $(COMMIT_HASH)"
	@echo "Version:      $(VERSION)"
	@echo "Build Date:   $(BUILD_DATE)"
	@echo "Backend Image: $(DOCKER_IMAGE_BACKEND):$(VERSION)"
	@echo "Frontend Image: $(DOCKER_IMAGE_FRONTEND):$(VERSION)"

# Build backend Docker image
build-backend:
	@echo "Building backend Docker image: $(DOCKER_IMAGE_BACKEND):$(VERSION)"
	docker build \
		--build-arg BUILD_DATE=$(BUILD_DATE) \
		--build-arg VCS_REF=$(COMMIT_HASH) \
		--build-arg VERSION=$(VERSION) \
		-t $(DOCKER_IMAGE_BACKEND):$(VERSION) \
		-t $(DOCKER_IMAGE_BACKEND):latest \
		-f backend/Dockerfile \
		./backend
	@echo "Successfully built: $(DOCKER_IMAGE_BACKEND):$(VERSION)"

# Build frontend Docker image
build-frontend:
	@echo "Building frontend Docker image: $(DOCKER_IMAGE_FRONTEND):$(VERSION)"
	docker build \
		--build-arg BUILD_DATE=$(BUILD_DATE) \
		--build-arg VCS_REF=$(COMMIT_HASH) \
		--build-arg VERSION=$(VERSION) \
		--build-arg REACT_APP_BACKEND_API_BASE_URL=http://localhost:8000/api \
		-t $(DOCKER_IMAGE_FRONTEND):$(VERSION) \
		-t $(DOCKER_IMAGE_FRONTEND):latest \
		-f frontend/Dockerfile \
		./frontend
	@echo "Successfully built: $(DOCKER_IMAGE_FRONTEND):$(VERSION)"

# Build both images
build: build-backend build-frontend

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

# Push backend image to registry
push-backend: check-git-clean build-backend
	@echo "Pushing backend Docker image: $(DOCKER_IMAGE_BACKEND):$(VERSION)"
	docker push $(DOCKER_IMAGE_BACKEND):$(VERSION)
	docker push $(DOCKER_IMAGE_BACKEND):latest
	@echo "Successfully pushed: $(DOCKER_IMAGE_BACKEND):$(VERSION)"

# Push frontend image to registry
push-frontend: check-git-clean build-frontend
	@echo "Pushing frontend Docker image: $(DOCKER_IMAGE_FRONTEND):$(VERSION)"
	docker push $(DOCKER_IMAGE_FRONTEND):$(VERSION)
	docker push $(DOCKER_IMAGE_FRONTEND):latest
	@echo "Successfully pushed: $(DOCKER_IMAGE_FRONTEND):$(VERSION)"

# Push both images
push: push-backend push-frontend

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
	rm -rf data/dhan.db

install-backend:
	cd backend && pip install -r requirements.txt

install-frontend:
	cd frontend && npm install

dev-backend:
	cd backend && python -m app.main

dev-frontend:
	cd frontend && npm start
