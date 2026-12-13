#!/usr/bin/env bash
# =============================================================================
#  Command Center — script de gestion du backend et du frontend
#
#  Usage :
#    ./manage.sh start [--postgres] [--rebuild] [--no-frontend] [--no-backend]
#    ./manage.sh stop
#    ./manage.sh restart [--postgres]
#    ./manage.sh status
#    ./manage.sh logs [backend|frontend|db] [-f]
#    ./manage.sh build [backend|frontend|all]
#    ./manage.sh test  [backend|frontend|all]
#    ./manage.sh db    [up|down|reset|logs|psql]
#    ./manage.sh clean
#
#  Le backend tourne sur http://localhost:8080 et le front sur
#  http://localhost:4200. Les journaux sont dans logs/, les PID dans .run/.
# =============================================================================

set -uo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
LOG_DIR="$ROOT_DIR/logs"
RUN_DIR="$ROOT_DIR/.run"
JAR="$BACKEND_DIR/target/military-management-1.0.0.jar"
COMPOSE_FILE="$ROOT_DIR/docker-compose.yml"

BACKEND_PORT=8080
FRONTEND_PORT=4200
BACKEND_URL="http://localhost:$BACKEND_PORT"
FRONTEND_URL="http://localhost:$FRONTEND_PORT"

BACKEND_LOG="$LOG_DIR/backend.log"
FRONTEND_LOG="$LOG_DIR/frontend.log"
DB_LOG="$LOG_DIR/postgres.log"

USE_POSTGRES=0
DO_BACKEND=1
DO_FRONTEND=1
FORCE_REBUILD=0

# ---------------------------------------------------------------- Couleurs ---
if [ -t 1 ]; then
  C_RESET="\033[0m"; C_BOLD="\033[1m"
  C_GREEN="\033[32m"; C_YELLOW="\033[33m"; C_RED="\033[31m"; C_BLUE="\033[34m"
else
  C_RESET=""; C_BOLD=""; C_GREEN=""; C_YELLOW=""; C_RED=""; C_BLUE=""
fi

info()  { printf "${C_BLUE}›${C_RESET} %s\n" "$*"; }
ok()    { printf "${C_GREEN}✔${C_RESET} %s\n" "$*"; }
warn()  { printf "${C_YELLOW}!${C_RESET} %s\n" "$*"; }
err()   { printf "${C_RED}✘${C_RESET} %s\n" "$*" >&2; }
title() { printf "\n${C_BOLD}%s${C_RESET}\n" "$*"; }

die() { err "$*"; exit 1; }

# ---------------------------------------------------------------- Helpers ---
mkdir -p "$LOG_DIR" "$RUN_DIR"

pid_file() { echo "$RUN_DIR/$1.pid"; }

read_pid() {
  local file
  file="$(pid_file "$1")"
  [ -f "$file" ] && cat "$file" 2>/dev/null || true
}

is_running() {
  local pid="$1"
  [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null
}

http_reachable() {
  curl -s -o /dev/null --max-time 2 "$1"
}

wait_for_http() {
  local url="$1" label="$2" attempts="${3:-60}" code
  local i
  for ((i = 1; i <= attempts; i++)); do
    code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 2 "$url" 2>/dev/null || true)"
    if [ -n "$code" ] && [ "$code" != "000" ]; then
      ok "$label répond (HTTP $code)"
      return 0
    fi
    sleep 1
  done
  return 1
}

port_busy() {
  if command -v ss >/dev/null 2>&1; then
    ss -ltn 2>/dev/null | awk 'NR > 1 { print $4 }' | grep -qE "[:.]$1$"
  else
    http_reachable "http://localhost:$1"
  fi
}

find_java17() {
  local candidates=() candidate version
  [ -n "${JAVA_HOME:-}" ] && candidates+=("$JAVA_HOME/bin/java")
  candidates+=(
    "/usr/lib/jvm/java-17-openjdk-amd64/bin/java"
    "/usr/lib/jvm/java-17-openjdk/bin/java"
    "java"
  )
  for candidate in "${candidates[@]}"; do
    if command -v "$candidate" >/dev/null 2>&1; then
      version="$("$candidate" -version 2>&1 | head -n 1)"
      case "$version" in
        *'"17.'*|*'"17"'*) echo "$candidate"; return 0 ;;
      esac
    fi
  done
  return 1
}

java_home_for() {
  local bin="$1" real
  if [ "$bin" = "java" ]; then
    bin="$(command -v java)"
  fi
  real="$(readlink -f "$bin" 2>/dev/null || echo "$bin")"
  dirname "$(dirname "$real")"
}

needs_backend_build() {
  [ ! -f "$JAR" ] && return 0
  [ -n "$(find "$BACKEND_DIR/src" "$BACKEND_DIR/pom.xml" -newer "$JAR" -print -quit 2>/dev/null)" ]
}

