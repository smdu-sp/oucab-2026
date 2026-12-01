#!/usr/bin/env bash
set -euo pipefail

# Helper script para deploy via PM2 (sem Docker) — servidor novo.
# Usage:
#  ./scripts/deploy.sh init      # 1a subida: install + build + migrate + seed + pm2 start
#  ./scripts/deploy.sh build     # npm ci + next build
#  ./scripts/deploy.sh migrate   # roda prisma migrate deploy em todos os schemas
#  ./scripts/deploy.sh seed      # roda os seeds (core + aiuacp)
#  ./scripts/deploy.sh start     # pm2 start (primeira vez) via ecosystem.config.js
#  ./scripts/deploy.sh reload    # pm2 reload (deploy sem downtime, pega build novo)
#  ./scripts/deploy.sh restart   # pm2 restart
#  ./scripts/deploy.sh logs      # pm2 logs
#  ./scripts/deploy.sh rollback  # guidance for rollback via git

APP_NAME="oucab"
ENV_FILE="${ENV_FILE:-.env.production}"

# Prisma/tsx (CLI) não leem .env.production automaticamente — só o Next.js faz
# isso em runtime. Exporta as variáveis no shell antes de rodar migrate/seed.
load_env() {
  if [ ! -f "$ENV_FILE" ]; then
    echo "Arquivo $ENV_FILE não encontrado na raiz do projeto." >&2
    exit 1
  fi
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
}

cmd_build() {
  npm ci
  npx prisma generate
  npx prisma generate --schema=prisma/aiusce/schema.prisma
  npx prisma generate --schema=prisma/aiuvl/schema.prisma
  npx prisma generate --schema=prisma/aiuacp/schema.prisma
  npx prisma generate --schema=prisma/core/schema.prisma
  npm run build
}

cmd_migrate() {
  load_env
  npx prisma migrate deploy
  npx prisma migrate deploy --schema=prisma/aiusce/schema.prisma
  npx prisma migrate deploy --schema=prisma/aiuvl/schema.prisma
  npx prisma migrate deploy --schema=prisma/aiuacp/schema.prisma
  npx prisma migrate deploy --schema=prisma/core/schema.prisma
}

cmd_seed() {
  # Entidades no banco core + seu usuário como admin geral e como admin da AIU-ACP.
  # Idempotente: pode rodar de novo sem duplicar nada (upsert) e sem reativar
  # entidades que já tenham sido desativadas manualmente em /admin/entidades.
  load_env
  npx tsx prisma/seed-core.ts
  npx tsx prisma/seed-aiuacp.ts
  npx tsx prisma/backfill-protocolo-aiuacp.ts
}

cmd_start() {
  pm2 start ecosystem.config.js
  pm2 save
}

cmd_reload() {
  # Zero-downtime: aplica o build novo sem derrubar o processo.
  pm2 reload "$APP_NAME" --update-env
}

cmd_restart() {
  pm2 restart "$APP_NAME" --update-env
}

cmd_logs() {
  pm2 logs "$APP_NAME"
}

cmd_init() {
  # Primeira subida: build + migração inicial de todos os bancos + seed + pm2 start.
  # Ao final, só a AIU-ACP fica ativa (as outras entidades sobem desligadas,
  # prontas para serem ligadas depois em /admin/entidades).
  cmd_build
  cmd_migrate
  cmd_seed
  cmd_start
  echo ""
  echo "Pronto. Login admin geral em /admin/login (usuário d927014, via LDAP/AD)."
  echo "Login admin AIU-ACP em /aiuacp/login (usuário d927014, via LDAP/AD)."
}

cmd_rollback() {
  echo "Para rollback: dê checkout na tag/commit anterior, rode:"
  echo "  ./scripts/deploy.sh build && ./scripts/deploy.sh reload"
}

ACTION=${1:-reload}
case "$ACTION" in
  init) cmd_init ;;
  build) cmd_build ;;
  migrate) cmd_migrate ;;
  seed) cmd_seed ;;
  start) cmd_start ;;
  reload) cmd_reload ;;
  restart) cmd_restart ;;
  logs) cmd_logs ;;
  rollback) cmd_rollback ;;
  *)
    echo "Uso: $0 [init|build|migrate|seed|start|reload|restart|logs|rollback]" >&2
    exit 1
    ;;
esac
