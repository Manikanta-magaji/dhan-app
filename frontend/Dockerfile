FROM node:18-alpine as build

# Build metadata arguments
ARG BUILD_DATE
ARG VCS_REF
ARG VERSION

WORKDIR /app

# Install dependencies
COPY package.json ./
RUN npm install

# Copy source code
COPY public/ ./public/
COPY src/ ./src/

# Accept build arguments and set as environment variables
# These are embedded into the React build at build time
ARG REACT_APP_BACKEND_API_BASE_URL=http://localhost:8000/api
ENV REACT_APP_BACKEND_API_BASE_URL=$REACT_APP_BACKEND_API_BASE_URL

# Build the application
RUN npm run build

# Production stage
FROM nginx:alpine

# Add metadata labels
LABEL org.opencontainers.image.created="${BUILD_DATE}" \
      org.opencontainers.image.revision="${VCS_REF}" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.title="Dhan Frontend" \
      org.opencontainers.image.description="Personal wealth tracker frontend"

# Copy built files to nginx
COPY --from=build /app/build /usr/share/nginx/html

# Copy nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
