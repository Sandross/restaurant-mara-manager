#!/usr/bin/env bash
# Quality gate: mesmos checks do CI (.github/workflows/ci.yml). Falha no primeiro erro.
set -euo pipefail
cd "$(dirname "$0")/.."

step() { printf '\n\033[1m==> %s\033[0m\n' "$1"; }

step "Segredos versionados"
if git ls-files | grep -E '(^|/)\.env($|\.)' | grep -v '\.env\.example$'; then
  echo "ERRO: arquivo .env versionado" >&2; exit 1
fi

step "Postgres de teste (docker compose, aguarda ficar saudável)"
(cd apps/api && docker compose up -d --wait db >/dev/null) || { echo "ERRO: Postgres não subiu (o Docker está rodando?)" >&2; exit 1; }

step "API: checagem de tipos"
pnpm --filter api typecheck

step "API: testes unitários + integração (cobertura)"
pnpm --filter api exec jest --coverage --coverageReporters=text-summary

step "Front: testes unitários"
pnpm --filter web test

step "Front: build de produção"
pnpm --filter web build

printf '\n\033[32mQUALITY GATE: PASSED\033[0m\n'