mvn_cmd() {
  command -v mvn >/dev/null 2>&1 || die "Maven (mvn) est introuvable dans le PATH."
  local java_bin java_home
  java_bin="$(find_java17)" || die "Java 17 introuvable. Installez un JDK 17 ou exportez JAVA_HOME."
  java_home="$(java_home_for "$java_bin")"
  ( cd "$BACKEND_DIR" && JAVA_HOME="$java_home" mvn "$@" )
}

# ---------------------------------------------------------------- Builds ---
build_backend() {
  title "Build backend (Java 17, tests ignorés)"
  mvn_cmd -B -DskipTests package || die "Échec du build backend."
  ok "Jar reconstruit : $JAR"
}

build_frontend() {
  title "Build frontend (production)"
  ( cd "$FRONTEND_DIR" && npx ng build ) || die "Échec du build frontend."
  ok "Front compilé dans frontend/dist/frontend"
}

# ---------------------------------------------------------------- Postgres ---
require_docker() {
  command -v docker >/dev/null 2>&1 || die "Docker est requis pour le profil PostgreSQL."
  docker info >/dev/null 2>&1 \
    || die "Le démon Docker n'est pas démarré. Lancez 'sudo systemctl start docker' puis réessayez."
  docker compose version >/dev/null 2>&1 || die "Le plugin 'docker compose' est requis."
}

start_postgres() {
  require_docker
  title "Démarrage de PostgreSQL (docker compose)"
  docker compose -f "$COMPOSE_FILE" up -d postgres >/dev/null || die "Impossible de démarrer PostgreSQL."
  local status i
  for ((i = 1; i <= 30; i++)); do
    status="$(docker inspect -f '{{.State.Health.Status}}' military-postgres 2>/dev/null || echo starting)"
    [ "$status" = "healthy" ] && break
    sleep 1
  done
  if [ "$status" = "healthy" ]; then
    ok "PostgreSQL prêt sur localhost:5432 (base military / user military)"
  else
    warn "PostgreSQL n'est pas encore 'healthy' (état : $status). Vérifiez : ./manage.sh logs db"
  fi
}

stop_postgres() {
  if command -v docker >/dev/null 2>&1; then
    docker compose -f "$COMPOSE_FILE" stop postgres >/dev/null 2>&1 || true
    ok "PostgreSQL arrêté (les données restent dans le volume)."
  fi
}

# ---------------------------------------------------------------- Start/stop ---
start_backend() {
  local pid
  pid="$(read_pid backend)"
  if is_running "$pid"; then
    warn "Backend déjà démarré (PID $pid)."
    return 0
  fi

  if port_busy "$BACKEND_PORT"; then
    die "Le port $BACKEND_PORT est déjà occupé. Lancez './manage.sh stop' ou libérez le port."
  fi

  if [ "$FORCE_REBUILD" = "1" ] || needs_backend_build; then
    build_backend
  fi

  local java_bin
  java_bin="$(find_java17)" || die "Java 17 introuvable. Installez un JDK 17 ou exportez JAVA_HOME."

  local profile=""
  if [ "$USE_POSTGRES" = "1" ]; then
    start_postgres
    profile="postgres"
    export SPRING_PROFILES_ACTIVE="$profile"
  fi

  title "Démarrage du backend${profile:+ (profil $profile)}"
  (
    cd "$BACKEND_DIR" || exit 1
    nohup "$java_bin" -jar "$JAR" >"$BACKEND_LOG" 2>&1 &
    echo $! >"$(pid_file backend)"
  )
  pid="$(read_pid backend)"
  info "PID $pid — journal : logs/backend.log"

  if wait_for_http "$BACKEND_URL/api/auth/me" "Backend"; then
    ok "API prête : $BACKEND_URL/api/personnel (401 sans jeton = normal)"
    ok "Comptes de démo : admin / Admin@2026 — officier / Officier@2026"
  else
    err "Le backend n'a pas répondu. Dernières lignes du journal :"
    tail -n 40 "$BACKEND_LOG" 2>/dev/null || true
    return 1
  fi
}

