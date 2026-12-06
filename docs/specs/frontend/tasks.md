# Frontend (Angular) - Tasks
Fase M (migração React -> Angular)
- [x] T1 Scaffold Angular 21 + Tailwind v4 + environments + porta 5173. Gate: pnpm --filter web build
- [x] T2 core (models, money, api.service, interceptors, auth, guard, Query). Tests: money.spec, api.spec. Gate: pnpm --filter web test
- [x] T3 Carrinho (reducer, CartStore signals + localStorage). Tests: cart.spec, cart.store.spec. Gate: test
- [x] T4 Cardápio público + carrinho/checkout (Reactive Forms). Tests: checkout.spec. Gate: test
- [x] T5 Login + guard + layout admin. Gate: build
- [x] T6 Painel de pedidos (polling 12 s, status, pagamento, cancelar). Tests: orders.spec. Gate: test
- [x] T7 Cardápio admin + upload de foto. Gate: build
- [x] T8 Financeiro, estoque, funcionários. Gate: build
- [x] T9 Verificação no navegador (375x812) contra o backend real: cardápio, carrinho, checkout -> WhatsApp, painel de pedidos.

Histórico: versão React anterior (Vite/TanStack Query/MSW) preservada no git (commit 23971d1).
