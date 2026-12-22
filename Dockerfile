# ============================================================================
# Military Management — Multi-stage Docker build
#
# Stage 1: Build the Angular frontend
# Stage 2: Build the Spring Boot backend (embeds frontend static files)
# Stage 3: Run with JRE only (lean production image)
#
# Build:
#   docker build -t military-management .
#
# Run (with PostgreSQL):
#   docker run -p 8080:8080 \
#     -e SPRING_PROFILES_ACTIVE=prod \
#     -e DB_URL=jdbc:postgresql://... \
#     -e DB_USER=... \
#     -e DB_PASSWORD=... \
#     -e JWT_SECRET=... \
#     military-management
# ============================================================================

# ------------------------------------------------------------- Stage 1: Frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /build/frontend

# Install dependencies (devDeps required for Angular build)
COPY frontend/package*.json ./
RUN npm ci --no-audit --no-fund

# Build for production
COPY frontend/ .
RUN npm run build

# ------------------------------------------------------------- Stage 2: Backend
FROM maven:3.9-eclipse-temurin-17 AS backend-builder
WORKDIR /build

# Cache Maven dependencies
COPY backend/pom.xml ./backend/pom.xml
RUN cd backend && mvn dependency:go-offline -B -q

# Copy source and compiled frontend static files
COPY backend/src ./backend/src
COPY --from=frontend-builder /build/frontend/dist/frontend backend/src/main/resources/static

# Package the application (tests are run in CI)
RUN cd backend && mvn clean package -DskipTests -B -q

# ------------------------------------------------------------- Stage 3: Runtime
FROM eclipse-temurin:17-jre
WORKDIR /app

# Copy the fat jar from the builder stage
COPY --from=backend-builder /build/backend/target/military-management-1.0.0.jar app.jar

# Port Render / Docker expects
EXPOSE 8080

# Healthcheck for container orchestrators (uses shell built-in, no curl needed)
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD test -f /app/app.jar || exit 1

# Use PORT env var (Render sets this automatically)
ENTRYPOINT ["sh", "-c", "java -jar app.jar"]
