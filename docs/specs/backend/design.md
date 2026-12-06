# Design - mara-manager API

- NestJS 10 + TypeScript strict; ORM Drizzle (pg driver); migrations geradas por drizzle-kit e aplicadas por `pnpm --filter api db:migrate`; `db:seed` insere cardapio de exemplo.
- Regras de dominio puras e testadas em `src/domain/*` (order-calc, whatsapp, order-status, finance, stock). Services Nest orquestram DB + dominio.
- Modulos: public (menu, orders), admin (menu-items, uploads, orders, finance, stock, employees), auth (guard JWKS via `jose`), db (provider Drizzle), storage (LocalStorage / S3 por interface).
- Bootstrap compartilhado `configureApp(app)` (prefixo /api, CORS 5173, ValidationPipe, static /uploads) usado por main.ts e lambda.ts.
- Rate limit: @nestjs/throttler aplicado so aos controllers /public (60 req/min/IP).
- Dinheiro: integer centavos; quantidades de estoque: numeric(12,3) exposto como number.
- Datas: timestamptz; "dia" calculado em UTC-3.
- Pagamento PAID: transacao DB cria `transactions` INCOME com `orderId` unique.