start_frontend() {
  local pid
  pid="$(read_pid frontend)"
  if is_running "$pid"; then
    warn "Frontend déjà démarré (PID $pid)."
    return 0
  fi

  if port_busy "$FRONTEND_PORT"; then
    die "Le port $FRONTEND_PORT est déjà occupé. Lancez './manage.sh stop' ou libérez le port."
  fi

  [ -d "$FRONTEND_DIR/node_modules" ] || {
    title "Installation des dépendances npm"
    ( cd "$FRONTEND_DIR" && npm install ) || die "npm install a échoué."
  }

  title "Démarrage du frontend Angular"
  (
    cd "$FRONTEND_DIR" || exit 1
    nohup npm start -- --port "$FRONTEND_PORT" >"$FRONTEND_LOG" 2>&1 &
    echo $! >"$(pid_file frontend)"
  )
  pid="$(read_pid frontend)"
  info "PID $pid — journal : logs/frontend.log"

  if wait_for_http "$FRONTEND_URL/" "Frontend" 90; then
    ok "Interface prête : $FRONTEND_URL"
  else
    err "Le frontend n'a pas répondu. Dernières lignes du journal :"
    tail -n 40 "$FRONTEND_LOG" 2>/dev/null || true
    return 1
  fi
}

stop_process() {
  local name="$1" label="$2" pid i
  pid="$(read_pid "$name")"
  if is_running "$pid"; then
    info "Arrêt de $label (PID $pid)…"
    kill "$pid" 2>/dev/null || true
    for i in $(seq 1 20); do
      is_running "$pid" || break
      sleep 0.5
    done
    if is_running "$pid"; then
      warn "$label ne s'arrête pas, envoi de SIGKILL."
      kill -9 "$pid" 2>/dev/null || true
    fi
    ok "$label arrêté."
  else
    warn "$label n'était pas démarré."
  fi
  rm -f "$(pid_file "$name")"
}

stop_all() {
  stop_process frontend "Frontend"
  stop_process backend "Backend"

  # Filet de sécurité si un processus a été lancé hors du script.
  # Motifs précis pour ne jamais tuer le shell qui exécute ce script.
  pkill -f "java .*military-management-1.0.0.jar" 2>/dev/null || true
  pkill -f "ng serve .*--port $FRONTEND_PORT" 2>/dev/null || true
  return 0
}

# ---------------------------------------------------------------- Status ---
status() {
  local pid_back pid_front code
  pid_back="$(read_pid backend)"
  pid_front="$(read_pid frontend)"

  title "État du projet"

  if is_running "$pid_back"; then
    code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 2 "$BACKEND_URL/api/auth/me" 2>/dev/null || true)"
    ok "Backend  : en cours (PID $pid_back) — $BACKEND_URL [HTTP ${code:-?}]"
    local java_bin
    java_bin="$(find_java17 || true)"
    if [ -n "$java_bin" ]; then
      printf "   Java   : %s\n" "$("$java_bin" -version 2>&1 | head -n 1)"
    fi
  else
    err "Backend  : arrêté"
  fi

  if is_running "$pid_front"; then
    code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 2 "$FRONTEND_URL/" 2>/dev/null || true)"
    ok "Frontend : en cours (PID $pid_front) — $FRONTEND_URL [HTTP ${code:-?}]"
  else
    err "Frontend : arrêté"
  fi

  if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
    local db_status
    db_status="$(docker inspect -f '{{.State.Health.Status}}' military-postgres 2>/dev/null || echo absent)"
    case "$db_status" in
      healthy) ok "Postgres : healthy (localhost:5432)";;
      absent)  warn "Postgres : conteneur arrêté";;
      *)       warn "Postgres : $db_status";;
    esac
  else
    warn "Postgres : Docker indisponible (base H2 en mémoire par défaut)"
  fi

  printf "\nJournaux : logs/backend.log · logs/frontend.log\n"
  printf "Comptes  : admin / Admin@2026 · officier / Officier@2026\n"
}

# ---------------------------------------------------------------- Logs ---
show_logs() {
  local target="${1:-all}" follow="${2:-0}" files=()
  local lines="${LINES:-80}"
  case "$target" in
    backend)  files=("$BACKEND_LOG") ;;
    frontend) files=("$FRONTEND_LOG") ;;
    db)       files=("$DB_LOG") ;;
    all)      files=("$BACKEND_LOG" "$FRONTEND_LOG") ;;
    *)        die "Cible de logs inconnue : $target (backend, frontend, db, all)" ;;
  esac

  if [ "$target" = "db" ]; then
    require_docker
    docker logs -f --tail "$lines" military-postgres
    return 0
  fi

  local existing=()
  local file
  for file in "${files[@]}"; do
    [ -f "$file" ] && existing+=("$file")
  done
  [ "${#existing[@]}" -gt 0 ] || die "Aucun journal trouvé. Démarrez d'abord : ./manage.sh start"

  if [ "$follow" = "1" ]; then
    tail -n "$lines" -f "${existing[@]}"
  else
    tail -n "$lines" "${existing[@]}"
  fi
}

