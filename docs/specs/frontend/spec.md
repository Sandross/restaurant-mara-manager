# Frontend (apps/web) - Spec

Escopo: Large. Fases A (público), B (admin cardápio/pedidos/login), C (financeiro/estoque/funcionários).

## Decisões adotadas (sem consultar o usuário)
- FD-001: Migração React -> **Angular 21** (padrão principal exigido pela disciplina), standalone components, Angular Router com rotas lazy (`loadComponent`), HttpClient com interceptors, Reactive Forms, signals, RxJS. Tailwind CSS v4 (via PostCSS) com o mesmo tema. Sem TanStack Query e sem MSW: em dev o backend real roda (`apps/api`).
  - Versão: Angular 21 (e não 22) porque o Node padrão da máquina é 20.19, que o CLI 22 não suporta (exige >= 22.22.3).
- FD-002: Carrinho em `CartStore` (signal) com reducer puro `cartReducer`, persistido em localStorage (`dona-mara:cart`); itens que saem do cardápio são removidos (`sync`).
- FD-003: Auth admin com `amazon-cognito-identity-js` (carregado sob demanda, só com login real); `environment.devAuthBypass=true` (dev) pula o login. Interceptor anexa `Authorization: Bearer` somente em `${apiUrl}/admin/*`.
- FD-004: Dinheiro sempre em centavos; formatação pt-BR via Intl.
- FD-005: Tema escuro (preto/branco) com acento âmbar `#F5B544`; fonte cursiva (Pacifico, Google Fonts) só em títulos de marca; corpo em sans do sistema >= 16px.
- FD-006: Painel de pedidos com polling de 12 s (`timer(0, 12000)` + `switchMap`, mesclado a um `Subject` de atualização manual).
- FD-007: Telefone validado como 10-11 dígitos (DDD + número), enviado só com dígitos.
- FD-008: Upload de foto: POST /admin/uploads/photo -> PUT binário no uploadUrl -> grava `photoUrl` no item.
- FD-009: Configuração em `src/environments` (`environment.ts` dev, `environment.prod.ts` via fileReplacements): `apiUrl`, `devAuthBypass`, `cognito.{userPoolId,clientId}`.
- FD-010: Testes com o runner padrão do Angular 21 (`@angular/build:unit-test` + Vitest + jsdom, headless, sem Chrome): `pnpm --filter web test`. Servidor em `ng serve --port 5173` (CORS do backend).
- FD-011: Link "pular para o conteúdo" usa handler de clique que foca `#conteudo` (o `href="#..."` puro quebraria com o `<base href>` do Angular Router).

## Requisitos (EARS)
- FE-PUB-01: Quando o cliente abre `/`, o sistema deve listar itens do dia com foto, nome, descrição e preço.
- FE-PUB-02: Se `isOpen=false` ou não há itens, o sistema deve exibir mensagem clara e desabilitar o pedido.
- FE-CART-01: Quando o cliente toca em adicionar, o sistema deve incluir o item com qty 1 ou incrementar a quantidade.
- FE-CART-02: O sistema deve permitir aumentar, diminuir e remover itens; qty 0 remove o item.
- FE-CART-03: O sistema deve exibir subtotal por item e total em reais calculados a partir de centavos.
- FE-CHK-01: Quando tipo=DELIVERY e o endereço está vazio, o sistema deve bloquear o envio e exibir erro associado ao campo.
- FE-CHK-02: O sistema deve exigir nome e telefone válido.
- FE-CHK-03: Quando o envio é válido, o sistema deve chamar POST /public/orders com o payload do contrato e redirecionar para `whatsappUrl`.
- FE-CHK-04: Se a API falhar, o sistema deve mostrar mensagem de erro e manter o carrinho.
- FE-ADM-01: Rotas /admin/* exigem sessão, salvo bypass de dev; sem sessão redireciona a /admin/login.
- FE-ADM-02: O painel de pedidos deve atualizar sozinho a cada 12 s e permitir avançar status (retirada pula "saiu para entrega"), alternar pagamento e cancelar (com confirmação) com um toque.
- FE-ADM-03: O cardápio admin deve permitir ligar/desligar disponibilidade com um toque, editar nome/descrição/preço e enviar foto.
- FE-ADM-04: Financeiro (lançamentos, resumo), estoque (itens, entrada/saída, alerta baixo), funcionários (cadastro, pagamentos).
- FE-A11Y-01: Contraste AA, alvos >= 48px, foco visível, labels/aria, texto >= 16px, estado nunca só por cor.

## Problem Statement
O restaurante precisa de um site mobile com cardápio do dia, carrinho e envio do pedido ao WhatsApp, e de um painel para a equipe. O frontend foi migrado de React para Angular, mantendo telas, comportamento e contrato de API.

## Out of Scope
Pagamento online, API oficial do WhatsApp Business, nota fiscal, app nativo, multi-restaurante, SSR.

## Assumptions & Open Questions
- Backend `apps/api` pronto e fiel a `docs/api-contract.md` (v1); CORS libera `http://localhost:5173`.
- Sem perguntas em aberto; Cognito real não foi testado (sem user pool configurado).

## User Stories
- Como cliente, escolho pratos, informo meus dados e sou levado ao WhatsApp com o pedido pronto.
- Como equipe, acompanho pedidos, pagamento, cardápio, financeiro, estoque e pagamentos de funcionários no celular.

## Requirement Traceability
| Requisito | Implementação | Teste |
|---|---|---|
| FE-CART-01..03 | `cart/cart.ts`, `cart.store.ts` | `cart.spec.ts`, `cart.store.spec.ts` |
| FE-CHK-01..03 | `cart/checkout.ts`, `cart-panel.ts` | `checkout.spec.ts`, `api.spec.ts` |
| FE-ADM-02 | `admin/order-status.ts`, `order-card.ts`, `orders.page.ts` | `orders.spec.ts` |
| FD-004 | `core/money.ts` | `money.spec.ts` |
