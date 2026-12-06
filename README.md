# mara-manager

Sistema web para o **Restaurante Dona Mara** (marmitex, Betim/MG): cardápio do dia editável, carrinho com finalização via WhatsApp e painel de gestão (pedidos, financeiro, estoque e registro de pagamentos de funcionários).

Projeto acadêmico — Projeto de Software, Experiências Práticas 1 e 2 (Cruzeiro do Sul / DreamShaper).

## Problema
O restaurante recebe os pedidos pelo WhatsApp, envia o cardápio pessoa por pessoa e gasta várias horas por dia anotando pedidos, sem registro de pedidos, finanças ou estoque.

## Solução
- **Cliente (sem conta):** vê o cardápio do dia, monta o carrinho e finaliza; o sistema abre o WhatsApp com o pedido pronto.
- **Equipe (login):** edita o cardápio com fotos, acompanha pedidos e pagamentos, controla financeiro e estoque.

## Telas
| Cardápio | Carrinho e finalização | Painel de pedidos |
|---|---|---|
| ![Cardápio](docs/prints/01-cardapio-publico.jpg) | ![Carrinho](docs/prints/02-carrinho-checkout.jpg) | ![Painel](docs/prints/03-painel-de-pedidos.jpg) |

Dados das capturas são fictícios, de teste.

## Arquitetura
Monolito em camadas, monorepo pnpm:
- `apps/web` — Angular 21 + Tailwind (SPA mobile-first)
- `apps/api` — NestJS + Drizzle ORM + PostgreSQL (REST em `/api`, dinheiro em centavos)
- Alvo de hospedagem: AWS Amplify (front), Lambda + API Gateway (back), Neon (PostgreSQL), Cognito (login da equipe). Deploy ainda não realizado.
- Contrato da API: [docs/api-contract.md](docs/api-contract.md)

## Segurança
Validação de entradas no cliente e no servidor (campos desconhecidos rejeitados), limite de requisições, total do pedido recalculado no servidor, JWT do Cognito verificado via JWKS (falha fechada), CORS restrito, erros genéricos ao cliente.

## Como rodar localmente
Requisitos: Node 20+, pnpm, Docker.
```bash
pnpm install
cd apps/api
cp .env.example .env
pnpm db:up && pnpm db:migrate && pnpm db:seed
pnpm start:dev          # API em http://localhost:3000/api
# em outro terminal
pnpm --filter web dev   # Web em http://localhost:5173
```
Testes: `pnpm --filter web test` e `pnpm --filter api test`.

Em desenvolvimento o login do painel é liberado por `DEV_AUTH_BYPASS=true`; em produção use Cognito.

## Status
MVP funcional local. Pendentes: validação prática com a representante do restaurante, deploy na AWS, auditoria de acessibilidade com ferramenta automática.