# ---------------------------------------------------------------- Tests ---
run_tests() {
  local target="${1:-all}"
  case "$target" in
    backend)
      title "Tests backend"
      mvn_cmd -B test || die "Tests backend en échec."
      ok "Tests backend OK."
      ;;
    frontend)
      title "Tests frontend (Karma + ChromeHeadless)"
      ( cd "$FRONTEND_DIR" && \
        CHROME_BIN="${CHROME_BIN:-/usr/bin/google-chrome}" \
        npx ng test --watch=false --browsers=ChromeHeadless ) || die "Tests frontend en échec."
      ok "Tests frontend OK."
      ;;
    all)
      run_tests backend
      run_tests frontend
      ;;
    *)
      die "Cible inconnue : $target (backend, frontend, all)"
      ;;
  esac
}

# ---------------------------------------------------------------- Clean ---
clean() {
  stop_all
  title "Nettoyage des artefacts"
  rm -rf "$BACKEND_DIR/target" "$FRONTEND_DIR/dist" "$FRONTEND_DIR/.angular"
  rm -rf "$LOG_DIR" "$RUN_DIR"
  ok "Builds et journaux supprimés (node_modules conservés)."
}

usage() {
  cat <<'EOF'
Command Center — gestion du projet

  ./manage.sh start [options]   Démarre le backend puis le frontend
      --postgres                Utilise PostgreSQL (docker compose) au lieu de H2
      --rebuild                 Force la reconstruction du jar backend
      --no-frontend             Démarre uniquement le backend
      --no-backend              Démarre uniquement le frontend
  ./manage.sh stop              Arrête le backend et le frontend
  ./manage.sh restart [--postgres]
  ./manage.sh status            PIDs, ports, santé de l'API et de PostgreSQL
  ./manage.sh logs [cible] [-f] Journaux : backend, frontend, db, all (défaut)
  ./manage.sh build [cible]     Build : backend, frontend, all
  ./manage.sh test [cible]      Tests : backend, frontend, all
  ./manage.sh db [action]       up | down | reset | logs | psql
  ./manage.sh clean             Arrête tout et supprime les artefacts de build

URLs : http://localhost:4200 (front) · http://localhost:8080 (API)
Comptes de démo : admin / Admin@2026 · officier / Officier@2026
EOF
}

# ---------------------------------------------------------------- Dispatch ---
COMMAND="${1:-help}"
[ $# -gt 0 ] && shift

case "$COMMAND" in
  start)
    while [ $# -gt 0 ]; do
      case "$1" in
        --postgres)    USE_POSTGRES=1 ;;
        --rebuild)     FORCE_REBUILD=1 ;;
        --no-frontend) DO_FRONTEND=0 ;;
        --no-backend)  DO_BACKEND=0 ;;
        *) die "Option inconnue : $1 (voir ./manage.sh help)" ;;
      esac
      shift
    done
    [ "$DO_BACKEND" = "1" ] && start_backend
    [ "$DO_FRONTEND" = "1" ] && start_frontend
    ;;

  stop)
    stop_all
    ;;

  restart)
    while [ $# -gt 0 ]; do
      case "$1" in
        --postgres) USE_POSTGRES=1 ;;
        --rebuild)  FORCE_REBUILD=1 ;;
        *) die "Option inconnue : $1" ;;
      esac
      shift
    done
    stop_all
    sleep 1
    [ "$DO_BACKEND" = "1" ] && start_backend
    [ "$DO_FRONTEND" = "1" ] && start_frontend
    ;;

  status)
    status
    ;;

  logs)
    TARGET="all"; FOLLOW=0
    for arg in "$@"; do
      case "$arg" in
        -f|--follow) FOLLOW=1 ;;
        backend|frontend|db|all) TARGET="$arg" ;;
        *) die "Argument de logs inconnu : $arg" ;;
      esac
    done
    show_logs "$TARGET" "$FOLLOW"
    ;;

  build)
    case "${1:-all}" in
      backend)  build_backend ;;
      frontend) build_frontend ;;
      all)      build_backend; build_frontend ;;
      *) die "Cible inconnue : ${1}" ;;
    esac
    ;;

  test)
    run_tests "${1:-all}"
    ;;

  db)
    case "${1:-up}" in
      up)    start_postgres ;;
      down)  stop_postgres ;;
      reset)
        require_docker
        warn "Suppression du volume PostgreSQL (toutes les données seront perdues)."
        docker compose -f "$COMPOSE_FILE" down -v >/dev/null 2>&1 || true
        start_postgres
        ;;
      logs)
        require_docker
        docker logs -f --tail 100 military-postgres
        ;;
      psql)
        require_docker
        docker exec -it military-postgres psql -U military -d military
        ;;
      *) die "Action db inconnue : ${1} (up, down, reset, logs, psql)" ;;
    esac
    ;;

  clean)
    clean
    ;;

  help|-h|--help)
    usage
    ;;

  *)
    err "Commande inconnue : $COMMAND"
    usage
    exit 1
    ;;
esac
