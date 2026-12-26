# ============================================================================
# Military Management — Angular Frontend (Docker)
#
# Multi-stage build:
#   1. node builder → npm install + ng build
#   2. nginx → serves the compiled static files
#
# Build:
#   docker build -t military-frontend ./frontend
#
# Run (standalone, proxies /api to backend):
#   docker run -p 4200:80 \
#     -e API_BASE_URL=http://localhost:8080 \
#     military-frontend
# ============================================================================

# ------------------------------------------------------------- Stage 1: Build
FROM node:20-alpine AS builder
WORKDIR /app

# Cache dependencies first
COPY package*.json ./
RUN npm ci --include=dev --no-audit --no-fund

# Copy sources and build for production
COPY . .
RUN npm run build

# ------------------------------------------------------------- Stage 2: Serve
FROM nginx:1.27-alpine
WORKDIR /usr/share/nginx/html

# Defaults for local Docker runs; Render-provided values override these.
ENV PORT=80 \
    API_BASE_URL=http://localhost:8080

# envsubst is needed to inject runtime env vars into nginx.conf
RUN apk add --no-cache gettext

# Remove default nginx static assets
RUN rm -rf ./*

# Copy compiled Angular application
COPY --from=builder /app/dist/frontend/browser ./

# Copy nginx config (injects runtime API base URL + /api proxy)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Port nginx listens on
EXPOSE 80

# Render sets PORT; fall back to 80 locally
ENTRYPOINT ["sh", "-c", "envsubst '$API_BASE_URL $PORT' < /etc/nginx/conf.d/default.conf > /etc/nginx/conf.d/default.conf.env && mv /etc/nginx/conf.d/default.conf.env /etc/nginx/conf.d/default.conf && nginx -g 'daemon off;'"]
