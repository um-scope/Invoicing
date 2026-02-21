#!/bin/bash
# ============================================================
# SmartInvoice — Production Deployment Script
# Usage: ./deploy.sh [--no-build] [--migrate] [--seed]
# ============================================================

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

SKIP_BUILD=false
RUN_MIGRATE=false
RUN_SEED=false

# Parse arguments
for arg in "$@"; do
  case $arg in
    --no-build) SKIP_BUILD=true ;;
    --migrate)  RUN_MIGRATE=true ;;
    --seed)     RUN_SEED=true ;;
  esac
done

log()    { echo -e "${BLUE}[$(date +%T)]${NC} $1"; }
success(){ echo -e "${GREEN}✓${NC} $1"; }
warn()   { echo -e "${YELLOW}⚠${NC} $1"; }
error()  { echo -e "${RED}✗ ERROR:${NC} $1"; exit 1; }

# ─── Pre-flight checks ──────────────────────────────
log "Running pre-flight checks…"

command -v docker   >/dev/null 2>&1 || error "Docker is not installed"
command -v docker-compose >/dev/null 2>&1 || error "Docker Compose is not installed"

[ -f ".env" ] || error ".env file not found. Copy .env.example to .env and fill in values."

# Check required env vars
for var in JWT_SECRET JWT_REFRESH_SECRET MYSQL_PASSWORD; do
  val=$(grep "^${var}=" .env | cut -d '=' -f2- | tr -d '"')
  [ -z "$val" ] || [ "$val" = "CHANGE_ME_"* ] && \
    error "$var is not set in .env. Please configure it before deploying."
done

success "Pre-flight checks passed"

# ─── Pull latest code ────────────────────────────────
log "Pulling latest code from git…"
git pull origin main
success "Code updated"

# ─── Build images ────────────────────────────────────
if [ "$SKIP_BUILD" = false ]; then
  log "Building Docker images…"
  docker-compose build --no-cache
  success "Images built"
else
  warn "Skipping image build (--no-build flag)"
fi

# ─── Start services ──────────────────────────────────
log "Starting services…"
docker-compose up -d
success "Services started"

# ─── Wait for DB ─────────────────────────────────────
log "Waiting for database to be ready…"
MAX_ATTEMPTS=30
ATTEMPT=0
until docker-compose exec -T db mysqladmin ping -h localhost --silent 2>/dev/null; do
  ATTEMPT=$((ATTEMPT + 1))
  if [ $ATTEMPT -eq $MAX_ATTEMPTS ]; then
    error "Database did not become ready in time"
  fi
  echo -n "."
  sleep 2
done
echo ""
success "Database is ready"

# ─── Run migrations ──────────────────────────────────
if [ "$RUN_MIGRATE" = true ]; then
  log "Running database migrations…"
  docker-compose exec -T api npm run db:migrate
  success "Migrations complete"
fi

# ─── Run seeds ───────────────────────────────────────
if [ "$RUN_SEED" = true ]; then
  warn "Running database seeds (development only)…"
  docker-compose exec -T api npm run db:seed
  success "Seeds complete"
fi

# ─── Health check ────────────────────────────────────
log "Performing health checks…"
sleep 5

API_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:5000/health 2>/dev/null || echo "000")
WEB_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000 2>/dev/null || echo "000")

if [ "$API_STATUS" = "200" ]; then
  success "API is healthy (HTTP $API_STATUS)"
else
  warn "API health check returned HTTP $API_STATUS"
fi

if [ "$WEB_STATUS" -lt 500 2>/dev/null; then
  success "Web app is healthy (HTTP $WEB_STATUS)"
else
  warn "Web app health check returned HTTP $WEB_STATUS"
fi

# ─── Show status ─────────────────────────────────────
echo ""
echo -e "${GREEN}═══════════════════════════════════════════${NC}"
echo -e "${GREEN}  SmartInvoice deployed successfully! 🚀   ${NC}"
echo -e "${GREEN}═══════════════════════════════════════════${NC}"
echo ""
docker-compose ps
echo ""
log "View logs: docker-compose logs -f"
log "API docs: http://localhost:5000/api-docs"
