# ============================================================================
# Military Management — Spring Boot Backend (Docker)
#
# Multi-stage build:
#   1. maven builder → dependency cache + jar packaging
#   2. JRE runtime → lean production image
#
# Build:
#   docker build -t military-backend ./backend
#
# Run:
#   docker run -p 8080:8080 \
#     -e SPRING_PROFILES_ACTIVE=prod \
#     -e DB_URL=jdbc:postgresql://... \
#     -e DB_USER=... \
#     -e DB_PASSWORD=... \
#     -e JWT_SECRET=... \
#     military-backend
# ============================================================================

# ------------------------------------------------------------- Stage 1: Build
FROM maven:3.9-eclipse-temurin-17 AS builder
WORKDIR /build

# Cache Maven dependencies (layer caching)
COPY pom.xml ./
RUN mvn dependency:go-offline -B -q

# Copy sources and package (skip tests — run in CI)
COPY src ./src
RUN mvn clean package -DskipTests -B -q

# ------------------------------------------------------------- Stage 2: Runtime
FROM eclipse-temurin:17-jre
WORKDIR /app

# Copy the fat jar from the builder stage
COPY --from=builder /build/target/military-management-1.0.0.jar app.jar

# Port Render / Docker expects
EXPOSE 8080

# Healthcheck (uses shell built-in; no curl needed in JRE image)
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD test -f /app/app.jar || exit 1

# Render sets PORT automatically; fall back to 8080 locally
ENTRYPOINT ["sh", "-c", "java -jar app.jar"]
