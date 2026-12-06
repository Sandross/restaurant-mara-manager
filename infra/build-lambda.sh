#!/usr/bin/env bash
# Empacota a API (NestJS) numa unica Lambda: infra/dist/api.zip (handler lambda.handler)
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf infra/dist && mkdir -p infra/dist/pkg
pnpm --filter api build  # tsc emite os metadados de decorators (o esbuild sozinho nao emite; sem eles o DI do Nest quebra)
pnpm dlx esbuild@0.25 apps/api/dist/lambda.js --bundle --platform=node --target=node20 --format=cjs \
  --outfile=infra/dist/pkg/lambda.js --minify-syntax \
  --external:@nestjs/microservices --external:@nestjs/websockets --external:@nestjs/platform-socket.io \
  --external:class-transformer/storage --external:pg-native --external:cache-manager --external:@fastify/static --external:@fastify/view
(cd infra/dist/pkg && zip -qr ../api.zip .)
ls -lh infra/dist/api.zip
