# api (NestJS + Drizzle + Postgres)

```bash
cd apps/api
cp .env.example .env            # ja existe um .env de dev
pnpm db:up                      # Postgres (docker compose, porta 5432)
pnpm db:migrate && pnpm db:seed # schema + cardapio de exemplo
pnpm start:dev                  # http://localhost:3000/api
pnpm test                       # Jest (regras de dominio)
pnpm db:down                    # para o Postgres
```
Schema em `src/db/schema.ts`; apos alterar: `pnpm db:generate`. Contrato: `docs/api-contract.md`. Lambda: `src/lambda.ts` (`handler`).
